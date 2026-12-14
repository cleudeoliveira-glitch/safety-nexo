import { ondeResolver } from './onde-resolver';
import { trocaPrevista } from '../estoque/vida-util';
import { grau5 } from '../documentos/nivel-risco';
import { lerFuncoes } from '../empresas/ghe-ambiente';
import { gatilhosRevisaoPgr } from '../conferencia/revisao';
import { situacaoAfastamento } from '../saude/saude.service';
import { alertasInss } from '../conectores/absenteismo';
import { dimensionarBrigada } from '../emergencia/it17';
import { Injectable, NotFoundException } from '@nestjs/common';
import { situacaoCipa } from '../cipa/cipa.service';
import { prazoCat } from '../saude/prazo-cat';
import { PrismaService } from '../prisma/prisma.service';
import { validadeDaTurma } from '../treinamentos/treinamentos.service';
import { afeta } from '../normas/normas';

// rota: tela onde se resolve (botão "Resolver" no painel). Ver onde-resolver.ts.
// soConsultoria: só a consultoria resolve (eSocial, normas); fica fora do que vai para o login ou e-mail da empresa cliente.
export type Pendencia = { titulo: string; detalhe: string; nivel: 'vencido' | 'pendente' | 'em-dia'; rota?: string; soConsultoria?: boolean };

