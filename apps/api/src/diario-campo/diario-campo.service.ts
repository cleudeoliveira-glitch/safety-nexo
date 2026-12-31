import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { join } from 'path';
import { Guarda } from '../common/guarda';
import { emPrevia } from '../common/plano';
import { ContextoDocumentoService } from '../documentos/contexto.service';
import { documentoHtml, escape } from '../documentos/layout';
import { PdfService } from '../documentos/pdf.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  COMPLEMENTOS, Complementos, Contagem, doResponsavel, indicadores, limparComplementos, noLocal, NOME_PARTE, ordenarPorHorario, Parte, partesValidas, periodo,
} from './diario-campo';

// Fotos tiradas para o próprio diário. As das inspeções continuam onde estão e só são lidas para o PDF.
const guarda = new Guarda('diario-campo', process.env.DIARIO_DIR ?? join(__dirname, '..', '..', 'storage', 'diario-campo'));
const guardaInspecoes = new Guarda('inspecoes', process.env.INSPECOES_DIR ?? join(__dirname, '..', '..', 'storage', 'inspecoes'));
export const MAX_FOTOS_DIARIO = 10; // fotos enviadas direto no diário
const MAX_FOTOS_PDF = 16; // total no PDF (do diário + das inspeções)
const TIPOS: Record<string, string> = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

export type FotoDiario =
  | { origem: 'INSPECAO'; inspecaoId: string; n: number; legenda?: string }
  | { origem: 'DIARIO'; caminho: string; tipo: string; legenda?: string };
const fotosDe = (v: unknown) => (Array.isArray(v) ? (v as FotoDiario[]) : []);
type FotoInspecao = { caminho: string; tipo: string; legenda?: string };
const fotosInspecao = (v: unknown) => (Array.isArray(v) ? (v as FotoInspecao[]) : []);
type ItemNc = { texto: string; resposta: string; observacao?: string };

const TZ = 'America/Sao_Paulo';
const data = (d: Date | null | undefined) => (d ? new Date(d).toLocaleDateString('pt-BR', { timeZone: 'UTC' }) : '—');
const dataHora = (d: Date | null | undefined) => (d ? new Date(d).toLocaleString('pt-BR', { timeZone: TZ, dateStyle: 'short', timeStyle: 'short' }) : '—');
const TIPO_PT: Record<string, string> = { ALTURA: 'Trabalho em altura', ESPACO_CONFINADO: 'Espaço confinado', QUENTE: 'Trabalho a quente', ELETRICIDADE: 'Eletricidade', ICAMENTO: 'Içamento', ESCAVACAO: 'Escavação' };

export type DadosDiario = {
  data: string; dataFim?: string | null; local?: string | null; responsavel: string; soDoResponsavel?: boolean;
  incluir?: string[]; complementos?: Record<string, unknown>; fotos?: { origem: 'INSPECAO'; inspecaoId: string; n: number; legenda?: string }[];
};

