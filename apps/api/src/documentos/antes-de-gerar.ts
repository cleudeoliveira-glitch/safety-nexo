import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { examesPelosRiscos } from '../empresas/exames-por-risco';
import { lerFuncoes, nomeGhe } from '../empresas/ghe-ambiente';
import { PrismaService } from '../prisma/prisma.service';
import { nivelRisco } from './nivel-risco';
import { aplicarTrabalhadoresDigitados, ContagemTrabalhadores, contarTrabalhadores, EfetivoMantido, ehDigitado, quantidadeDigitada } from './trabalhadores';
import { ehAgenteLtcat } from './ltcat.template';
import { compararRetratos, lerRetrato, tirarRetrato } from './retrato';

// Conferência rápida antes de gerar o PGR, o PCMSO ou o LTCAT.
// Aparece no alto da pré-visualização: a pessoa vê o que falta antes de autorizar o PDF.
// Não trava nada: quem decide se gera assim mesmo é a responsável técnica.
export type AvisoAntes = { tipo: 'FALTA' | 'ATENCAO' | 'INFO'; texto: string; corrigir: string; link?: string };

// Botão "Corrigir" da prévia: leva direto para a tela onde se acerta o que o aviso pede.
export function linkParaCorrigir(empresaId: string, corrigir: string, texto = ''): string | undefined {
  const base = `/empresas/${empresaId}`;
  if (/médico/i.test(texto) && /aba Dados/.test(corrigir)) return `${base}#medico`;
  if (/aba Dados/.test(corrigir)) return `${base}#dados`;
  if (/^Prevenção/.test(corrigir)) return `${base}/prevencao`;
  if (/^Colaboradores/.test(corrigir)) return `${base}/colaboradores`;
  if (corrigir.startsWith(CADASTRO) || /no GHE|nos GHEs|valor medido|PPP e o S-2240/.test(corrigir)) return `${base}#ghes`;
  return undefined;
}
export const DOCUMENTOS_CONFERIDOS = ['pgr', 'pcmso', 'ltcat'] as const;
export type DocConferido = (typeof DOCUMENTOS_CONFERIDOS)[number];

// Quadro de conferência dos trabalhadores (aba Dados da empresa): de onde vem cada número.
export type ConferenciaTrabalhadores = ContagemTrabalhadores & {
  ghes: { id: string; nome: string; origem: 'CADASTRO' | 'DIGITADO'; trabalhadores: number; semFuncao: boolean }[];
};

// Aviso de divergência entre o número declarado da empresa e o que sai nos documentos.
export function avisoDivergencia(c: ContagemTrabalhadores): AvisoAntes | null {
  if (!c.divergente) return null;
  const partes = [c.cadastrados && `${c.cadastrados} cadastrado(s) e ativo(s)`, c.digitados && `${c.digitados} digitado(s) nas funções dos GHEs`].filter(Boolean).join(' + ');
  return {
    tipo: 'ATENCAO',
    texto: `A empresa declarou ${c.declarados} trabalhador(es), mas o documento vai sair com ${c.total} (${partes}). A CIPA continua usando os ${c.declarados} declarados.`,
    corrigir: 'Cadastro da empresa, aba Dados: no quadro "Conferência de trabalhadores", revise o número informado, cadastre os colaboradores que faltam ou escolha manter o efetivo declarado.',
  };
}

const lista = (l: string[], max = 3) => `${l.slice(0, max).join(', ')}${l.length > max ? ` e mais ${l.length - max}` : ''}`;
// Mesma regra da conferência: "Audiometria tonal" e "Audiometria ocupacional" contam como o mesmo exame.
const semAcento = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const chaveExame = (nome: string) => semAcento(nome).replace(/\(.*?\)/g, '').split(/[\s,]+/).find((p) => p.length > 3) ?? semAcento(nome);
const qt = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
const CADASTRO = 'Cadastro da empresa, aba Grupos (GHE) e riscos';

@Injectable()
export class AntesDeGerarService {
  constructor(private readonly prisma: PrismaService) {}

