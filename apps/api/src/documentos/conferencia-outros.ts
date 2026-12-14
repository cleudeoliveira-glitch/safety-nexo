import { Controller, Get, Injectable, NotFoundException, Param } from '@nestjs/common';
import { PermiteEmpresa } from '../auth/permite-empresa.decorator';
import { ConsultoriaId } from '../common/consultoria.decorator';
import { nomeGhe } from '../empresas/ghe-ambiente';
import { PrismaService } from '../prisma/prisma.service';
import { AvisoAntes } from './antes-de-gerar';
import { situacaoCipa } from '../cipa/cipa.service';
import { validadeDaTurma } from '../treinamentos/treinamentos.service';
import { dimensionarBrigada } from '../emergencia/it17';

// Conferência antes de gerar para ASO, ordem de serviço, APR, PT, certificados, CAT, ficha de EPI, CIPA e plano de emergência.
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

const DIA_MS = 86_400_000;
const dataBr = (d: Date) => d.toLocaleDateString('pt-BR', { timeZone: 'UTC' });

// Próximo dia útil (seg a sex) depois do acidente: prazo da CAT na Lei 8.213/91, art. 22.
// Feriado não entra na conta, então o aviso é um lembrete, não um cálculo oficial.
export function prazoCat(acidente: Date): Date {
  const d = new Date(Date.UTC(acidente.getUTCFullYear(), acidente.getUTCMonth(), acidente.getUTCDate()) + DIA_MS);
  while (d.getUTCDay() === 0 || d.getUTCDay() === 6) d.setTime(d.getTime() + DIA_MS);
  d.setUTCHours(23, 59, 59, 999);
  return d;
}

// CAT: Lei 8.213/91, art. 22, e o evento S-2210 do eSocial (atestado, parte atingida, agente causador).
export function conferirCat(
  cat: { tipoAcidente: string; dataHora: Date; horasTrabalhadas: string | null; local: string; parteAtingida: string; agenteCausador: string; naturezaLesao: string; descricao: string;
    houveObito: boolean; testemunhas: string | null; atendimentoData: Date | null; medicoNome: string | null; medicoCrm: string | null; cid: string | null; enviadaEm: Date | null },
  colaborador: { cpf: string | null },
  link: string,
  hoje = new Date(),
): Aviso[] {
  const r: Aviso[] = [];
  if (!temTexto(colaborador.cpf)) r.push(aviso('FALTA', 'O trabalhador acidentado está sem CPF. A CAT e o S-2210 do eSocial identificam a pessoa pelo CPF.', 'Ficha do colaborador: informe o CPF.', link));
  const vazios = [!temTexto(cat.local) && 'local', !temTexto(cat.parteAtingida) && 'parte do corpo atingida', !temTexto(cat.agenteCausador) && 'agente causador', !temTexto(cat.naturezaLesao) && 'natureza da lesão', !temTexto(cat.descricao) && 'descrição do acidente'].filter(Boolean) as string[];
  if (vazios.length) r.push(aviso('FALTA', `Falta preencher: ${vazios.join(', ')}.`, 'Abra a CAT e complete.', link));
  if (cat.tipoAcidente === 'TIPICO' && !temTexto(cat.horasTrabalhadas)) r.push(aviso('ATENCAO', 'Acidente típico sem as horas trabalhadas antes do acidente (campo do S-2210).', 'Abra a CAT e informe as horas trabalhadas.', link));
  if (!cat.atendimentoData || !temTexto(cat.medicoNome) || !temTexto(cat.medicoCrm) || !temTexto(cat.cid)) {
    r.push(aviso('ATENCAO', 'Faltam dados do atendimento médico (data, médico, CRM ou CID). O S-2210 pede as informações do atestado.', 'Abra a CAT e complete o atendimento médico.', link));
  }
  if (cat.atendimentoData && cat.atendimentoData.getTime() + DIA_MS < cat.dataHora.getTime()) r.push(aviso('ATENCAO', 'A data do atendimento está antes da data do acidente.', 'Confira as datas na CAT.', link));
  if (!cat.enviadaEm) {
    if (cat.houveObito) r.push(aviso('ATENCAO', 'Acidente com óbito: a comunicação à Previdência é imediata (Lei 8.213/91, art. 22).', 'Comunique hoje e transmita o S-2210.', link));
    else {
      const prazo = prazoCat(cat.dataHora);
      if (hoje > prazo) r.push(aviso('ATENCAO', `O prazo da CAT era ${dataBr(prazo)}, o primeiro dia útil depois do acidente (Lei 8.213/91, art. 22). Comunique o quanto antes.`, 'Gere a CAT e transmita o S-2210.', link));
      else r.push(aviso('INFO', `A CAT precisa ser comunicada até ${dataBr(prazo)} (primeiro dia útil depois do acidente, Lei 8.213/91, art. 22). Feriado não entra na conta.`, 'Gere e transmita dentro do prazo.', link));
    }
  }
  if (!temTexto(cat.testemunhas)) r.push(aviso('INFO', 'Nenhuma testemunha informada. Se alguém viu o acidente, vale registrar.', 'Abra a CAT e informe as testemunhas.', link));
  return r;
}