const DIA_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class PainelService {
  constructor(private readonly prisma: PrismaService) {}

  // daConsultoria: inclui o que só a consultoria resolve (eSocial e mudanças de norma); o login da empresa cliente não vê.
  async montar(consultoriaId: string, empresaId: string, hoje = new Date(), daConsultoria = true) {
    const empresa = await this.prisma.empresa.findFirst({
      where: { id: empresaId, consultoriaId },
      include: {
        ghes: { include: { _count: { select: { riscos: true, exames: true, colaboradores: { where: { dataDesligamento: null } } } } } },
        colaboradores: {
          where: { dataDesligamento: null },
          select: {
            id: true,
            nome: true,
            dataAdmissao: true,
            gheId: true,
            asos: { orderBy: { dataExame: 'desc' }, take: 1, select: { proximoExame: true } },
            entregasEpi: { where: { devolvidoEm: null }, orderBy: { dataEntrega: 'desc' }, select: { epi: true, validadeCa: true, dataEntrega: true, vidaUtilDias: true } },
            treinamentos: { select: { turma: { select: { nome: true, fim: true, validadeMeses: true } } } },
          },
        },
        documentos: { orderBy: { geradoEm: 'desc' } },
        cats: { where: { enviadaEm: null }, include: { colaborador: { select: { nome: true } } } },
        afastamentos: { where: { motivo: { in: ['01', '03'] }, colaborador: { dataDesligamento: null } }, include: { colaborador: { select: { nome: true, asos: { where: { tipo: 'RETORNO_TRABALHO' }, select: { dataExame: true } } } } } },
        controlesEmergencia: { where: { validade: { not: null } } },
        atestados: { where: { inicio: { gte: new Date(Date.now() - 180 * DIA_MS) } } },
        terceiros: { where: { OR: [{ fim: null }, { fim: { gte: new Date() } }] }, select: { razaoSocial: true, documentos: { where: { validade: { lt: new Date() } }, select: { tipo: true } } } },
        registrosSaude: { where: { proximaData: { not: null }, colaborador: { dataDesligamento: null } }, select: { tipo: true, titulo: true, data: true, proximaData: true, colaborador: { select: { id: true, nome: true } } } },
        espacosConfinados: { where: { ativo: true }, select: { codigo: true, sinalizado: true, isolado: true } },
        planosResgate: { select: { numero: true, titulo: true, ultimoSimulado: true } },
        reunioesCipa: { where: { tipo: 'ORDINARIA' }, orderBy: { data: 'desc' }, take: 1, select: { data: true } },
        turmas: { where: { norma: 'IT-17' }, select: { fim: true, validadeMeses: true, participantes: { select: { colaboradorId: true } } } },
      },
    });
    if (!empresa) throw new NotFoundException('Empresa não encontrada');

    const pendencias: Pendencia[] = [];
    const ghesSemRisco = empresa.ghes.filter((g) => g._count.riscos === 0).length;
    const semColaboradores = empresa.colaboradores.length === 0;
    // Quem só elabora os documentos informa a quantidade por função no GHE (NR-01 1.5.7.3.2 não pede lista nominal).
    // Com todos os GHEs assim, o cadastro individual não se aplica e não vira pendência.
    const porQuantidade = semColaboradores && empresa.ghes.length > 0 && empresa.ghes.every((g) => {
      const funcoes = lerFuncoes(g.funcoes);
      return funcoes.length > 0 && funcoes.every((f) => f.quantidade != null);
    });

    // Cada item vale uma parte do percentual. Sem "falta", o item conta mas não vira tarefa,
    // para não repetir o que um item anterior já pede.
    const itens: { ok: boolean; falta?: Omit<Pendencia, 'nivel'> }[] = [
      {
        ok: Boolean(empresa.cnae && empresa.grauRisco && empresa.numFuncionarios > 0),
        // Diz exatamente o que falta, para a pessoa não procurar campo por campo.
        falta: { titulo: 'Complete os dados da empresa', detalhe: `Falta: ${[!empresa.cnae && 'CNAE', !empresa.grauRisco && 'grau de risco', !(empresa.numFuncionarios > 0) && 'número de funcionários'].filter(Boolean).join(', ')}` },
      },
      {
        ok: empresa.ghes.length > 0,
        falta: { titulo: 'Cadastre ao menos um GHE', detalhe: 'O PGR precisa dos grupos de exposição' },
      },
      {
        ok: empresa.ghes.length > 0 && ghesSemRisco === 0,
        falta:
          empresa.ghes.length > 0
            ? { titulo: `PGR: faltam riscos em ${ghesSemRisco} GHE`, detalhe: 'Cada GHE precisa de pelo menos um risco' }
            : undefined,
      },
      {
        ok: porQuantidade || (!semColaboradores && empresa.colaboradores.every((c) => c.gheId)),
        falta: semColaboradores
          ? { titulo: 'Cadastre os colaboradores', detalhe: 'Eles entram no PGR pelo GHE' }
          : { titulo: 'Vincule os colaboradores a um GHE', detalhe: 'Todo colaborador precisa estar em um GHE' },
      },
    ];
    for (const item of itens) if (!item.ok && item.falta) pendencias.push({ ...item.falta, nivel: 'pendente' });

    // Só o documento mais recente de cada tipo conta para o vencimento.
    const ultimos = new Map<string, (typeof empresa.documentos)[number]>();
    for (const doc of empresa.documentos) if (!ultimos.has(doc.tipo)) ultimos.set(doc.tipo, doc);

    const pgr = ultimos.get('PGR');
    if (!pgr) pendencias.push({ titulo: 'Gere o primeiro PGR', detalhe: 'Nenhum PGR emitido para esta empresa', nivel: 'pendente' });
    // NR-01, 1.5.4.4.6: algo mudou depois do último PGR (o prazo de 2 anos já aparece no vencimento abaixo).
    if (pgr) {
      const motivos = (await gatilhosRevisaoPgr(this.prisma, empresaId, hoje)).motivos.filter((m) => m.base !== 'prazo de 2 anos');
      if (motivos.length) pendencias.push({ titulo: 'Revise o PGR', detalhe: `${motivos.map((m) => m.texto).join('; ')}. Veja em Documentos > Conferência`, nivel: motivos.some((m) => m.base === 'acidente ou doença do trabalho') ? 'vencido' : 'pendente' });
    }

    // O PCMSO vem depois do PGR: só aparece como tarefa quando o PGR já existe.
    if (pgr) {
      const ghesSemExame = empresa.ghes.filter((g) => g._count.exames === 0).length;
      if (ghesSemExame > 0) {
        pendencias.push({ titulo: `PCMSO: faltam exames em ${ghesSemExame} GHE`, detalhe: 'Programe os exames de cada GHE', nivel: 'pendente' });
      } else if (!ultimos.get('PCMSO')) {
        pendencias.push({ titulo: 'Gere o primeiro PCMSO', detalhe: 'Os exames já estão programados', nivel: 'pendente' });
      }
    }

    pendencias.push(...this.pendenciasDosColaboradores(empresa.colaboradores, hoje));
    pendencias.push(...this.pendenciasDaCipa(empresa, hoje));
    pendencias.push(...this.pendenciasDeTreinamento(empresa.colaboradores, hoje));
    // NR-33: espaço confinado sem sinalização ou sem bloqueio de entrada.
    const semSinal = empresa.espacosConfinados.filter((x) => !x.sinalizado || !x.isolado).map((x) => x.codigo);
    if (semSinal.length) pendencias.push({ titulo: `Espaço confinado sem sinalização ou bloqueio: ${semSinal.length}`, detalhe: `Sinalize e impeça a entrada de quem não é autorizado: ${semSinal.join(', ')}`, nivel: 'pendente' });
    // Plano de resgate sem simulado no último ano.
    const semSimulado = empresa.planosResgate.filter((p) => !p.ultimoSimulado || hoje.getTime() - p.ultimoSimulado.getTime() > 365 * DIA_MS);
    if (semSimulado.length) pendencias.push({ titulo: `Simulado de resgate pendente: ${semSimulado.length} plano(s)`, detalhe: `Treine a equipe pelo menos uma vez por ano: ${semSimulado.map((p) => `nº ${p.numero} ${p.titulo}`).join(', ')}`, nivel: 'pendente' });
    // CIPA que já registra as atas aqui: avisa quando a reunião do mês passou (NR-05, 5.6.1).
    const ultimaReuniao = empresa.reunioesCipa[0]?.data;
    if (ultimaReuniao) {
      const dias = Math.floor((hoje.getTime() - ultimaReuniao.getTime()) / DIA_MS);
      if (dias > 35) pendencias.push({ titulo: 'Reunião mensal da CIPA atrasada', detalhe: `A última reunião ordinária foi há ${dias} dias. A CIPA se reúne todo mês e registra a ata`, nivel: 'pendente' });
    }

    // CAT sem envio ao eSocial: atrasada vira item vencido, no prazo vira tarefa do dia.
    for (const cat of empresa.cats) {
      const prazo = prazoCat(cat.dataHora, cat.houveObito);
      const quando = prazo.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
      if (prazo < hoje) pendencias.unshift({ titulo: `CAT fora do prazo: ${cat.colaborador.nome}`, detalhe: `Devia ser enviada até ${quando}. Envie pelo eSocial e registre o recibo`, nivel: 'vencido' });
      else pendencias.unshift({ titulo: `Envie a CAT de ${cat.colaborador.nome}`, detalhe: `Prazo: ${quando} (eSocial S-2210)`, nivel: 'pendente' });
    }

    // NR-07, 7.5.9: volta de afastamento de 30 dias ou mais por doença ou acidente pede ASO de retorno.
    for (const af of empresa.afastamentos) {
      const sit = situacaoAfastamento(af, af.colaborador.asos.map((x) => x.dataExame));
      if (!sit.pedeRetorno || sit.asoRetorno) continue;
      if (af.fim) pendencias.unshift({ titulo: `ASO de retorno de ${af.colaborador.nome}`, detalhe: `Afastado por ${sit.dias} dias: faça o exame de retorno antes de voltar ao trabalho (NR-07)`, nivel: 'vencido' });
      else pendencias.push({ titulo: `${af.colaborador.nome} afastado há ${sit.dias} dias`, detalhe: 'Na volta, faça o ASO de retorno antes de reassumir (NR-07)', nivel: 'pendente' });
    }

    // Atestados da mesma doença somando mais de 15 dias em 60 dias: do 16º dia em diante é com o INSS.
    const afastadosAgora = new Set(empresa.afastamentos.filter((a) => !a.fim).map((a) => a.colaboradorId));
    for (const al of alertasInss(empresa.colaboradores, empresa.atestados)) {
      if (afastadosAgora.has(al.colaboradorId)) continue;
      pendencias.unshift({ titulo: `${al.nome}: ${al.dias} dias de atestado`, detalhe: 'Passou de 15 dias pela mesma doença: encaminhe ao INSS e registre o afastamento (Lei 8.213/91, art. 60)', nivel: 'vencido' });
    }
    for (const t of empresa.terceiros) {
      if (t.documentos.length) pendencias.push({ titulo: `Documento vencido da terceirizada ${t.razaoSocial}`, detalhe: t.documentos.map((d) => d.tipo).join(', '), nivel: 'vencido' });
    }

    pendencias.push(...this.pendenciasDeEmergencia(empresa, hoje));
    pendencias.push(...this.pendenciasDoProntuario(empresa.registrosSaude, hoje));
    // Almoxarifado de EPI: saldo no mínimo ou CA vencido.
    for (const i of await this.prisma.estoqueEpi.findMany({ where: { empresaId, ativo: true } })) {
      if (i.validadeCa && i.validadeCa < hoje && i.quantidade > 0) pendencias.push({ titulo: `CA vencido no almoxarifado: ${i.epi}`, detalhe: `CA ${i.ca} venceu em ${i.validadeCa.toLocaleDateString('pt-BR', { timeZone: 'UTC' })}. Troque o lote antes de entregar`, nivel: 'vencido' });
      else if (i.quantidade <= i.minimo) pendencias.push({ titulo: `Comprar ${i.epi}`, detalhe: `Restam ${i.quantidade} no almoxarifado (mínimo ${i.minimo})`, nivel: 'pendente' });
    }

    pendencias.push(...(await this.pendenciasDeReinspecao(empresaId, hoje)));
    pendencias.push(...(await this.pendenciasDaRotina(consultoriaId, empresa, hoje, daConsultoria)));

    // Relatos novos do QR code e ações do plano com prazo vencido.
    const [relatosNovos, acoesAtrasadas, acoesAbertas, riscos] = await Promise.all([
      this.prisma.relato.count({ where: { empresaId, status: 'NOVO' } }),
      this.prisma.acaoCorretiva.count({ where: { empresaId, status: { not: 'FEITA' }, prazo: { lt: hoje } } }),
      this.prisma.acaoCorretiva.count({ where: { empresaId, status: { not: 'FEITA' } } }),
      this.prisma.gheRisco.groupBy({ by: ['tipo', 'severidade'], where: { ghe: { empresaId } }, _count: { _all: true } }),
    ]);
    if (relatosNovos) pendencias.unshift({ titulo: `${relatosNovos} relato(s) novo(s) pelo QR code`, detalhe: 'Veja o que os trabalhadores relataram em Prevenção > Relatos', nivel: 'pendente' });
    if (acoesAtrasadas) pendencias.unshift({ titulo: `${acoesAtrasadas} ação(ões) do plano atrasada(s)`, detalhe: 'Passou do prazo no Plano de ação', nivel: 'vencido' });

    const vencimentos = [...ultimos.values()]
      .filter((doc) => doc.vencimento)
      .map((doc) => {
        const dias = Math.ceil((doc.vencimento!.getTime() - hoje.getTime()) / DIA_MS);
        return { tipo: doc.tipo, versao: doc.versao, vencimento: doc.vencimento, dias };
      })
      .sort((a, b) => a.dias - b.dias);

    for (const v of vencimentos) {
      if (v.dias < 0) pendencias.unshift({ titulo: `${v.tipo} vencido`, detalhe: `Venceu há ${-v.dias} dia(s)`, nivel: 'vencido', rota: '@/emitir' });
      else if (v.dias <= 30) pendencias.push({ titulo: `${v.tipo} vence em ${v.dias} dia(s)`, detalhe: 'Programe a revisão', nivel: 'pendente', rota: '@/emitir' });
    }

    const concluidos = itens.filter((i) => i.ok).length + (pgr && (!pgr.vencimento || pgr.vencimento > hoje) ? 1 : 0);
    const percentual = Math.round((concluidos / (itens.length + 1)) * 100);

    return {
      empresa: { id: empresa.id, razaoSocial: empresa.razaoSocial, cnpj: empresa.cnpj },
      percentual,
      pendencias: pendencias.map((p) => ({ ...p, rota: p.rota ?? ondeResolver(p.titulo) })),
      vencimentos,
      // Números grandes do topo do painel e a rosquinha dos riscos por tipo (cores do mapa de risco).
      numeros: {
        colaboradores: empresa.colaboradores.length,
        acoesAbertas,
        acoesAtrasadas,
        relatosNovos,
        pendenciasVencidas: pendencias.filter((p) => p.nivel === 'vencido').length,
        riscosPorTipo: riscos.reduce<Record<string, number>>((m, r) => ({ ...m, [r.tipo]: (m[r.tipo] ?? 0) + r._count._all }), {}),
        riscosAltos: riscos.filter((r) => Number(grau5(r.severidade)) >= 4).reduce((t, r) => t + r._count._all, 0),
      },
    };
  }

  // Resumo de emissões: os últimos PDFs gerados e quantos de cada tipo saíram no mês.
  async emissoes(consultoriaId: string, empresaId: string, hoje = new Date()) {
    const empresa = await this.prisma.empresa.findFirst({ where: { id: empresaId, consultoriaId }, select: { id: true } });
    if (!empresa) throw new NotFoundException('Empresa não encontrada');
    const inicioMes = new Date(Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth(), 1));
    const onde = { empresaId, origem: 'GERADO' };
    const [total, ultimas, doMes] = await Promise.all([
      this.prisma.arquivo.count({ where: onde }),
      this.prisma.arquivo.findMany({ where: onde, orderBy: { criadoEm: 'desc' }, take: 6, select: { id: true, titulo: true, categoria: true, versao: true, criadoEm: true, criadoPorNome: true } }),
      this.prisma.arquivo.findMany({ where: { ...onde, criadoEm: { gte: inicioMes } }, select: { titulo: true } }),
    ]);
    const NOMES: Record<string, string> = { Inspecao: 'Inspeção', Permissao: 'PT', Ordem: 'OS', Ficha: 'Ficha EPI', Lista: 'Lista de presença', Cedula: 'Cédula', Comprovante: 'Comprovante facial', Proposta: 'Proposta', Cobranca: 'Cobrança' };
    const tipo = (titulo: string) => { const t = titulo.split(/[\s·]/)[0] || 'Outros'; return NOMES[t] ?? t; };
    const contagem = new Map<string, number>();
    for (const a of doMes) contagem.set(tipo(a.titulo), (contagem.get(tipo(a.titulo)) ?? 0) + 1);
    return {
      total,
      noMes: doMes.length,
      porTipo: [...contagem.entries()].map(([nome, quantidade]) => ({ nome, quantidade })).sort((a, b) => b.quantidade - a.quantidade),
      ultimas: ultimas.map((a) => { const t = a.titulo.split(/[\s·]/)[0]; return { ...a, titulo: NOMES[t] ? NOMES[t] + a.titulo.slice(t.length) : a.titulo, tipo: tipo(a.titulo) }; }),
    };
  }

  // Vale a inspeção mais recente de cada local: inspecionar de novo resolve o aviso.
  // "Minha rotina de hoje": eSocial, mudanças de norma e DDS da semana.
  private async pendenciasDaRotina(
    consultoriaId: string,
    empresa: { id: string; cnae: string | null; grauRisco: number | null; numFuncionarios: number },
    hoje: Date, daConsultoria: boolean,
  ): Promise<Pendencia[]> {
    const r: Pendencia[] = [];
    const semana = new Date(hoje.getTime() - 7 * DIA_MS), trimestre = new Date(hoje.getTime() - 90 * DIA_MS);
    const [eventos, ddsSemana, ddsTrimestre, avisos, lidos] = await Promise.all([
      daConsultoria ? this.prisma.eventoEsocial.groupBy({ by: ['status'], where: { empresaId: empresa.id, status: { in: ['ERRO', 'PENDENTE'] } }, _count: { _all: true } }) : Promise.resolve([] as { status: string; _count: { _all: number } }[]),
      this.prisma.dds.count({ where: { empresaId: empresa.id, data: { gte: semana } } }),
      this.prisma.dds.count({ where: { empresaId: empresa.id, data: { gte: trimestre } } }),
      daConsultoria ? this.prisma.avisoNorma.findMany({ where: { status: 'PUBLICADO', criadoEm: { gte: new Date(hoje.getTime() - 180 * DIA_MS) } }, select: { id: true, titulo: true, normas: true, cnaePrefixos: true, grauRiscoMin: true, funcionariosMin: true } }) : [],
      daConsultoria ? this.prisma.avisoNormaLido.findMany({ where: { consultoriaId }, select: { avisoId: true } }) : [],
    ]);
    const qtd = (st: string) => eventos.find((e) => e.status === st)?._count._all ?? 0;
    if (qtd('ERRO')) r.push({ titulo: `eSocial: ${qtd('ERRO')} evento(s) com erro`, detalhe: 'Veja o motivo em cada evento, corrija o cadastro e gere de novo', nivel: 'vencido', rota: '/esocial', soConsultoria: true });
    if (qtd('PENDENTE')) r.push({ titulo: `eSocial: ${qtd('PENDENTE')} evento(s) para enviar`, detalhe: 'Gerados e assinados, aguardando o envio', nivel: 'pendente', rota: '/esocial', soConsultoria: true });
    const lido = new Set(lidos.map((l) => l.avisoId));
    for (const a of avisos) {
      if (!lido.has(a.id) && afeta(a, empresa)) r.push({ titulo: `Mudança na norma: ${a.titulo}`, detalhe: `${a.normas.join(', ')}. Veja o que muda para esta empresa e marque como lido`, nivel: 'pendente', rota: '@/normas', soConsultoria: true });
    }
    // Só cobra o DDS de quem já faz DDS pelo sistema (houve DDS nos últimos 90 dias, mas não nesta semana).
    if (ddsTrimestre > 0 && ddsSemana === 0) r.push({ titulo: 'DDS da semana', detalhe: 'Nenhum DDS registrado nos últimos 7 dias. Veja os temas sugeridos pelos riscos', nivel: 'pendente', rota: '/operacao#dds' });
    return r;
  }

  private async pendenciasDeReinspecao(empresaId: string, hoje: Date): Promise<Pendencia[]> {
    const lista = await this.prisma.inspecao.findMany({
      where: { empresaId }, orderBy: [{ data: 'desc' }, { createdAt: 'desc' }],
      select: { local: true, titulo: true, proximaInspecao: true },
    });
    const vistos = new Set<string>();
    const out: Pendencia[] = [];
    for (const i of lista) {
      const chave = i.local.trim().toLowerCase();
      if (vistos.has(chave)) continue;
      vistos.add(chave);
      if (!i.proximaInspecao) continue;
      const dias = Math.ceil((i.proximaInspecao.getTime() - hoje.getTime()) / DIA_MS);
      const quando = i.proximaInspecao.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
      if (dias < 0) out.push({ titulo: `Inspeção atrasada: ${i.local}`, detalhe: `Devia ser refeita até ${quando} (${i.titulo})`, nivel: 'vencido' });
      else if (dias <= 15) out.push({ titulo: `Inspecionar de novo: ${i.local}`, detalhe: `Prazo: ${quando} (${i.titulo})`, nivel: 'pendente' });
    }
    return out;
  }

  // Vale o treinamento mais recente de cada tipo: uma reciclagem resolve o vencido.
  // Brigada abaixo do mínimo da IT 17 e AVCB, extintores e outros itens vencidos ou vencendo.
  private pendenciasDeEmergencia(
    empresa: {
      emergencia: unknown;
      controlesEmergencia: { tipo: string; descricao: string; validade: Date | null }[];
      turmas: { fim: Date; validadeMeses: number | null; participantes: { colaboradorId: string }[] }[];
    },
    hoje: Date,
  ): Pendencia[] {
    const pendencias: Pendencia[] = [];
    const config = empresa.emergencia as { divisao: string; risco: string; populacaoPorPavimento: number[]; uf?: string } | null;
    if (config) {
      const calculo = dimensionarBrigada(config.divisao, config.risco, config.populacaoPorPavimento, config.uf);
      const treinados = new Set(
        empresa.turmas.filter((t) => { const v = validadeDaTurma(t); return !v || v >= hoje; }).flatMap((t) => t.participantes.map((p) => p.colaboradorId)),
      ).size;
      if (calculo?.total && treinados < calculo.total) {
        pendencias.push({ titulo: `Brigada incompleta: ${treinados} de ${calculo.total}`, detalhe: 'Treine mais brigadistas (IT 17) em Pessoas e Cultura', nivel: treinados === 0 ? 'vencido' : 'pendente' });
      }
    }
    for (const c of empresa.controlesEmergencia) {
      const dias = Math.ceil((c.validade!.getTime() - hoje.getTime()) / DIA_MS);
      const nome = `${c.tipo === 'AVCB' || c.tipo === 'CLCB' ? c.tipo : c.descricao}`;
      if (dias < 0) pendencias.unshift({ titulo: `${nome} vencido`, detalhe: `Venceu há ${-dias} dia(s)`, nivel: 'vencido', rota: '/emergencia' });
      else if (dias <= (c.tipo === 'AVCB' || c.tipo === 'CLCB' ? 90 : 30)) pendencias.push({ titulo: `${nome} vence em ${dias} dia(s)`, rota: '/emergencia', detalhe: c.tipo === 'AVCB' || c.tipo === 'CLCB' ? 'Comece a renovação junto ao Corpo de Bombeiros' : 'Programe a recarga ou manutenção', nivel: 'pendente' });
    }
    return pendencias;
  }

  private pendenciasDeTreinamento(
    colaboradores: { nome: string; treinamentos: { turma: { nome: string; fim: Date; validadeMeses: number | null } }[] }[],
    hoje: Date,
  ): Pendencia[] {
    const vencidos: string[] = [];
    const aVencer: string[] = [];
    for (const c of colaboradores) {
      const ultimo = new Map<string, Date | null>();
      for (const { turma } of [...c.treinamentos].sort((a, b) => b.turma.fim.getTime() - a.turma.fim.getTime())) {
        if (!ultimo.has(turma.nome)) ultimo.set(turma.nome, validadeDaTurma(turma));
      }
      for (const [nome, validade] of ultimo) {
        if (!validade) continue;
        const dias = Math.ceil((validade.getTime() - hoje.getTime()) / DIA_MS);
        if (dias < 0) vencidos.push(`${nome} (${c.nome})`);
        else if (dias <= 30) aVencer.push(`${nome} (${c.nome})`);
      }
    }
    const lista = (itens: string[]) => (itens.length > 3 ? `${itens.slice(0, 3).join(', ')} e mais ${itens.length - 3}` : itens.join(', '));
    const pendencias: Pendencia[] = [];
    if (vencidos.length) pendencias.push({ titulo: `Treinamento vencido: ${vencidos.length}`, detalhe: lista(vencidos), nivel: 'vencido' });
    if (aVencer.length) pendencias.push({ titulo: `Treinamento vence em até 30 dias: ${aVencer.length}`, detalhe: lista(aVencer), nivel: 'pendente' });
    return pendencias;
  }

  private pendenciasDaCipa(empresa: Parameters<typeof situacaoCipa>[0], hoje: Date): Pendencia[] {
    const { dimensionamento: d, calendario: c, conclusao, representante } = situacaoCipa(empresa);
    const data = (x: Date) => x.toLocaleDateString('pt-BR', { timeZone: 'UTC' });

    if (d.situacao === 'REPRESENTANTE') {
      // Atendida por SESMT, MEI ou sem número de empregados: não há representante a cobrar.
      if (conclusao !== 'REPRESENTANTE' || representante) return [];
      return [{ titulo: 'Nomeie o representante da NR-05', detalhe: 'A empresa não precisa de CIPA, mas precisa de um representante', nivel: 'pendente' }];
    }
    if (d.situacao !== 'CIPA') return [];
    if (!c) {
      return [{
        titulo: 'Organize a CIPA',
        detalhe: `${d.efetivos} efetivo(s) e ${d.suplentes} suplente(s) de cada lado. Informe o mandato atual, se já houver`,
        nivel: 'pendente',
      }];
    }
    if (c.fimMandato < hoje) return [{ titulo: 'Mandato da CIPA vencido', detalhe: `Terminou em ${data(c.fimMandato)}`, nivel: 'vencido' }];
    if (c.eleicaoAte < hoje) return [{ titulo: 'Eleição da CIPA atrasada', detalhe: `Devia ocorrer até ${data(c.eleicaoAte)}`, nivel: 'vencido' }];
    if (c.convocacaoAte < hoje) {
      return [{ titulo: 'Edital da CIPA atrasado', detalhe: `A convocação devia sair até ${data(c.convocacaoAte)}; eleição até ${data(c.eleicaoAte)}`, nivel: 'vencido' }];
    }
    const dias = Math.ceil((c.convocacaoAte.getTime() - hoje.getTime()) / DIA_MS);
    if (dias <= 30) return [{ titulo: `Publique o edital da CIPA em até ${dias} dia(s)`, detalhe: `Prazo: ${data(c.convocacaoAte)}`, nivel: 'pendente' }];
    return [];
  }

  // ASO e CA viram uma tarefa por situação, com os nomes, para não lotar o painel.
  private pendenciasDosColaboradores(
    colaboradores: { nome: string; asos: { proximoExame: Date | null }[]; entregasEpi: { epi: string; validadeCa: Date | null; dataEntrega: Date; vidaUtilDias: number | null }[] }[],
    hoje: Date,
  ): Pendencia[] {
    const asoVencido: string[] = [];
    const asoAVencer: string[] = [];
    const caVencido: string[] = [];
    const trocaVencida: string[] = [];
    const trocaProxima: string[] = [];
    for (const c of colaboradores) {
      const proximo = c.asos[0]?.proximoExame;
      if (proximo) {
        const dias = Math.ceil((proximo.getTime() - hoje.getTime()) / DIA_MS);
        if (dias < 0) asoVencido.push(c.nome);
        else if (dias <= 30) asoAVencer.push(c.nome);
      }
      // Só a entrega mais recente de cada EPI conta: uma troca resolve o CA vencido.
      const vistos = new Set<string>();
      for (const e of c.entregasEpi) {
        const chave = e.epi.trim().toLowerCase();
        if (vistos.has(chave)) continue;
        vistos.add(chave);
        if (e.validadeCa && e.validadeCa < hoje) caVencido.push(`${e.epi} (${c.nome})`);
        // Vida útil: troca prevista vencida ou nos próximos 15 dias (descartáveis ficam de fora).
        const troca = e.vidaUtilDias && e.vidaUtilDias >= 7 ? trocaPrevista(e.dataEntrega, e.vidaUtilDias)! : null;
        if (troca && troca < hoje) trocaVencida.push(`${e.epi} (${c.nome})`);
        else if (troca && troca.getTime() - hoje.getTime() <= 15 * DIA_MS) trocaProxima.push(`${e.epi} (${c.nome})`);
      }
    }

    const lista = (nomes: string[]) => (nomes.length > 3 ? `${nomes.slice(0, 3).join(', ')} e mais ${nomes.length - 3}` : nomes.join(', '));
    const pendencias: Pendencia[] = [];
    if (asoVencido.length) pendencias.push({ titulo: `ASO vencido: ${asoVencido.length} colaborador(es)`, detalhe: lista(asoVencido), nivel: 'vencido' });
    if (caVencido.length) pendencias.push({ titulo: `EPI com CA vencido: ${caVencido.length}`, detalhe: `Troque o EPI: ${lista(caVencido)}`, nivel: 'vencido' });
    if (asoAVencer.length) pendencias.push({ titulo: `ASO vence em até 30 dias: ${asoAVencer.length}`, detalhe: lista(asoAVencer), nivel: 'pendente' });
    if (trocaVencida.length) pendencias.push({ titulo: `Troca de EPI atrasada: ${trocaVencida.length}`, detalhe: `Passou da vida útil: ${lista(trocaVencida)}. Veja em Almoxarifado de EPI`, nivel: 'vencido' });
    if (trocaProxima.length) pendencias.push({ titulo: `Troca de EPI em até 15 dias: ${trocaProxima.length}`, detalhe: `${lista(trocaProxima)}. Confira o saldo no almoxarifado`, nivel: 'pendente' });
    return pendencias;
  }

  // Vale o registro mais recente de cada vacina (pelo nome antes do traço) ou de cada tipo de exame, por funcionário.
  private pendenciasDoProntuario(regs: { tipo: string; titulo: string; data: Date; proximaData: Date | null; colaborador: { id: string; nome: string } }[], hoje: Date): Pendencia[] {
    const chave = (r: { tipo: string; titulo: string; colaborador: { id: string } }) => `${r.colaborador.id}|${r.tipo}|${r.tipo === 'VACINA' ? r.titulo.split(/[-–(]/)[0].trim().toLowerCase() : ''}`;
    const ultimo = new Map<string, (typeof regs)[number]>();
    for (const r of regs) { const k = chave(r); const a = ultimo.get(k); if (!a || r.data > a.data) ultimo.set(k, r); }
    const NOME: Record<string, string> = { VACINA: 'vacina', AUDIOMETRIA: 'audiometria', ESPIROMETRIA: 'espirometria', OUTRO: 'exame' };
    const vencidos: string[] = []; const aVencer: string[] = [];
    for (const r of ultimo.values()) {
      const dias = Math.floor((r.proximaData!.getTime() - hoje.getTime()) / DIA_MS);
      const txt = `${r.colaborador.nome} (${r.tipo === 'VACINA' ? r.titulo : NOME[r.tipo]})`;
      if (dias < 0) vencidos.push(txt); else if (dias <= 30) aVencer.push(txt);
    }
    const lista = (l: string[]) => l.slice(0, 5).join(', ') + (l.length > 5 ? ` e mais ${l.length - 5}` : '');
    const out: Pendencia[] = [];
    if (vencidos.length) out.push({ titulo: `Vacina ou exame atrasado: ${vencidos.length}`, detalhe: lista(vencidos), nivel: 'vencido' });
    if (aVencer.length) out.push({ titulo: `Vacina ou exame em até 30 dias: ${aVencer.length}`, detalhe: lista(aVencer), nivel: 'pendente' });
    return out;
  }
}