@Injectable()
export class DiarioCampoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly contexto: ContextoDocumentoService,
    private readonly pdf: PdfService,
  ) {}

  private async empresa(consultoriaId: string, empresaId: string) {
    const e = await this.prisma.empresa.findFirst({ where: { id: empresaId, consultoriaId }, select: { id: true, razaoSocial: true } });
    if (!e) throw new NotFoundException('Empresa não encontrada');
    return e;
  }

  private async achar(consultoriaId: string, empresaId: string, id: string) {
    const d = await this.prisma.diarioCampo.findFirst({ where: { id, empresaId, empresa: { consultoriaId } } });
    if (!d) throw new NotFoundException('Diário não encontrado');
    return d;
  }

  private periodoOuErro(dataIni: string | Date, dataFim?: string | Date | null) {
    try { return periodo(dataIni, dataFim); } catch (e) { throw new BadRequestException((e as Error).message); }
  }

  // Busca o que já foi registrado no período. Nada de saúde (ASO, atestado), rosto ou relato entra aqui.
  async coletar(consultoriaId: string, empresaId: string, filtro: { data: string | Date; dataFim?: string | Date | null; local?: string | null; responsavel?: string | null; soDoResponsavel?: boolean }) {
    await this.empresa(consultoriaId, empresaId);
    const { inicio, fim, umDia } = this.periodoOuErro(filtro.data, filtro.dataFim);
    const no = { gte: inicio, lt: fim };
    const local = filtro.local?.trim() || null;
    const meu = (quem: string | null | undefined) => !filtro.soDoResponsavel || !filtro.responsavel || doResponsavel(filtro.responsavel, quem);

    const [dds, aprs, pts, inspecoes, entregas, turmas, abertas, feitas, pendentes, deRelato] = await Promise.all([
      this.prisma.dds.findMany({ where: { empresaId, data: no }, orderBy: { data: 'asc' }, select: { id: true, tema: true, data: true, local: true, ministrante: true, duracaoMin: true, participantes: true } }),
      this.prisma.apr.findMany({ where: { empresaId, data: no }, orderBy: { data: 'asc' }, select: { id: true, numero: true, atividade: true, local: true, data: true, responsavel: true } }),
      this.prisma.permissaoTrabalho.findMany({ where: { empresaId, inicio: { lt: fim }, fim: { gte: inicio } }, orderBy: { inicio: 'asc' }, select: { id: true, numero: true, tipo: true, atividade: true, local: true, inicio: true, fim: true, emitente: true, encerradaEm: true } }),
      this.prisma.inspecao.findMany({ where: { empresaId, data: no }, orderBy: { data: 'asc' }, select: { id: true, titulo: true, local: true, data: true, inspetor: true, itens: true, fotos: true } }),
      this.prisma.entregaEpi.findMany({ where: { colaborador: { empresaId }, dataEntrega: no }, orderBy: { dataEntrega: 'asc' }, select: { epi: true, ca: true, quantidade: true, dataEntrega: true, colaboradorId: true, colaborador: { select: { nome: true } } } }),
      this.prisma.turma.findMany({ where: { empresaId, fim: no }, orderBy: { fim: 'asc' }, select: { id: true, nome: true, norma: true, local: true, instrutor: true, inicio: true, fim: true, cargaHoraria: true, _count: { select: { participantes: true } } } }),
      this.prisma.acaoCorretiva.findMany({ where: { empresaId, criadoEm: no, origem: { not: 'RELATO' } }, orderBy: { criadoEm: 'asc' }, select: { id: true, descricao: true, local: true, responsavel: true, prazo: true, prioridade: true, origemTexto: true, status: true } }),
      this.prisma.acaoCorretiva.findMany({ where: { empresaId, status: 'FEITA', feitaEm: no, origem: { not: 'RELATO' } }, orderBy: { feitaEm: 'asc' }, select: { id: true, descricao: true, local: true, feitaEm: true, feitaPor: true, origemTexto: true } }),
      this.prisma.acaoCorretiva.findMany({ where: { empresaId, status: { not: 'FEITA' }, prazo: { lt: fim }, origem: { not: 'RELATO' } }, orderBy: { prazo: 'asc' }, take: 40, select: { id: true, descricao: true, local: true, responsavel: true, prazo: true } }),
      this.prisma.acaoCorretiva.count({ where: { empresaId, origem: 'RELATO', OR: [{ criadoEm: no }, { feitaEm: no }] } }),
    ]);

    const ddsF = dds.filter((d) => noLocal(local, d.local) && meu(d.ministrante));
    const aprsF = aprs.filter((a) => noLocal(local, a.local) && meu(a.responsavel));
    const ptsF = pts.filter((p) => noLocal(local, p.local) && meu(p.emitente));
    const inspF = inspecoes.filter((i) => noLocal(local, i.local) && meu(i.inspetor));
    const turmasF = turmas.filter((t) => noLocal(local, t.local) && meu(t.instrutor));
    const abertasF = abertas.filter((a) => noLocal(local, a.local));
    const feitasF = feitas.filter((a) => noLocal(local, a.local));
    const pendF = pendentes.filter((a) => noLocal(local, a.local));

    const desvios = inspF.flatMap((i) => ((i.itens as ItemNc[]) ?? []).filter((x) => x.resposta === 'NC').map((x) => ({ inspecao: i.titulo, local: i.local, data: i.data, item: x.texto, observacao: x.observacao ?? null })));
    // EPI agrupado por item: quem trabalha no campo quer saber o que saiu e para quantas pessoas.
    const porEpi = new Map<string, { epi: string; ca: string; quantidade: number; pessoas: Set<string>; nomes: Set<string> }>();
    for (const e of entregas) {
      const k = `${e.epi}|${e.ca}`;
      const g = porEpi.get(k) ?? { epi: e.epi, ca: e.ca, quantidade: 0, pessoas: new Set<string>(), nomes: new Set<string>() };
      g.quantidade += e.quantidade; g.pessoas.add(e.colaboradorId); g.nomes.add(e.colaborador.nome);
      porEpi.set(k, g);
    }
    const epis = [...porEpi.values()].map((g) => ({ epi: g.epi, ca: g.ca, quantidade: g.quantidade, pessoas: g.pessoas.size, nomes: [...g.nomes].sort() }));
    const participantesDds = new Set(ddsF.flatMap((d) => d.participantes));

    const contagem: Contagem = {
      dds: ddsF.length, pessoasDds: ddsF.reduce((s, d) => s + d.participantes.length, 0), aprs: aprsF.length, pts: ptsF.length, inspecoes: inspF.length, desvios: desvios.length,
      epis: epis.reduce((s, e) => s + e.quantidade, 0), pessoasEpi: new Set(entregas.map((e) => e.colaboradorId)).size,
      treinamentos: turmasF.length, pessoasTreinadas: turmasF.reduce((s, t) => s + t._count.participantes, 0),
      acoesAbertas: abertasF.length, acoesFeitas: feitasF.length, pendencias: pendF.length,
    };

    return {
      inicio: inicio.toISOString().slice(0, 10), fim: new Date(fim.getTime() - 86_400_000).toISOString().slice(0, 10), umDia,
      contagem,
      registros: {
        dds: ordenarPorHorario(ddsF.map((d) => ({ quando: d.data, titulo: d.tema, local: d.local, quem: d.ministrante, detalhe: `${d.participantes.length} participante(s) · ${d.duracaoMin} min` }))),
        aprs: ordenarPorHorario(aprsF.map((a) => ({ quando: a.data, titulo: `APR nº ${a.numero} · ${a.atividade}`, local: a.local, quem: a.responsavel, detalhe: null as string | null }))),
        pts: ordenarPorHorario(ptsF.map((p) => ({ quando: p.inicio, titulo: `PT nº ${p.numero} · ${TIPO_PT[p.tipo] ?? p.tipo} · ${p.atividade}`, local: p.local, quem: p.emitente, detalhe: `${dataHora(p.inicio)} até ${dataHora(p.fim)}${p.encerradaEm ? ' · encerrada' : ' · em aberto'}` }))),
        inspecoes: ordenarPorHorario(inspF.map((i) => {
          const itens = (i.itens as ItemNc[]) ?? [];
          const nc = itens.filter((x) => x.resposta === 'NC').length;
          return { quando: i.data, titulo: i.titulo, local: i.local, quem: i.inspetor, detalhe: `${itens.length} item(ns) · ${nc} fora do padrão · ${fotosInspecao(i.fotos).length} foto(s)` };
        })),
        desvios,
        epis,
        treinamentos: turmasF.map((t) => ({ quando: t.fim, titulo: `${t.nome}${t.norma ? ` (${t.norma})` : ''}`, local: t.local, quem: t.instrutor, detalhe: `${t.cargaHoraria} h · ${t._count.participantes} pessoa(s)` })),
        acoesAbertas: abertasF.map((a) => ({ descricao: a.descricao, local: a.local, responsavel: a.responsavel, prazo: a.prazo, origem: a.origemTexto, prioridade: a.prioridade })),
        acoesFeitas: feitasF.map((a) => ({ descricao: a.descricao, local: a.local, feitaEm: a.feitaEm, feitaPor: a.feitaPor, origem: a.origemTexto })),
        pendencias: pendF.map((a) => ({ descricao: a.descricao, local: a.local, responsavel: a.responsavel, prazo: a.prazo, atrasada: !!a.prazo && a.prazo < inicio })),
      },
      fotosDisponiveis: inspF.flatMap((i) => fotosInspecao(i.fotos).map((f, n) => ({ inspecaoId: i.id, n, legenda: f.legenda ?? '', titulo: `${i.titulo} · ${i.local}` }))),
      sugestaoEfetivo: participantesDds.size || null,
      acoesDeRelatoFora: deRelato,
    };
  }

  // Histórico: do mais novo ao mais antigo, com filtro de período e responsável.
  async listar(consultoriaId: string, empresaId: string, f: { de?: string; ate?: string; responsavel?: string }) {
    await this.empresa(consultoriaId, empresaId);
    const data: { gte?: Date; lte?: Date } = {};
    if (f.de && /^\d{4}-\d{2}-\d{2}/.test(f.de)) data.gte = new Date(`${f.de.slice(0, 10)}T00:00:00Z`);
    if (f.ate && /^\d{4}-\d{2}-\d{2}/.test(f.ate)) data.lte = new Date(`${f.ate.slice(0, 10)}T00:00:00Z`);
    const lista = await this.prisma.diarioCampo.findMany({
      where: { empresaId, ...(data.gte || data.lte ? { data } : {}), ...(f.responsavel?.trim() ? { responsavel: { contains: f.responsavel.trim(), mode: 'insensitive' as const } } : {}) },
      orderBy: [{ data: 'desc' }, { criadoEm: 'desc' }], take: 200,
      select: { id: true, data: true, dataFim: true, local: true, responsavel: true, versao: true, emitidoEm: true, atualizadoEm: true },
    });
    return lista.map((d) => ({ ...d, data: d.data.toISOString().slice(0, 10), dataFim: d.dataFim?.toISOString().slice(0, 10) ?? null }));
  }

  private paraTela(d: Awaited<ReturnType<DiarioCampoService['achar']>>) {
    return {
      id: d.id, data: d.data.toISOString().slice(0, 10), dataFim: d.dataFim?.toISOString().slice(0, 10) ?? null, local: d.local, responsavel: d.responsavel,
      soDoResponsavel: d.soDoResponsavel, incluir: partesValidas(d.incluir), complementos: limparComplementos(d.complementos),
      fotos: fotosDe(d.fotos).map((f, n) => (f.origem === 'DIARIO' ? { origem: 'DIARIO' as const, n, legenda: f.legenda ?? '' } : { origem: 'INSPECAO' as const, inspecaoId: f.inspecaoId, n: f.n, legenda: f.legenda ?? '' })),
      versao: d.versao, emitidoEm: d.emitidoEm, pendentesNaEmissao: d.pendentesNaEmissao, atualizadoEm: d.atualizadoEm,
    };
  }

  async ver(consultoriaId: string, empresaId: string, id: string) {
    return this.paraTela(await this.achar(consultoriaId, empresaId, id));
  }

  private normalizar(d: DadosDiario) {
    const { inicio, fim, umDia } = this.periodoOuErro(d.data, d.dataFim);
    const responsavel = String(d.responsavel ?? '').trim();
    if (responsavel.length < 2) throw new BadRequestException('Informe o profissional responsável.');
    return {
      data: inicio, dataFim: umDia ? null : new Date(fim.getTime() - 86_400_000), local: d.local?.trim().slice(0, 200) || null,
      responsavel: responsavel.slice(0, 160), soDoResponsavel: !!d.soDoResponsavel, incluir: partesValidas(d.incluir), complementos: limparComplementos(d.complementos),
    };
  }

  // Fotos das inspeções escolhidas: confere se a inspeção é desta empresa antes de guardar a escolha.
  private async fotosEscolhidas(empresaId: string, escolhidas: DadosDiario['fotos']) {
    if (!escolhidas?.length) return [];
    const ids = [...new Set(escolhidas.map((f) => f.inspecaoId))];
    const ok = await this.prisma.inspecao.findMany({ where: { id: { in: ids }, empresaId }, select: { id: true, fotos: true } });
    const tem = new Map(ok.map((i) => [i.id, fotosInspecao(i.fotos).length]));
    return escolhidas
      .filter((f) => Number.isInteger(f.n) && f.n >= 0 && f.n < (tem.get(f.inspecaoId) ?? 0))
      .slice(0, MAX_FOTOS_PDF)
      .map((f) => ({ origem: 'INSPECAO' as const, inspecaoId: f.inspecaoId, n: f.n, ...(f.legenda?.trim() ? { legenda: f.legenda.trim().slice(0, 200) } : {}) }));
  }

  async criar(consultoriaId: string, empresaId: string, dados: DadosDiario, autor?: string) {
    await this.empresa(consultoriaId, empresaId);
    const base = this.normalizar(dados);
    const fotos = await this.fotosEscolhidas(empresaId, dados.fotos);
    const d = await this.prisma.diarioCampo.create({ data: { empresaId, ...base, complementos: base.complementos, fotos, criadoPorNome: autor ?? null } });
    return this.paraTela(d);
  }

  // Salvar o rascunho: as fotos tiradas para o diário ficam; as das inspeções são trocadas pela nova escolha.
  async atualizar(consultoriaId: string, empresaId: string, id: string, dados: DadosDiario) {
    const atual = await this.achar(consultoriaId, empresaId, id);
    const base = this.normalizar(dados);
    const proprias = fotosDe(atual.fotos).filter((f) => f.origem === 'DIARIO');
    const legendas = new Map((dados.fotos ?? []).filter((f) => (f as { origem: string }).origem === 'DIARIO').map((f) => [f.n, f.legenda]));
    const propriasComLegenda = proprias.map((f, n) => ({ ...f, legenda: (legendas.get(n) ?? f.legenda ?? '').toString().trim().slice(0, 200) || undefined }));
    const deInspecao = await this.fotosEscolhidas(empresaId, (dados.fotos ?? []).filter((f) => f.origem === 'INSPECAO'));
    const d = await this.prisma.diarioCampo.update({ where: { id }, data: { ...base, complementos: base.complementos, fotos: [...propriasComLegenda, ...deInspecao] } });
    return this.paraTela(d);
  }

  async excluir(consultoriaId: string, empresaId: string, id: string) {
    const d = await this.achar(consultoriaId, empresaId, id);
    await Promise.all(fotosDe(d.fotos).map((f) => (f.origem === 'DIARIO' ? guarda.apagar(f.caminho).catch(() => undefined) : undefined)));
    await this.prisma.diarioCampo.delete({ where: { id: d.id } });
    return { ok: true };
  }

  async enviarFotos(consultoriaId: string, empresaId: string, id: string, arquivos: Express.Multer.File[] | undefined) {
    const d = await this.achar(consultoriaId, empresaId, id);
    if (!arquivos?.length) throw new BadRequestException('Escolha pelo menos uma foto.');
    const atuais = fotosDe(d.fotos);
    const proprias = atuais.filter((f) => f.origem === 'DIARIO').length;
    if (proprias + arquivos.length > MAX_FOTOS_DIARIO) throw new BadRequestException(`O diário aceita até ${MAX_FOTOS_DIARIO} fotos próprias. Já tem ${proprias}.`);
    const novas: FotoDiario[] = [];
    for (const [n, a] of arquivos.entries()) {
      const ext = TIPOS[a.mimetype];
      if (!ext) throw new BadRequestException('Envie as fotos em JPG, PNG ou WEBP.');
      const caminho = `${empresaId}/${id}/${Date.now()}-${n}${ext}`;
      await guarda.gravar(caminho, a.buffer, a.mimetype);
      novas.push({ origem: 'DIARIO', caminho, tipo: a.mimetype });
    }
    // As fotos próprias ficam antes das escolhidas nas inspeções.
    const juntas = [...atuais.filter((f) => f.origem === 'DIARIO'), ...novas, ...atuais.filter((f) => f.origem === 'INSPECAO')];
    return this.paraTela(await this.prisma.diarioCampo.update({ where: { id }, data: { fotos: juntas } }));
  }

  // n = posição na lista de fotos do diário (a mesma que a tela recebe).
  async foto(consultoriaId: string, empresaId: string, id: string, n: number) {
    const d = await this.achar(consultoriaId, empresaId, id);
    const f = fotosDe(d.fotos)[n];
    if (!f || f.origem !== 'DIARIO') throw new NotFoundException('Foto não encontrada');
    return { dados: await guarda.ler(f.caminho), tipo: f.tipo };
  }

  async removerFoto(consultoriaId: string, empresaId: string, id: string, n: number) {
    const d = await this.achar(consultoriaId, empresaId, id);
    const fotos = fotosDe(d.fotos);
    const f = fotos[n];
    if (!f) throw new NotFoundException('Foto não encontrada');
    if (f.origem === 'DIARIO') await guarda.apagar(f.caminho).catch(() => undefined);
    return this.paraTela(await this.prisma.diarioCampo.update({ where: { id }, data: { fotos: fotos.filter((_, j) => j !== n) } }));
  }

  private async fotosParaPdf(empresaId: string, fotos: FotoDiario[]) {
    const saida: { uri: string; legenda: string }[] = [];
    const idsInsp = [...new Set(fotos.flatMap((f) => (f.origem === 'INSPECAO' ? [f.inspecaoId] : [])))];
    const insp = new Map((await this.prisma.inspecao.findMany({ where: { id: { in: idsInsp }, empresaId }, select: { id: true, titulo: true, fotos: true } })).map((i) => [i.id, i]));
    for (const f of fotos.slice(0, MAX_FOTOS_PDF)) {
      try {
        if (f.origem === 'DIARIO') {
          saida.push({ uri: `data:${f.tipo};base64,${(await guarda.ler(f.caminho)).toString('base64')}`, legenda: f.legenda ?? '' });
        } else {
          const i = insp.get(f.inspecaoId);
          const original = i && fotosInspecao(i.fotos)[f.n];
          if (!original) continue;
          saida.push({ uri: `data:${original.tipo};base64,${(await guardaInspecoes.ler(original.caminho)).toString('base64')}`, legenda: f.legenda || original.legenda || `Inspeção: ${i.titulo}` });
        }
      } catch { /* foto que não está mais no armazenamento: segue sem ela */ }
    }
    return saida;
  }

  // Emite o PDF. Cada emissão soma uma versão; os PDFs anteriores ficam no Arquivo da empresa.
  async gerarPdf(consultoriaId: string, empresaId: string, id: string, pendentesAparelho = 0) {
    const d = await this.achar(consultoriaId, empresaId, id);
    const coleta = await this.coletar(consultoriaId, empresaId, { data: d.data, dataFim: d.dataFim, local: d.local, responsavel: d.responsavel, soDoResponsavel: d.soDoResponsavel });
    const { empresa, logoEmpresa, consultoria, geradoEm } = await this.contexto.carregar(consultoriaId, empresaId, 'DIARIO_CAMPO');
    const incluir = new Set<Parte>(partesValidas(d.incluir));
    const comp: Complementos = limparComplementos(d.complementos);
    const fotos = await this.fotosParaPdf(empresaId, fotosDe(d.fotos));
    const pendentes = Math.max(0, Math.min(999, Math.floor(pendentesAparelho || 0)));
    const versao = d.versao + 1;
    const r = coleta.registros;
    const periodoTexto = coleta.umDia ? data(d.data) : `${data(d.data)} a ${data(d.dataFim)}`;

    const tab = (cab: string[], linhas: string[], vazio: string) => (linhas.length ? `<table><thead><tr>${cab.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${linhas.join('')}</tbody></table>` : `<p class="meta">${vazio}</p>`);
    const texto = (k: keyof Complementos) => (comp[k] ? `<p class="livre">${escape(comp[k]!).replace(/\n/g, '<br/>')}</p>` : '');
    let n = 0;
    const secao = (titulo: string, html: string) => (html ? `<h2>${++n}. ${escape(titulo)}</h2>${html}` : '');

    const nums = indicadores(coleta.contagem).filter(([rot]) => {
      const mapa: Record<string, Parte> = { DDS: 'DDS', APR: 'APR', 'Permissões de trabalho': 'PT', Inspeções: 'INSPECAO', 'Desvios encontrados': 'DESVIOS', 'EPIs entregues': 'EPI', Treinamentos: 'TREINAMENTO', 'Ações abertas': 'ACOES', 'Ações concluídas': 'ACOES', Pendências: 'PENDENCIAS' };
      return incluir.has(mapa[rot]);
    });
    const caixas = nums.map(([rot, v, extra]) => `<div class="num"><strong>${v}</strong><span>${escape(rot)}${extra && v ? `<br>${escape(extra)}` : ''}</span></div>`).join('');

    const partes: string[] = [];
    partes.push(secao('Resumo', `${caixas ? `<div class="nums">${caixas}</div>` : ''}${comp.efetivo ? `<p><strong>Efetivo presente:</strong> ${escape(comp.efetivo)}</p>` : ''}${comp.condicoes ? `<p><strong>Condições do local:</strong> ${escape(comp.condicoes)}</p>` : ''}`));
    partes.push(secao('Atividades acompanhadas', texto('atividades')));
    if (incluir.has('DDS')) partes.push(secao(NOME_PARTE.DDS, tab(['Data', 'Tema', 'Local', 'Quem conduziu', 'Detalhe'], r.dds.map((x) => `<tr><td>${data(x.quando)}</td><td>${escape(x.titulo)}</td><td>${escape(x.local ?? '—')}</td><td>${escape(x.quem)}</td><td>${escape(x.detalhe)}</td></tr>`), 'Nenhum DDS registrado no período.')));
    if (incluir.has('APR')) partes.push(secao(NOME_PARTE.APR, tab(['Data', 'APR', 'Local', 'Responsável'], r.aprs.map((x) => `<tr><td>${data(x.quando)}</td><td>${escape(x.titulo)}</td><td>${escape(x.local)}</td><td>${escape(x.quem)}</td></tr>`), 'Nenhuma APR emitida no período.')));
    if (incluir.has('PT')) partes.push(secao(NOME_PARTE.PT, tab(['Permissão', 'Local', 'Emitente', 'Validade'], r.pts.map((x) => `<tr><td>${escape(x.titulo)}</td><td>${escape(x.local)}</td><td>${escape(x.quem)}</td><td>${escape(x.detalhe)}</td></tr>`), 'Nenhuma permissão de trabalho no período.')));
    if (incluir.has('INSPECAO')) partes.push(secao(NOME_PARTE.INSPECAO, tab(['Data', 'Inspeção', 'Local', 'Inspetor(a)', 'Resultado'], r.inspecoes.map((x) => `<tr><td>${data(x.quando)}</td><td>${escape(x.titulo)}</td><td>${escape(x.local)}</td><td>${escape(x.quem)}</td><td>${escape(x.detalhe)}</td></tr>`), 'Nenhuma inspeção no período.')));
    if (incluir.has('DESVIOS')) partes.push(secao(NOME_PARTE.DESVIOS, tab(['Onde', 'O que estava fora do padrão', 'Observação'], r.desvios.map((x) => `<tr><td>${escape(x.local)}<br/><span class="meta">${escape(x.inspecao)}</span></td><td>${escape(x.item)}</td><td>${escape(x.observacao ?? '—')}</td></tr>`), 'Nenhum desvio registrado nas inspeções do período.')));
    if (incluir.has('EPI')) partes.push(secao(NOME_PARTE.EPI, tab(['EPI', 'CA', 'Quantidade', 'Pessoas'], r.epis.map((x) => `<tr><td>${escape(x.epi)}</td><td>${escape(x.ca)}</td><td class="c">${x.quantidade}</td><td>${x.pessoas}: ${escape(x.nomes.slice(0, 12).join(', '))}${x.nomes.length > 12 ? '…' : ''}</td></tr>`), 'Nenhuma entrega de EPI registrada no período.')));
    if (incluir.has('TREINAMENTO')) partes.push(secao(NOME_PARTE.TREINAMENTO, tab(['Concluído em', 'Treinamento', 'Local', 'Instrutor(a)', 'Detalhe'], r.treinamentos.map((x) => `<tr><td>${data(x.quando)}</td><td>${escape(x.titulo)}</td><td>${escape(x.local)}</td><td>${escape(x.quem)}</td><td>${escape(x.detalhe)}</td></tr>`), 'Nenhum treinamento concluído no período.')));
    if (incluir.has('ACOES')) partes.push(secao('Plano de ação', `
      <h3>Abertas no período</h3>${tab(['Ação', 'Local', 'Responsável', 'Prazo'], r.acoesAbertas.map((x) => `<tr><td>${escape(x.descricao)}${x.origem ? `<br/><span class="meta">${escape(x.origem)}</span>` : ''}</td><td>${escape(x.local ?? '—')}</td><td>${escape(x.responsavel ?? '—')}</td><td>${data(x.prazo)}</td></tr>`), 'Nenhuma ação aberta no período.')}
      <h3>Concluídas no período</h3>${tab(['Ação', 'Local', 'Concluída em', 'Por'], r.acoesFeitas.map((x) => `<tr><td>${escape(x.descricao)}</td><td>${escape(x.local ?? '—')}</td><td>${data(x.feitaEm)}</td><td>${escape(x.feitaPor ?? '—')}</td></tr>`), 'Nenhuma ação concluída no período.')}`));
    if (incluir.has('PENDENCIAS')) partes.push(secao(NOME_PARTE.PENDENCIAS, tab(['Ação', 'Responsável', 'Prazo'], r.pendencias.map((x) => `<tr><td>${escape(x.descricao)}</td><td>${escape(x.responsavel ?? '—')}</td><td class="${x.atrasada ? 'atraso' : ''}">${data(x.prazo)}${x.atrasada ? ' (atrasada)' : ''}</td></tr>`), 'Nenhuma ação com prazo vencendo até o fim do período.')));
    partes.push(secao('Evidências fotográficas', fotos.length ? `<div class="fotos">${fotos.map((f, i) => `<figure><img src="${f.uri}" alt="Foto ${i + 1}"/><figcaption>Foto ${i + 1}${f.legenda ? `: ${escape(f.legenda)}` : ''}</figcaption></figure>`).join('')}</div>` : ''));
    for (const [k, rot] of COMPLEMENTOS) if (!['efetivo', 'condicoes', 'atividades'].includes(k)) partes.push(secao(rot, texto(k)));

    const corpo = `
      <section>
        <p>Registro das atividades de segurança e saúde no trabalho acompanhadas na <strong>${escape(empresa.razaoSocial)}</strong>${d.local ? `, em <strong>${escape(d.local)}</strong>` : ''}, ${coleta.umDia ? `no dia <strong>${periodoTexto}</strong>` : `no período de <strong>${periodoTexto}</strong>`}. Os números e tabelas vêm dos registros feitos no sistema${d.soDoResponsavel ? ` por ${escape(d.responsavel)}` : ''}; os textos foram completados pelo responsável.</p>
        ${pendentes ? `<p class="alerta">Atenção: na hora da emissão, ${pendentes} registro(s) feito(s) sem internet ainda não tinham sido enviados do aparelho. Eles não estão neste relatório. Emita uma nova versão depois de enviar.</p>` : ''}
        ${partes.filter(Boolean).join('\n')}
        <div class="assinaturas">
          <div class="assinatura">${escape(d.responsavel)}<span>Responsável pelo registro</span><div class="data">Data: ____/____/______</div></div>
          <div class="assinatura">&nbsp;<span>Responsável pela empresa ou área</span><div class="data">Data: ____/____/______</div></div>
        </div>
      </section>`;
    const css = `
      .nums { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin: 8px 0 12px; }
      .num { border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px; text-align: center; break-inside: avoid; }
      .num strong { display: block; font-size: 16px; color: #0E4A5B; }
      .num span { font-size: 10px; color: #475569; }
      td.c { text-align: center; } .atraso { color: #b42318; font-weight: 600; }
      .livre { white-space: normal; }
      .alerta { border: 1px solid #f5c26b; background: #fff8eb; border-radius: 8px; padding: 8px 10px; color: #7a4b00; }
      .fotos { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; } figure { margin: 0; break-inside: avoid; }
      figure img { width: 100%; height: 200px; object-fit: cover; border-radius: 6px; border: 1px solid #e2e8f0; }
      figcaption { font-size: 10px; color: #475569; margin-top: 3px; }`;

    const pdf = await this.pdf.render(documentoHtml({
      titulo: 'Diário de Campo SST', sigla: 'DCS', logoEmpresa, consultoria,
      infos: [['Empresa', empresa.razaoSocial], ['CNPJ', empresa.cnpj], ['Local', d.local || 'Empresa toda'], [coleta.umDia ? 'Data' : 'Período', periodoTexto], ['Responsável', d.responsavel], ['Versão', `${versao}, emitida em ${data(geradoEm)}`]],
      aviso: 'Feito com o Safety Nexo.',
    }, corpo, css));
    // Na pré-visualização nada muda: a versão só conta quando o PDF sai de verdade.
    if (!emPrevia()) await this.prisma.diarioCampo.update({ where: { id: d.id }, data: { versao: { increment: 1 }, emitidoEm: new Date(), pendentesNaEmissao: pendentes } });
    return { pdf, nome: `Diario-de-campo-${d.data.toISOString().slice(0, 10)}.pdf` };
  }
}