  async conferir(consultoriaId: string, empresaId: string, doc: DocConferido): Promise<AvisoAntes[]> {
    const empresa = await this.prisma.empresa.findFirst({
      where: { id: empresaId, consultoriaId },
      include: {
        ghes: { orderBy: { nome: 'asc' }, include: { riscos: true, exames: true, _count: { select: { colaboradores: { where: { dataDesligamento: null } } } } } },
        _count: { select: { colaboradores: { where: { dataDesligamento: null, gheId: null } } } },
      },
    });
    if (!empresa) throw new NotFoundException('Empresa não encontrada');
    aplicarTrabalhadoresDigitados(empresa);
    const ativos = await this.prisma.colaborador.findMany({ where: { empresaId, dataDesligamento: null }, select: { gheId: true } });
    const contagem = contarTrabalhadores(empresa, ativos);
    const divergencia = avisoDivergencia(contagem);
    const avisos: AvisoAntes[] = [];
    const add = (tipo: AvisoAntes['tipo'], texto: string, corrigir: string) => avisos.push({ tipo, texto, corrigir, link: linkParaCorrigir(empresaId, corrigir, texto) });
    const ghes = empresa.ghes;

    if (!ghes.length) {
      add('FALTA', 'Nenhum GHE cadastrado. O documento sai sem inventário de riscos.', `${CADASTRO}: crie os grupos por setor e função.`);
      return avisos;
    }
    if (!empresa.responsavelTecnicoNome?.trim()) add('FALTA', 'Falta o responsável técnico. O documento sai sem nome e registro de quem elaborou.', 'Cadastro da empresa, aba Dados e responsáveis.');
    if (!empresa.grauRisco) add('ATENCAO', 'Falta o grau de risco da empresa. Ele define a CIPA, o SESMT e aparece na identificação do documento.', 'Cadastro da empresa, aba Dados e responsáveis: informe o CNAE ou escolha o grau.');

    if (doc === 'pgr') {
      const semRisco = ghes.filter((g) => !g.riscos.length).map(nomeGhe);
      if (semRisco.length) add('FALTA', `${qt(semRisco.length, 'GHE', 'GHEs')} sem nenhuma exposição cadastrada: ${lista(semRisco)}.`, `${CADASTRO}: inclua os riscos ou, se o grupo não tiver exposição, escreva isso na descrição.`);
      const semFuncao = ghes.filter((g) => !lerFuncoes(g.funcoes).length).map(nomeGhe);
      if (semFuncao.length) add('FALTA', `${qt(semFuncao.length, 'GHE', 'GHEs')} sem funções: ${lista(semFuncao)}. A NR-01 pede o GHE por setor e função.`, `${CADASTRO}: informe as funções do grupo.`);
      const semAtividade = ghes.flatMap((g) => lerFuncoes(g.funcoes).filter((f) => !f.atividades?.trim()).map((f) => `${f.nome} (${nomeGhe(g)})`));
      if (semAtividade.length) add('ATENCAO', `${qt(semAtividade.length, 'função', 'funções')} sem a descrição das atividades: ${lista(semAtividade)}.`, `${CADASTRO}: descreva o que cada função faz.`);
      const semSetor = ghes.filter((g) => !g.setor?.trim()).map(nomeGhe);
      if (semSetor.length) add('ATENCAO', `${qt(semSetor.length, 'GHE', 'GHEs')} sem setor: ${lista(semSetor)}.`, `${CADASTRO}: informe o setor de cada grupo.`);
      const semMedida = ghes.flatMap((g) => g.riscos.filter((r) => nivelRisco(r.severidade, r.probabilidade) !== 'BAIXO' && ![r.medidasControle, r.medidasEpc, r.medidasEpi].some((m) => m?.trim())).map((r) => `${r.agente} (${nomeGhe(g)})`));
      if (semMedida.length) add('ATENCAO', `${qt(semMedida.length, 'risco moderado ou acima', 'riscos moderados ou acima')} sem nenhuma medida de controle: ${lista(semMedida)}.`, `${CADASTRO}: em cada risco, use "Classificar e editar medidas".`);
      // GHE sem colaborador cadastrado usa a quantidade digitada em cada função: ela não pode faltar.
      const semQtd = ghes.filter(ehDigitado).flatMap((g) => lerFuncoes(g.funcoes).filter((f) => f.quantidade == null).map((f) => `${f.nome} (${nomeGhe(g)})`));
      if (semQtd.length) add('FALTA', `${qt(semQtd.length, 'função', 'funções')} sem a quantidade de trabalhadores: ${lista(semQtd)}. O PGR e o PCMSO precisam do número por função.`, `${CADASTRO}: na etapa 2. Equipe, informe quantos trabalham em cada função (ou cadastre os colaboradores).`);
      if (!empresa.descricaoProcessos?.trim()) add('INFO', 'Sem a descrição dos processos da empresa. O PGR usa um texto geral.', 'Cadastro da empresa, aba Dados e responsáveis.');
      // A NR-01 pede o inventário e o plano de ação juntos: PGR sem nenhuma ação fica incompleto.
      const temRiscoRelevante = ghes.some((g) => g.riscos.some((r) => nivelRisco(r.severidade, r.probabilidade) !== 'BAIXO'));
      if (temRiscoRelevante && !(await this.prisma.acaoCorretiva.count({ where: { empresaId } }))) {
        add('ATENCAO', 'O plano de ação está vazio. O PGR sai com "Ainda não há ações cadastradas", e a NR-01 pede o inventário junto com o plano.', 'Prevenção, Plano de ação: use "Criar ações dos riscos do PGR" e ajuste prazos e responsáveis.');
      }
      // O que mudou desde o último PGR emitido, pelo retrato guardado na emissão.
      const ultimo = await this.prisma.documento.findFirst({ where: { empresaId, tipo: 'PGR', NOT: { retrato: { equals: Prisma.DbNull } } }, orderBy: { versao: 'desc' }, select: { versao: true, geradoEm: true, retrato: true } });
      const retrato = lerRetrato(ultimo?.retrato);
      if (ultimo && retrato) {
        const m = compararRetratos(retrato, tirarRetrato(ghes, new Date()));
        const quando = ultimo.geradoEm.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
        add('INFO', m.linhas.length ? `Desde a versão ${ultimo.versao} (${quando}): ${m.linhas.join('; ')}.` : `Nada mudou nos GHEs desde a versão ${ultimo.versao} (${quando}).`,
          m.linhas.length ? 'Isso entra sozinho no histórico de revisões desta versão.' : 'Se for só reemitir, pode gerar.');
      }
    }

    if (doc === 'pcmso') {
      if (!empresa.medicoPcmsoNome?.trim()) add('FALTA', 'Falta o médico responsável pelo PCMSO.', 'Cadastro da empresa, aba Dados e responsáveis.');
      const semExame = ghes.filter((g) => !g.exames.length).map(nomeGhe);
      if (semExame.length) add('FALTA', `${qt(semExame.length, 'GHE', 'GHEs')} sem exames: ${lista(semExame)}.`, `${CADASTRO}: use "Sugerir exames pelos riscos".`);
      const faltam: string[] = [];
      for (const g of ghes) {
        if (!g.riscos.length) continue;
        const tem = new Set(g.exames.map((e) => chaveExame(e.nome)));
        const sugeridos = examesPelosRiscos(g.riscos).filter((e) => e.tipo === 'COMPLEMENTAR' && !tem.has(chaveExame(e.nome)));
        if (sugeridos.length) faltam.push(`${nomeGhe(g)}: ${sugeridos.map((e) => e.nome).join(', ')}`);
      }
      if (faltam.length) add('ATENCAO', `Exames que os riscos pedem e ainda não estão no GHE: ${lista(faltam, 2)}.`, 'Confira com o médico do PCMSO.');
    }

    if (doc === 'ltcat') {
      const agentes = ghes.flatMap((g) => g.riscos.filter((r) => ehAgenteLtcat(r.tipo)).map((r) => ({ g, r })));
      if (!agentes.length) add('INFO', 'Nenhum agente físico, químico ou biológico cadastrado. O LTCAT sai dizendo que não há exposição.', 'Se houver exposição, cadastre o agente no GHE.');
      const semAvaliacao = agentes.filter((x) => !x.r.tipoAvaliacao).map((x) => `${x.r.agente} (${nomeGhe(x.g)})`);
      if (semAvaliacao.length) add('FALTA', `${qt(semAvaliacao.length, 'agente', 'agentes')} sem avaliação: ${lista(semAvaliacao)}.`, `${CADASTRO}: em cada risco, abra "falta avaliar para LTCAT/PPP".`);
      const semMedicao = agentes.filter((x) => x.r.tipoAvaliacao === 'QUANTITATIVA' && (!x.r.intensidade?.trim() || !x.r.tecnicaMedicao?.trim())).map((x) => `${x.r.agente} (${nomeGhe(x.g)})`);
      if (semMedicao.length) add('ATENCAO', `${qt(semMedicao.length, 'avaliação quantitativa', 'avaliações quantitativas')} sem o resultado ou sem a técnica usada: ${lista(semMedicao)}.`, 'Informe o valor medido e a metodologia (ex.: NHO 01).');
      const semEficacia = agentes.filter((x) => x.r.medidasEpi?.trim() && x.r.epiEficaz == null).map((x) => `${x.r.agente} (${nomeGhe(x.g)})`);
      if (semEficacia.length) add('ATENCAO', `${qt(semEficacia.length, 'risco', 'riscos')} com EPI sem dizer se ele é eficaz: ${lista(semEficacia)}.`, 'O PPP e o S-2240 dependem dessa resposta.');
    }

    if (empresa._count.colaboradores) add('ATENCAO', `${qt(empresa._count.colaboradores, 'colaborador sem GHE entra', 'colaboradores sem GHE entram')} no total de trabalhadores, mas não aparece(m) em nenhum grupo nem no inventário de riscos.`, 'Colaboradores: ligue cada pessoa ao seu grupo.');
    if (divergencia) avisos.push({ ...divergencia, link: `/empresas/${empresaId}#dados` });
    else if (contagem.mantido) add('INFO', `O documento sai com os ${contagem.declarados} trabalhadores informados no cadastro da empresa (você decidiu manter esse número; há ${contagem.contados} no cadastro). O quadro por função mostra só os cadastrados.`, 'Para voltar a usar o cadastro, veja o quadro "Conferência de trabalhadores" na aba Dados.');
    const ordem = { FALTA: 0, ATENCAO: 1, INFO: 2 };
    return avisos.sort((a, b) => ordem[a.tipo] - ordem[b.tipo]);
  }

