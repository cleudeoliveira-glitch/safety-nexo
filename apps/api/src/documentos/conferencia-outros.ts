import { Controller, Get, Injectable, NotFoundException, Param } from '@nestjs/common';
import { PermiteEmpresa } from '../auth/permite-empresa.decorator';
import { ConsultoriaId } from '../common/consultoria.decorator';
import { nomeGhe } from '../empresas/ghe-ambiente';
import { PrismaService } from '../prisma/prisma.service';
import { AvisoAntes } from './antes-de-gerar';

// Conferência antes de gerar para ASO, ordem de serviço, APR, PT e certificados.
// Mesmo formato da conferência do PGR: aparece no alto da prévia, não trava nada, e cada aviso tem o "Corrigir agora".

type Aviso = AvisoAntes;
const aviso = (tipo: Aviso['tipo'], texto: string, corrigir: string, link?: string): Aviso => ({ tipo, texto, corrigir, link });
const lista = (l: string[], max = 3) => `${l.slice(0, max).join(', ')}${l.length > max ? ` e mais ${l.length - max}` : ''}`;
const temTexto = (v?: string | null) => !!v?.trim();

// ASO: conteúdo mínimo da NR-07, item 7.5.19.1.
export function conferirAso(
  aso: { riscos: string[]; exames: string[]; medicoExaminadorNome: string; medicoExaminadorCrm: string },
  colaborador: { cpf: string | null; cargo: string },
  empresa: { medicoPcmsoNome: string | null },
  link: string,
): Aviso[] {
  const r: Aviso[] = [];
  if (!temTexto(colaborador.cpf)) r.push(aviso('FALTA', 'O trabalhador está sem CPF. A NR-07 (item 7.5.19.1, b) pede nome, CPF e função no ASO.', 'Ficha do colaborador: informe o CPF.', link));
  if (!temTexto(colaborador.cargo)) r.push(aviso('FALTA', 'O trabalhador está sem função.', 'Ficha do colaborador: informe a função.', link));
  if (!aso.riscos.length) r.push(aviso('ATENCAO', 'O ASO não lista perigos nem fatores de risco. A NR-07 (7.5.19.1, c) pede os riscos que precisam de controle médico, ou que diga que não há.', 'Edite o ASO e informe os riscos (ou "Ausência de riscos ocupacionais específicos").', link));
  if (!aso.exames.length) r.push(aviso('FALTA', 'O ASO não lista os exames feitos. A NR-07 (7.5.19.1, d) pede os exames clínicos e complementares com as datas.', 'Edite o ASO e informe os exames.', link));
  if (!temTexto(aso.medicoExaminadorNome) || !temTexto(aso.medicoExaminadorCrm)) r.push(aviso('FALTA', 'Falta o nome ou o CRM do médico examinador (NR-07, 7.5.19.1, g).', 'Edite o ASO.', link));
  if (!temTexto(empresa.medicoPcmsoNome)) r.push(aviso('INFO', 'A empresa não tem médico responsável pelo PCMSO cadastrado. Se houver, o nome e o CRM dele vão no ASO (7.5.19.1, f).', 'Cadastro da empresa, médico do PCMSO.', link.replace(/\/colaboradores\/.*/, '#medico')));
  return r;
}

type RiscoOs = { agente: string; medidasControle: string | null; medidasEpc: string | null; medidasEpi: string | null };
// Ordem de serviço: a NR-01 (item 1.4.1, c) pede informar os riscos e as medidas de prevenção de cada trabalhador.
export function conferirOs(colaborador: { ghe: { nome: string; codigo?: string | null; riscos: RiscoOs[] } | null }, base: string, linkColaborador: string): Aviso[] {
  const r: Aviso[] = [];
  if (!colaborador.ghe) {
    r.push(aviso('FALTA', 'O trabalhador não está em nenhum GHE. A ordem de serviço sai sem riscos e sem medidas.', 'Ficha do colaborador: escolha o GHE dele.', linkColaborador));
    return r;
  }
  const g = colaborador.ghe;
  if (!g.riscos.length) r.push(aviso('FALTA', `O GHE ${nomeGhe(g)} não tem riscos cadastrados. A NR-01 (1.4.1, c) pede informar os riscos na ordem de serviço.`, 'Cadastro da empresa, aba Grupos (GHE) e riscos.', `${base}#ghes`));
  const semMedida = g.riscos.filter((x) => ![x.medidasControle, x.medidasEpc, x.medidasEpi].some(temTexto)).map((x) => x.agente);
  if (semMedida.length) r.push(aviso('ATENCAO', `${semMedida.length} risco(s) sem medida de prevenção: ${lista(semMedida)}.`, 'Cadastro da empresa, aba Grupos (GHE) e riscos: em cada risco, informe as medidas.', `${base}#ghes`));
  return r;
}