type EntregaFicha = { epi: string; ca: string; validadeCa: Date | null; dataEntrega: Date; devolvidoEm: Date | null };
// Ficha de EPI: NR-06, 6.5.1 (a: só EPI com aprovação; b: orientar e treinar; d: registrar o fornecimento) e 6.4.1 (CA).
export function conferirFichaEpi(entregas: EntregaFicha[], colaborador: { cpf: string | null; cargo: string; treinadoNr06: boolean }, link: string): Aviso[] {
  const r: Aviso[] = [];
  if (!entregas.length) {
    r.push(aviso('FALTA', 'Nenhuma entrega de EPI registrada para este trabalhador. A NR-06 (6.5.1, d) pede registrar cada fornecimento.', 'Registre a entrega no Modo Campo ou na ficha do colaborador.', link));
    return r;
  }
  if (!temTexto(colaborador.cpf)) r.push(aviso('ATENCAO', 'O trabalhador está sem CPF na ficha.', 'Ficha do colaborador: informe o CPF.', link));
  const semCa = entregas.filter((e) => !temTexto(e.ca) || /^(n\/?a|sem ca|-+|0+)$/i.test(e.ca.trim())).map((e) => e.epi);
  if (semCa.length) r.push(aviso('FALTA', `${semCa.length} entrega(s) sem número de CA: ${lista(semCa)}. Só pode ser usado EPI com Certificado de Aprovação (NR-06, 6.4.1 e 6.5.1, a).`, 'Corrija o CA na entrega.', link));
  const vencidoNaEntrega = entregas.filter((e) => e.validadeCa && e.validadeCa < e.dataEntrega).map((e) => `${e.epi} (CA ${e.ca})`);
  if (vencidoNaEntrega.length) r.push(aviso('ATENCAO', `CA vencido no dia da entrega: ${lista(vencidoNaEntrega)}.`, 'Confira o CA no site do MTE e troque o EPI se for preciso.', link));
  const semValidade = entregas.filter((e) => !e.devolvidoEm && !e.validadeCa).length;
  if (semValidade) r.push(aviso('INFO', `${semValidade} EPI em uso sem a validade do CA informada.`, 'Informe a validade do CA para o sistema avisar antes de vencer.', link));
  if (!colaborador.treinadoNr06) r.push(aviso('INFO', 'Não achei treinamento de NR-06 deste trabalhador. A NR-06 (6.5.1, b) pede orientar e treinar sobre uso, guarda e conservação.', 'Inclua o trabalhador numa turma de NR-06, ou registre a orientação em DDS.', link.replace(/\/colaboradores\/.*/, '/treinamentos')));
  return r;
}