  // Conferência: declarados x cadastrados x digitados, e o número que sai nos documentos.
  // "Manter efetivo declarado": guarda os números de agora. Não mexe no cadastro nem no número informado.
  async manterEfetivo(consultoriaId: string, empresaId: string, manter: boolean, por: string | null): Promise<ConferenciaTrabalhadores> {
    const atual = await this.conferenciaTrabalhadores(consultoriaId, empresaId);
    if (manter) {
      if (atual.declarados <= 0) throw new BadRequestException('Informe primeiro o número de funcionários no cadastro da empresa.');
      if (atual.contados >= atual.declarados) throw new BadRequestException('O cadastro já chegou ao número informado. Não há o que manter.');
    }
    const valor: EfetivoMantido | null = manter ? { declarados: atual.declarados, contados: atual.contados, em: new Date().toISOString(), por } : null;
    await this.prisma.empresa.update({ where: { id: empresaId }, data: { efetivoMantido: valor ?? Prisma.DbNull } });
    return this.conferenciaTrabalhadores(consultoriaId, empresaId);
  }

  async conferenciaTrabalhadores(consultoriaId: string, empresaId: string): Promise<ConferenciaTrabalhadores> {
    const empresa = await this.prisma.empresa.findFirst({
      where: { id: empresaId, consultoriaId },
      include: { ghes: { orderBy: { nome: 'asc' }, select: { id: true, nome: true, codigo: true, funcoes: true, _count: { select: { colaboradores: { where: { dataDesligamento: null } } } } } } },
    });
    if (!empresa) throw new NotFoundException('Empresa não encontrada');
    aplicarTrabalhadoresDigitados(empresa);
    const ativos = await this.prisma.colaborador.findMany({ where: { empresaId, dataDesligamento: null }, select: { gheId: true } });
    return {
      ...contarTrabalhadores(empresa, ativos),
      ghes: empresa.ghes.map((g) => ({
        id: g.id,
        nome: nomeGhe(g),
        origem: ehDigitado(g) ? 'DIGITADO' : 'CADASTRO',
        trabalhadores: ehDigitado(g) ? quantidadeDigitada(g) : g._count.colaboradores,
        semFuncao: !lerFuncoes(g.funcoes).length,
      })),
    };
  }
}