// APR: cada etapa precisa dos riscos e das medidas; a equipe assina.
export function conferirApr(apr: { etapas: unknown; equipe: string[]; gheId: string | null; responsavel: string }, link: string): Aviso[] {
  const r: Aviso[] = [];
  const etapas = (Array.isArray(apr.etapas) ? apr.etapas : []) as { etapa?: string; riscos?: string; medidas?: string }[];
  if (!etapas.length) r.push(aviso('FALTA', 'A APR não tem etapas.', 'Abra a APR e descreva as etapas do serviço.', link));
  const semRisco = etapas.filter((e) => !temTexto(e.riscos)).map((e) => e.etapa ?? '?');
  if (semRisco.length) r.push(aviso('FALTA', `${semRisco.length} etapa(s) sem riscos: ${lista(semRisco)}.`, 'Abra a APR e informe os riscos de cada etapa.', link));
  const semMedida = etapas.filter((e) => !temTexto(e.medidas)).map((e) => e.etapa ?? '?');
  if (semMedida.length) r.push(aviso('FALTA', `${semMedida.length} etapa(s) sem medidas de controle: ${lista(semMedida)}.`, 'Abra a APR e informe as medidas.', link));
  if (!apr.equipe.length) r.push(aviso('ATENCAO', 'Ninguém da equipe está na APR. Quem executa precisa conhecer a análise e assinar.', 'Abra a APR e escolha a equipe.', link));
  if (!temTexto(apr.responsavel)) r.push(aviso('FALTA', 'Falta o responsável pela APR.', 'Abra a APR.', link));
  if (!apr.gheId) r.push(aviso('INFO', 'A APR não está ligada a um GHE: os riscos do PGR do setor não entram nela.', 'Se o serviço é de um setor cadastrado, escolha o GHE.', link));
  return r;
}

// Permissão de trabalho: executantes, verificações e, em espaço confinado, supervisor e vigia (NR-33).
export function conferirPt(pt: { tipo: string; executantes: string[]; checklist: unknown; supervisorEntrada: string | null; vigia: string | null; aprId: string | null; emitente: string }, link: string): Aviso[] {
  const r: Aviso[] = [];
  if (!pt.executantes.length) r.push(aviso('FALTA', 'A PT não tem executantes.', 'Abra a permissão e escolha quem vai executar.', link));
  if (!temTexto(pt.emitente)) r.push(aviso('FALTA', 'Falta o emitente da PT.', 'Abra a permissão.', link));
  const itens = (Array.isArray(pt.checklist) ? pt.checklist : []) as { item?: string; ok?: boolean | null }[];
  const naoOk = itens.filter((i) => i.ok !== true).map((i) => i.item ?? '?');
  if (naoOk.length) r.push(aviso('ATENCAO', `${naoOk.length} verificação(ões) não marcada(s) como atendida(s): ${lista(naoOk, 2)}. A PT sai mostrando isso.`, 'Confira no local antes de liberar.', link));
  if (pt.tipo === 'ESPACO_CONFINADO') {
    if (!temTexto(pt.supervisorEntrada)) r.push(aviso('FALTA', 'Espaço confinado sem supervisor de entrada (NR-33).', 'Abra a permissão e informe o supervisor de entrada.', link));
    if (!temTexto(pt.vigia)) r.push(aviso('FALTA', 'Espaço confinado sem vigia (NR-33).', 'Abra a permissão e informe o vigia.', link));
  }
  if (!pt.aprId) r.push(aviso('INFO', 'A PT não está ligada a uma APR.', 'Se houver APR do serviço, ligue as duas.', link));
  return r;
}

// Certificado: conteúdo mínimo da NR-01, item 1.7.1.1.
export function conferirTurma(t: { norma?: string | null; conteudo: string[]; cargaHoraria: number; local: string; instrutor: string; qualificacao: string; responsavelTecnico: string; participantes: number }, link: string): Aviso[] {
  const r: Aviso[] = [];
  const base = 'O certificado precisa ter';
  if (!t.participantes) r.push(aviso('FALTA', 'A turma não tem participantes: não há certificado para emitir.', 'Abra a turma e inclua os participantes.', link));
  if (!t.conteudo.filter(temTexto).length) r.push(aviso('FALTA', `${base} o conteúdo programático (NR-01, 1.7.1.1).`, 'Abra a turma e informe o conteúdo.', link));
  if (!(t.cargaHoraria > 0)) r.push(aviso('FALTA', `${base} a carga horária (NR-01, 1.7.1.1).`, 'Abra a turma.', link));
  if (!temTexto(t.local)) r.push(aviso('FALTA', `${base} o local do treinamento (NR-01, 1.7.1.1).`, 'Abra a turma.', link));
  if (!temTexto(t.instrutor) || !temTexto(t.qualificacao)) r.push(aviso('FALTA', `${base} o nome e a qualificação do instrutor (NR-01, 1.7.1.1).`, 'Abra a turma.', link));
  if (!temTexto(t.responsavelTecnico)) r.push(aviso('FALTA', `${base} a assinatura do responsável técnico pelo treinamento (NR-01, 1.7.1.1).`, 'Abra a turma.', link));
  const norma = (t.norma ?? '').replace(/[\s-]/g, '').toUpperCase();
  const temPratica = t.conteudo.some((c) => /pr[aá]tic/i.test(c));
  if (norma === 'NR35') r.push(aviso('ATENCAO', 'O treinamento de trabalho em altura (inicial, periódico e eventual) tem que ser presencial (NR-35, item 35.4.5, Portaria MTE 1.259/2026).', 'Confira se a turma foi presencial. Turmas a distância feitas pela regra antiga têm prazo de adequação até julho de 2027.', link));
  else if (norma === 'NR38' && !temPratica) r.push(aviso('ATENCAO', 'O treinamento inicial da NR-38 tem parte prática (itens 38.9.3 e 38.9.10), e ela não aparece no conteúdo da turma.', 'Inclua a parte prática no conteúdo programático.', link));
  return r;
}