// CIPA (NR-05): grau de risco e empregados para o Quadro I, representante abaixo do quadro (5.4.13), mandato de 1 ano.
export function conferirCipa(
  e: { grauRisco: number | null; numFuncionarios: number; atendidaSesmt: boolean; mei: boolean; cipaInicioMandato: Date | null; cipaRepresentante: string | null; conclusao: string },
  base: string,
  hoje = new Date(),
): Aviso[] {
  const r: Aviso[] = [];
  if (e.conclusao === 'SEM_GRAU') r.push(aviso('FALTA', 'A empresa está sem grau de risco. O dimensionamento da CIPA usa o Quadro I da NR-05, que depende dele.', 'Cadastro da empresa: informe o CNAE (o grau sai sozinho).', `${base}#dados`));
  if (e.conclusao === 'SEM_EMPREGADOS') r.push(aviso('FALTA', 'A empresa está com zero funcionários. Sem esse número não dá para usar o Quadro I.', 'Cadastro da empresa: informe o número de funcionários.', `${base}#dados`));
  if (e.conclusao === 'REPRESENTANTE' && !temTexto(e.cipaRepresentante)) r.push(aviso('ATENCAO', 'Abaixo do Quadro I, a empresa nomeia um representante da organização (NR-05, 5.4.13). O nome ainda não foi informado.', 'Tela da CIPA: informe o representante nomeado.', `${base}/cipa`));
  if ((e.conclusao === 'CIPA' || e.conclusao === 'REPRESENTANTE') && !e.cipaInicioMandato) r.push(aviso('INFO', 'Sem a data de início do mandato, o documento sai sem o calendário de reuniões e da próxima eleição.', 'Tela da CIPA: informe o início do mandato.', `${base}/cipa`));
  if (e.cipaInicioMandato && e.cipaInicioMandato.getTime() + 365 * DIA_MS < hoje.getTime()) r.push(aviso('ATENCAO', `O mandato começou em ${dataBr(e.cipaInicioMandato)} e já passou de 1 ano. Confira se houve nova eleição ou nomeação.`, 'Tela da CIPA: atualize o início do mandato atual.', `${base}/cipa`));
  return r;
}