const ordem = { FALTA: 0, ATENCAO: 1, INFO: 2 };
const ordenar = (l: Aviso[]) => l.sort((a, b) => ordem[a.tipo] - ordem[b.tipo]);

@Injectable()
export class ConferenciaOutrosService {
  constructor(private readonly prisma: PrismaService) {}

  private async empresa(consultoriaId: string, empresaId: string) {
    const e = await this.prisma.empresa.findFirst({ where: { id: empresaId, consultoriaId }, select: { id: true, medicoPcmsoNome: true } });
    if (!e) throw new NotFoundException('Empresa não encontrada');
    return e;
  }

  async aso(c: string, e: string, colaboradorId: string, asoId: string) {
    const empresa = await this.empresa(c, e);
    const aso = await this.prisma.aso.findFirst({ where: { id: asoId, colaboradorId, colaborador: { empresaId: e } }, include: { colaborador: { select: { cpf: true, cargo: true } } } });
    if (!aso) throw new NotFoundException('ASO não encontrado');
    return ordenar(conferirAso(aso, aso.colaborador, empresa, `/empresas/${e}/colaboradores/${colaboradorId}`));
  }

  async os(c: string, e: string, colaboradorId: string) {
    await this.empresa(c, e);
    const col = await this.prisma.colaborador.findFirst({ where: { id: colaboradorId, empresaId: e }, select: { ghe: { select: { nome: true, codigo: true, riscos: { select: { agente: true, medidasControle: true, medidasEpc: true, medidasEpi: true } } } } } });
    if (!col) throw new NotFoundException('Colaborador não encontrado');
    return ordenar(conferirOs(col, `/empresas/${e}`, `/empresas/${e}/colaboradores/${colaboradorId}`));
  }

  async apr(c: string, e: string, id: string) {
    await this.empresa(c, e);
    const apr = await this.prisma.apr.findFirst({ where: { id, empresaId: e } });
    if (!apr) throw new NotFoundException('APR não encontrada');
    return ordenar(conferirApr(apr, `/empresas/${e}/operacao`));
  }

  async pt(c: string, e: string, id: string) {
    await this.empresa(c, e);
    const pt = await this.prisma.permissaoTrabalho.findFirst({ where: { id, empresaId: e } });
    if (!pt) throw new NotFoundException('Permissão não encontrada');
    return ordenar(conferirPt(pt, `/empresas/${e}/operacao`));
  }

  async turma(c: string, e: string, id: string) {
    await this.empresa(c, e);
    const t = await this.prisma.turma.findFirst({ where: { id, empresaId: e }, include: { _count: { select: { participantes: true } } } });
    if (!t) throw new NotFoundException('Turma não encontrada');
    return ordenar(conferirTurma({ ...t, participantes: t._count.participantes }, `/empresas/${e}/treinamentos`));
  }
}

// Mesmo endereço do PDF com "/antes-de-gerar" no fim: a prévia busca sozinha.
@PermiteEmpresa()
@Controller('empresas/:empresaId')
export class ConferenciaOutrosController {
  constructor(private readonly conf: ConferenciaOutrosService) {}

  @Get('colaboradores/:colaboradorId/asos/:asoId/pdf/antes-de-gerar')
  aso(@ConsultoriaId() c: string, @Param('empresaId') e: string, @Param('colaboradorId') col: string, @Param('asoId') aso: string) { return this.conf.aso(c, e, col, aso); }

  @Get('colaboradores/:colaboradorId/os/antes-de-gerar')
  os(@ConsultoriaId() c: string, @Param('empresaId') e: string, @Param('colaboradorId') col: string) { return this.conf.os(c, e, col); }

  @Get('aprs/:id/pdf/antes-de-gerar')
  apr(@ConsultoriaId() c: string, @Param('empresaId') e: string, @Param('id') id: string) { return this.conf.apr(c, e, id); }

  @Get('permissoes/:id/pdf/antes-de-gerar')
  pt(@ConsultoriaId() c: string, @Param('empresaId') e: string, @Param('id') id: string) { return this.conf.pt(c, e, id); }

  @Get('turmas/:turmaId/certificados/antes-de-gerar')
  turma(@ConsultoriaId() c: string, @Param('empresaId') e: string, @Param('turmaId') id: string) { return this.conf.turma(c, e, id); }
}