// Plano de emergência: dados do plano e a brigada pela IT 17 (ou pela norma do estado escolhido).
export function conferirEmergencia(
  d: { config: { uf?: string | null; pontoEncontro?: string | null; contatos?: string | null; coordenador?: string | null; rotasFuga?: string | null } | null; necessarios: number | null; brigadistasValidos: number; controlesVencidos: string[] },
  link: string,
): Aviso[] {
  const r: Aviso[] = [];
  if (!d.config) return [aviso('FALTA', 'Falta preencher a ocupação, o risco e a população. Sem isso o plano não sai.', 'Tela de emergência: preencha os dados do prédio.', link)];
  const c = d.config;
  if (!c.uf) r.push(aviso('ATENCAO', 'O estado do estabelecimento não foi escolhido. O cálculo usa a IT 17 de São Paulo como referência, e cada estado tem a sua norma do Corpo de Bombeiros.', 'Tela de emergência: escolha o estado.', link));
  if (!temTexto(c.pontoEncontro)) r.push(aviso('ATENCAO', 'Falta o ponto de encontro do abandono de área.', 'Tela de emergência: informe o ponto de encontro.', link));
  if (!temTexto(c.rotasFuga)) r.push(aviso('ATENCAO', 'Faltam as rotas de fuga.', 'Tela de emergência: descreva as rotas de fuga.', link));
  if (!temTexto(c.contatos)) r.push(aviso('ATENCAO', 'Faltam os telefones de emergência (bombeiros 193, SAMU 192 e os contatos internos).', 'Tela de emergência: informe os contatos.', link));
  if (!temTexto(c.coordenador)) r.push(aviso('INFO', 'Nenhum coordenador da brigada informado.', 'Tela de emergência: informe quem coordena.', link));
  if (d.necessarios != null && d.brigadistasValidos < d.necessarios) r.push(aviso('ATENCAO', `A brigada precisa de ${d.necessarios} brigadista(s) e há ${d.brigadistasValidos} com treinamento válido.`, 'Forme uma turma de brigada (treinamento) com quem falta.', link));
  if (d.controlesVencidos.length) r.push(aviso('ATENCAO', `Item(ns) vencido(s): ${lista(d.controlesVencidos)}.`, 'Tela de emergência: renove e atualize a validade.', link));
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

  async cat(c: string, e: string, id: string) {
    await this.empresa(c, e);
    const cat = await this.prisma.cat.findFirst({ where: { id, empresaId: e }, include: { colaborador: { select: { cpf: true } } } });
    if (!cat) throw new NotFoundException('CAT não encontrada');
    return ordenar(conferirCat(cat, cat.colaborador, `/empresas/${e}/saude`));
  }

  async fichaEpi(c: string, e: string, colaboradorId: string) {
    await this.empresa(c, e);
    const col = await this.prisma.colaborador.findFirst({
      where: { id: colaboradorId, empresaId: e },
      select: {
        cpf: true, cargo: true,
        entregasEpi: { select: { epi: true, ca: true, validadeCa: true, dataEntrega: true, devolvidoEm: true } },
        treinamentos: { select: { turma: { select: { norma: true } } } },
      },
    });
    if (!col) throw new NotFoundException('Colaborador não encontrado');
    const treinadoNr06 = col.treinamentos.some((t) => (t.turma.norma ?? '').replace(/[\s-]/g, '').toUpperCase() === 'NR06');
    return ordenar(conferirFichaEpi(col.entregasEpi, { cpf: col.cpf, cargo: col.cargo, treinadoNr06 }, `/empresas/${e}/colaboradores/${colaboradorId}`));
  }

  async cipa(c: string, e: string) {
    const emp = await this.prisma.empresa.findFirst({ where: { id: e, consultoriaId: c } });
    if (!emp) throw new NotFoundException('Empresa não encontrada');
    const s = situacaoCipa(emp);
    return ordenar(conferirCipa({ ...emp, mei: !!emp.mei, conclusao: s.conclusao }, `/empresas/${e}`));
  }

  async emergencia(c: string, e: string, hoje = new Date()) {
    const emp = await this.prisma.empresa.findFirst({ where: { id: e, consultoriaId: c }, select: { emergencia: true } });
    if (!emp) throw new NotFoundException('Empresa não encontrada');
    const config = (emp.emergencia ?? null) as { divisao: string; risco: string; populacaoPorPavimento: number[]; uf?: string; pontoEncontro?: string; contatos?: string; coordenador?: string; rotasFuga?: string } | null;
    const calculo = config ? dimensionarBrigada(config.divisao, config.risco, config.populacaoPorPavimento ?? [], config.uf) : null;
    // Brigadistas com treinamento válido: mesma regra da tela de emergência (turmas da IT 17).
    const [turmas, controles] = await Promise.all([
      this.prisma.turma.findMany({ where: { empresaId: e, norma: 'IT-17' }, include: { participantes: { select: { colaboradorId: true } } } }),
      this.prisma.controleEmergencia.findMany({ where: { empresaId: e, validade: { lt: hoje } }, select: { descricao: true } }),
    ]);
    const validos = new Set(turmas.filter((t) => { const v = validadeDaTurma(t); return !v || v >= hoje; }).flatMap((t) => t.participantes.map((p) => p.colaboradorId))).size;
    return ordenar(conferirEmergencia({ config, necessarios: calculo?.total ?? null, brigadistasValidos: validos, controlesVencidos: controles.map((x) => x.descricao) }, `/empresas/${e}/emergencia`));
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

  @Get('cats/:id/pdf/antes-de-gerar')
  cat(@ConsultoriaId() c: string, @Param('empresaId') e: string, @Param('id') id: string) { return this.conf.cat(c, e, id); }

  @Get('colaboradores/:colaboradorId/ficha-epi/antes-de-gerar')
  fichaEpi(@ConsultoriaId() c: string, @Param('empresaId') e: string, @Param('colaboradorId') col: string) { return this.conf.fichaEpi(c, e, col); }

  @Get('cipa/pdf/antes-de-gerar')
  cipa(@ConsultoriaId() c: string, @Param('empresaId') e: string) { return this.conf.cipa(c, e); }

  @Get('emergencia/plano/antes-de-gerar')
  emergencia(@ConsultoriaId() c: string, @Param('empresaId') e: string) { return this.conf.emergencia(c, e); }

  @Get('turmas/:turmaId/certificados/antes-de-gerar')
  turma(@ConsultoriaId() c: string, @Param('empresaId') e: string, @Param('turmaId') id: string) { return this.conf.turma(c, e, id); }
}
