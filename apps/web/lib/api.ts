import { lerToken, sair, type Usuario } from './sessao';
import { emPortugues } from './erros-pt';
import { pedirAutorizacao, VOLTOU_PARA_CORRIGIR, type AvisoAntes } from './previa';

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3101';

// Todas as chamadas ao motor passam por aqui:
// - sem conexão, a mensagem sai em português (o navegador diria só "Failed to fetch");
// - se o motor demorar (o servidor gratuito "dorme" quando fica parado), a tela avisa que está ligando.
export const EVENTO_MOTOR_LENTO = 'safety-nexo:motor-lento';
let chamadasLentas = 0;
async function fetch(entrada: RequestInfo | URL, opcoes?: RequestInit): Promise<Response> {
  let lenta = false;
  let terminou = false;
  const relogio = typeof window !== 'undefined'
    ? window.setTimeout(() => {
        // Gerar PDF demora por natureza. Só avisa "ligando o sistema" se o motor também não responder ao /health.
        const corte = new AbortController();
        const limite = window.setTimeout(() => corte.abort(), 3000);
        globalThis.fetch(`${API_URL}/health`, { signal: corte.signal })
          .then((r) => { if (!r.ok) throw new Error('motor'); })
          .catch(() => { if (terminou) return; lenta = true; chamadasLentas++; window.dispatchEvent(new CustomEvent(EVENTO_MOTOR_LENTO, { detail: chamadasLentas })); })
          .finally(() => window.clearTimeout(limite));
      }, 6000)
    : undefined;
  try {
    return await globalThis.fetch(entrada, opcoes);
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') throw e;
    throw new Error('Não conseguimos falar com o sistema agora. Confira a internet e tente de novo em alguns segundos.');
  } finally {
    terminou = true;
    if (relogio !== undefined) window.clearTimeout(relogio);
    if (lenta) { chamadasLentas--; window.dispatchEvent(new CustomEvent(EVENTO_MOTOR_LENTO, { detail: chamadasLentas })); }
  }
}

function cabecalhos(): Record<string, string> {
  const token = lerToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// Sem sessão válida, volta para a tela de entrar.
function verificarSessao(res: Response) {
  if (res.status === 401 && typeof window !== 'undefined' && !window.location.pathname.startsWith('/entrar')) sair();
}

export type Empresa = {
  id: string;
  exemplo?: boolean; // empresa de demonstração (fictícia, não conta no plano)
  razaoSocial: string;
  cnpj: string;
  cnae: string | null;
  grauRisco: number | null;
  numFuncionarios: number;
  logoPath: string | null;
  emailCobranca?: string | null;
  medicoPcmsoNome: string | null;
  medicoPcmsoCrm: string | null;
  responsavelTecnicoNome?: string | null;
  descricaoProcessos?: string | null;
  localPadrao?: string | null; // já vem escrito no campo "Local" da APR, PT, DDS, inspeção e treinamento
  responsavelTecnicoRegistro?: string | null;
  responsavelTecnicoFormacao?: string | null;
  responsavelTecnicoArt?: string | null;
  endereco?: string | null;
  representanteLegalNome?: string | null;
  medicoPcmsoCpf?: string | null;
  medicoPcmsoUf?: string | null;
  responsavelTecnicoCpf?: string | null;
  responsavelTecnicoConselho?: string | null;
  responsavelTecnicoUf?: string | null;
  esocialAmbiente?: string;
  trabalhadoresDigitados?: boolean; // true: funções e quantidades digitadas no GHE, sem cadastro de colaboradores
  mostrarNomesTrabalhadores?: boolean; // com o cadastro: põe os nomes na tabela do PGR
  ocultarTrabalhadoresPgr?: boolean; // só no PGR: tira o quadro de trabalhadores por função
  ocultarMedicoPgr?: boolean; // só no PGR: tira o médico do PCMSO da Identificação
};
export type AvaliacaoRisco = {
  tipoAvaliacao: 'QUALITATIVA' | 'QUANTITATIVA';
  intensidade?: string | null;
  limiteTolerancia?: string | null;
  tecnicaMedicao?: string | null;
  epcEficaz?: boolean | null;
  epiEficaz?: boolean | null;
  epiCa?: string | null;
  codigoAnexoIv?: string | null;
  aposentadoriaEspecial: boolean;
  anexoNr15?: string | null;
  grauInsalubridade?: 'NAO' | 'MINIMO' | 'MEDIO' | 'MAXIMO' | null;
  esocial?: RiscoEsocial | null;
};
export type RiscoEsocial = {
  codAgNoc?: string; unMed?: number; utilizEPC?: number; utilizEPI?: number;
  epiCompl?: { medProtecao: boolean; condFuncto: boolean; usoInint: boolean; przValid: boolean; periodicTroca: boolean; higienizacao: boolean };
};
export type Risco = { id: string; tipo: string; agente: string; fonteGeradora: string; medidasControle: string | null; medidasEpc?: string | null; medidasEpi?: string | null; severidade: string; probabilidade?: string; possiveisLesoes?: string | null } & Partial<AvaliacaoRisco>;
export type Exame = {
  id: string;
  nome: string;
  tipo: string;
  admissional: boolean;
  periodico: boolean;
  retornoTrabalho: boolean;
  mudancaRisco: boolean;
  demissional: boolean;
  periodicidadeMeses: number | null;
  codigoEsocial?: string | null;
};
// GHE por setor e função (NR-01, 1.5.7.3.2), com a ficha do ambiente do setor.
export type FuncaoGhe = { nome: string; cbo?: string | null; atividades?: string | null; quantidade?: number | null };
export type AmbienteGhe = {
  edificacao?: string; piso?: string; paredes?: string; cobertura?: string; peDireito?: string; iluminacao?: string; ventilacao?: string;
  ceuAberto?: boolean; confinado?: boolean; maquinas?: string; produtos?: string; ruidoFundo?: string; observacoes?: string;
};
export type DadosGhe = { setor: string; nome?: string; codigo?: string; unidade?: string; funcoes: FuncaoGhe[]; ambiente: AmbienteGhe; descricao?: string };
export type Ghe = { id: string; nome: string; codigo?: string | null; unidade?: string | null; descricao: string | null; setor?: string | null; funcoes?: FuncaoGhe[] | null; ambiente?: AmbienteGhe | null; periculosidadeAnexo?: string | null; periculosidadeJustificativa?: string | null; riscos: Risco[]; exames: Exame[]; _count: { colaboradores: number } };
export type Colaborador = { id: string; nome: string; cpf?: string | null; matricula?: string | null; codCateg?: string | null; dataAdmissao?: string | null; dataDesligamento?: string | null; cargo: string; cbo: string | null; gheId: string | null; cnhCategoria?: string | null; cnhValidade?: string | null };
export const CATEGORIAS_CNH = ['A', 'B', 'C', 'D', 'E', 'AB', 'AC', 'AD', 'AE'] as const;
export type Aso = {
  id: string; tipo: string; dataExame: string; resultado: 'APTO' | 'INAPTO';
  medicoExaminadorNome: string; medicoExaminadorCrm: string; exames: string[]; riscos: string[]; proximoExame: string | null;
  arquivoPath?: string | null; // PDF do ASO feito pela clínica
};
export type EntregaEpi = { id: string; epi: string; ca: string; validadeCa: string | null; fabricante?: string | null; quantidade: number; motivo: string; dataEntrega: string; estoqueId?: string | null; devolvidoEm?: string | null; motivoDevolucao?: string | null; vidaUtilDias?: number | null; vidaUtilEstimada?: boolean; lote?: string | null };
export const MOTIVOS_DEVOLUCAO = [['TROCA', 'Troca por outro'], ['DANIFICADO', 'Danificado'], ['EXTRAVIO', 'Extravio (perdido)'], ['DESCARTE', 'Descartado'], ['SAIDA_EMPRESA', 'Saída da empresa'], ['OUTRO', 'Outro motivo']] as const;
// Situação do exame demissional de quem saiu (NR-07: dispensa se o último exame for recente).
export type SituacaoDemissional = { feito: boolean; dispensa: boolean; limite: number; dias: number | null };
export type ColaboradorDetalhe = Colaborador & { ghe: Ghe | null; asos: Aso[]; entregasEpi: EntregaEpi[]; presencasFaciais?: { refId: string; codigo: string }[]; demissional?: SituacaoDemissional | null };
// rota: tela onde a pendência se resolve (botão "Resolver"), no formato do menu (ver resolverEm em lib/menu.ts).
export type Pendencia = { titulo: string; detalhe: string; nivel: 'vencido' | 'pendente' | 'em-dia'; rota?: string };
export type Vencimento = { tipo: string; versao: number; vencimento: string; dias: number };
export type NumerosPainel = { colaboradores: number; acoesAbertas: number; acoesAtrasadas: number; relatosNovos: number; pendenciasVencidas: number; riscosPorTipo: Record<string, number>; riscosAltos: number };
export type Painel = { empresa: Pick<Empresa, 'id' | 'razaoSocial' | 'cnpj'>; percentual: number; pendencias: Pendencia[]; vencimentos: Vencimento[]; numeros?: NumerosPainel };
export type Cipa = {
  grauRisco: number | null;
  numFuncionarios: number;
  atendidaSesmt: boolean;
  mei: boolean;
  representante: string | null;
  conclusao: 'SEM_GRAU' | 'SEM_EMPREGADOS' | 'CIPA' | 'REPRESENTANTE' | 'SESMT' | 'MEI';
  faixa: string | null;
  dimensionamento:
    | { situacao: 'SEM_GRAU' }
    | { situacao: 'REPRESENTANTE'; minimoParaCipa: number }
    | { situacao: 'CIPA'; efetivos: number; suplentes: number };
  calendario: { inicioMandato: string; fimMandato: string; convocacaoAte: string; eleicaoAte: string; posse: string } | null;
};
export type CnaeInfo = { classe: string; denominacao: string; grauRisco: number };

async function chamar<T>(metodo: string, caminho: string, corpo?: unknown): Promise<T> {
  const headers = cabecalhos();
  let body: BodyInit | undefined;
  if (corpo instanceof FormData) body = corpo;
  else if (corpo !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(corpo);
  }
  const res = await fetch(`${API_URL}${caminho}`, { method: metodo, headers, body });
  verificarSessao(res);
  if (!res.ok) {
    const erro = await res.json().catch(() => null);
    const mensagem = Array.isArray(erro?.message) ? erro.message.map((m: string) => emPortugues(m)).join('; ') : erro?.message ? emPortugues(erro.message) : undefined;
    // O status vai junto: o vigia de erros da tela ignora os recusados pelo motor (ex.: campo inválido), que não são falha do sistema.
    throw Object.assign(new Error(mensagem ?? `Não foi possível concluir a operação (${res.status}).`), { status: res.status });
  }
  // Resposta vazia (ex.: "ainda não há certificado") vira null em vez de erro.
  const corpoTexto = await res.text();
  return (corpoTexto ? JSON.parse(corpoTexto) : null) as T;
}

export const listarEmpresas = () => chamar<Empresa[]>('GET', '/empresas');
export const buscarEmpresa = (id: string) => chamar<Empresa>('GET', `/empresas/${id}`);
export const criarEmpresa = (dados: Partial<Empresa>) => chamar<Empresa>('POST', '/empresas', dados);
// Assistente de implantação: os 10 passos da empresa (calculados no motor, ver api/src/empresas/implantacao.ts).
export type SituacaoPasso = 'CONCLUIDO' | 'ANDAMENTO' | 'PENDENTE' | 'NAO_SE_APLICA';
export type PassoImplantacao = { id: string; numero: number; titulo: string; explicacao: string; situacao: SituacaoPasso; falta: string | null; rota: string; norma: string; podeNaoAplicar: boolean; automatico?: boolean };
export type Implantacao = { passos: PassoImplantacao[]; resolvidos: number; total: number };
export const buscarImplantacao = (empresaId: string) => chamar<Implantacao>('GET', `/empresas/${empresaId}/implantacao`);
export const marcarNaoAplica = (empresaId: string, passo: string, naoAplica: boolean) => chamar<Implantacao>('PUT', `/empresas/${empresaId}/implantacao/${passo}`, { naoAplica });
export const atualizarEmpresa = (id: string, dados: Partial<Empresa>) => chamar<Empresa>('PATCH', `/empresas/${id}`, dados);
export const carregarPainel = (empresaId: string) => chamar<Painel>('GET', `/empresas/${empresaId}/painel`);
export const buscarCnae = (codigo: string) => chamar<CnaeInfo>('GET', `/cnae/${encodeURIComponent(codigo)}`);

export const listarGhes = (empresaId: string) => chamar<Ghe[]>('GET', `/empresas/${empresaId}/ghes`);
export const copiarDadosDe = (empresaId: string, d: { origemId: string; gheIds?: string[]; responsaveis?: boolean }) =>
  chamar<{ copiados: string[]; pulados: string[]; responsaveis: boolean }>('POST', `/empresas/${empresaId}/copiar-de`, d);
export const atualizarGhe = (empresaId: string, gheId: string, dados: DadosGhe) => chamar<Ghe>('PUT', `/empresas/${empresaId}/ghes/${gheId}`, dados);
export const copiarGhe = (empresaId: string, gheId: string) => chamar<Ghe>('POST', `/empresas/${empresaId}/ghes/${gheId}/copiar`);
export const excluirGhe = (empresaId: string, gheId: string) => chamar<{ ok: boolean; nome: string }>('DELETE', `/empresas/${empresaId}/ghes/${gheId}`);
// Estabelecimentos (locais) da empresa: matriz, lojas, obras. Opcional; a CIPA é por estabelecimento (NR-05, 5.4.1).
export type Estabelecimento = { id: string; nome: string; cnpj: string | null; endereco: string | null; numFuncionarios: number; grauRisco: number | null };
export type DadosEstabelecimento = { nome: string; cnpj?: string; endereco?: string; numFuncionarios: number; grauRisco?: number | null };
export const estabelecimentos = {
  listar: (e: string) => chamar<Estabelecimento[]>('GET', `/empresas/${e}/estabelecimentos`),
  criar: (e: string, d: DadosEstabelecimento) => chamar<Estabelecimento>('POST', `/empresas/${e}/estabelecimentos`, d),
  atualizar: (e: string, id: string, d: DadosEstabelecimento) => chamar<Estabelecimento>('PUT', `/empresas/${e}/estabelecimentos/${id}`, d),
  excluir: (e: string, id: string) => chamar<{ ok: boolean }>('DELETE', `/empresas/${e}/estabelecimentos/${id}`),
};
export const criarEmpresaExemplo = () => chamar<Empresa>('POST', '/empresas/exemplo');
export const excluirEmpresa = (empresaId: string, confirmacao: string) => chamar<{ ok: boolean }>('POST', `/empresas/${empresaId}/excluir`, { confirmacao });
export const criarGhe = (empresaId: string, dados: DadosGhe) =>
  chamar<Ghe>('POST', `/empresas/${empresaId}/ghes`, dados);
export const criarRisco = (empresaId: string, gheId: string, dados: Omit<Risco, 'id'>) =>
  chamar<Risco>('POST', `/empresas/${empresaId}/ghes/${gheId}/riscos`, dados);
export const ajustarRisco = (empresaId: string, gheId: string, riscoId: string, dados: { severidade?: string; probabilidade?: string; possiveisLesoes?: string; medidasControle?: string; medidasEpc?: string; medidasEpi?: string }) =>
  chamar<Risco>('PATCH', `/empresas/${empresaId}/ghes/${gheId}/riscos/${riscoId}`, dados);
export const avaliarRisco = (empresaId: string, gheId: string, riscoId: string, dados: AvaliacaoRisco) =>
  chamar<Risco>('PUT', `/empresas/${empresaId}/ghes/${gheId}/riscos/${riscoId}/avaliacao`, dados);
export const criarExame = (empresaId: string, gheId: string, dados: Omit<Exame, 'id'>) =>
  chamar<Exame>('POST', `/empresas/${empresaId}/ghes/${gheId}/exames`, dados);
// Exames do PCMSO puxados dos riscos do GHE: cria só os que faltam e diz por que cada um entrou.
export const examesPelosRiscos = (empresaId: string, gheId: string) =>
  chamar<{ criados: { nome: string; motivo: string }[] }>('POST', `/empresas/${empresaId}/ghes/${gheId}/exames/pelos-riscos`);

export const listarColaboradores = (empresaId: string) => chamar<Colaborador[]>('GET', `/empresas/${empresaId}/colaboradores`);
// Página de colaboradores: cada um com o último ASO e quantos EPIs em uso estão com CA vencido.
export type ColaboradorComSituacao = Colaborador & {
  ultimoAso: { tipo: string; dataExame: string; proximoExame: string | null } | null; episEmUso: number; caVencido: number;
};
export const listarColaboradoresComSituacao = (empresaId: string) => chamar<ColaboradorComSituacao[]>('GET', `/empresas/${empresaId}/colaboradores?situacao=1`);
export const criarColaborador = (empresaId: string, dados: Omit<Colaborador, 'id'>) =>
  chamar<Colaborador>('POST', `/empresas/${empresaId}/colaboradores`, dados);

export const definirMedico = (empresaId: string, dados: { nome: string; crm: string }) =>
  chamar<Empresa>('PUT', `/empresas/${empresaId}/pcmso/medico`, dados);

export function enviarLogoEmpresa(empresaId: string, arquivo: File) {
  const form = new FormData();
  form.append('arquivo', arquivo);
  return chamar<Empresa>('PUT', `/empresas/${empresaId}/logo`, form);
}

// Pede um PDF à API e devolve o arquivo para baixar.
// Antes, mostra o documento inteiro na tela: o PDF só é gerado depois que a pessoa autoriza.
async function baixarPdf(caminho: string, nome: string): Promise<Blob> {
  // PGR, PCMSO, LTCAT, ASO, ordem de serviço, APR, PT, certificados, CAT, ficha de EPI, CIPA e plano de emergência: junto com a prévia vem a lista do que
  // falta conferir pela norma. Se falhar, a prévia abre sem ela.
  const conferido = /\/documentos\/(pgr|pcmso|ltcat)$|\/asos\/[^/]+\/pdf$|\/colaboradores\/[^/]+\/os$|\/aprs\/[^/]+\/pdf$|\/permissoes\/[^/]+\/pdf$|\/turmas\/[^/]+\/certificados$|\/cats\/[^/]+\/pdf$|\/colaboradores\/[^/]+\/ficha-epi$|\/cipa\/pdf$|\/emergencia\/plano$/.test(caminho);
  const avisos: Promise<AvisoAntes[]> = conferido
    ? fetch(`${API_URL}${caminho}/antes-de-gerar`, { headers: cabecalhos() }).then((r) => (r.ok ? r.json() : [])).catch(() => [])
    : Promise.resolve([]);
  const previa = await fetch(`${API_URL}${caminho}`, { method: 'POST', headers: { ...cabecalhos(), 'X-Previa': '1' } });
  verificarSessao(previa);
  if (!previa.ok) { const erro = await previa.json().catch(() => null); throw new Error(erro?.message ? emPortugues(erro.message) : `Não foi possível montar o ${nome} (${previa.status}).`); }
  // A API antiga (sem pré-visualização) devolve o PDF direto: nesse caso segue como antes.
  if ((previa.headers.get('Content-Type') ?? '').includes('text/html')) {
    if (!(await pedirAutorizacao(nome, await previa.text(), await avisos))) throw new Error(VOLTOU_PARA_CORRIGIR);
  } else {
    return previa.blob();
  }
  const res = await fetch(`${API_URL}${caminho}`, { method: 'POST', headers: cabecalhos() });
  verificarSessao(res);
  if (!res.ok) { const erro = await res.json().catch(() => null); throw new Error(erro?.message ? emPortugues(erro.message) : `Não foi possível gerar o ${nome} (${res.status}).`); }
  return res.blob();
}

export type TipoDocumento = 'pgr' | 'pcmso' | 'ltcat' | 'lip' | 'lpp' | 'pgrtr' | 'pca' | 'ppr' | 'os' | 'mapa-risco';
export const gerarDocumento = (empresaId: string, tipo: TipoDocumento) =>
  baixarPdf(`/empresas/${empresaId}/documentos/${tipo}`, tipo === 'os' ? 'as ordens de serviço' : tipo === 'mapa-risco' ? 'mapa de risco' : tipo.toUpperCase());

// Relatório mensal da consultoria para o cliente (mes no formato AAAA-MM).
export const gerarRelatorioMensal = (empresaId: string, mes: string) =>
  baixarPdf(`/empresas/${empresaId}/relatorio-mensal?mes=${mes}`, 'relatório mensal');

// Relatório analítico anual do PCMSO (NR-07).
export const gerarRelatorioPcmso = (empresaId: string, ano: number) =>
  baixarPdf(`/empresas/${empresaId}/documentos/pcmso/relatorio/${ano}`, 'relatório analítico do PCMSO');

// Quadro "Conferência de trabalhadores": declarado x cadastrado x digitado, e o número que sai nos documentos.
export type ConferenciaTrabalhadores = {
  declarados: number; cadastrados: number; cadastradosSemGhe: number; digitados: number; ghesDigitados: number;
  funcoesSemQuantidade: number; total: number; origem: 'CADASTRO' | 'DIGITADO' | 'MISTO' | 'DECLARADO' | 'MANTIDO'; divergente: boolean;
  contados: number; mantido: { em: string; por: string | null } | null;
  ghes: { id: string; nome: string; origem: 'CADASTRO' | 'DIGITADO'; trabalhadores: number; semFuncao: boolean }[];
};
export const buscarConferenciaTrabalhadores = (empresaId: string) =>
  chamar<ConferenciaTrabalhadores>('GET', `/empresas/${empresaId}/documentos/conferencia-trabalhadores`);
// "Manter efetivo declarado" (manter: true) ou "Voltar a usar o cadastro" (manter: false).
export const manterEfetivoDeclarado = (empresaId: string, manter: boolean) =>
  chamar<ConferenciaTrabalhadores>('PUT', `/empresas/${empresaId}/documentos/efetivo-mantido`, { manter });

export const buscarCipa = (empresaId: string) => chamar<Cipa>('GET', `/empresas/${empresaId}/cipa`);
export const salvarCipa = (empresaId: string, dados: { atendidaSesmt?: boolean; mei?: boolean; inicioMandato?: string; representante?: string }) =>
  chamar<Cipa>('PUT', `/empresas/${empresaId}/cipa`, dados);
export const gerarCipa = (empresaId: string) => baixarPdf(`/empresas/${empresaId}/cipa/pdf`, 'dimensionamento da CIPA');

export type MembroCipa = { membroId: string; colaboradorId: string; nome: string; cpf: string | null; cargo: string };
export type CandidatoCipa = MembroCipa & { votos: number | null; posicao: number; situacao: 'TITULAR' | 'SUPLENTE' | 'NAO_ELEITO'; vice: boolean };
export type IndicadoCipa = MembroCipa & { titular: boolean; presidente: boolean };
export type EleicaoCipa = {
  id: string; editalEm: string; inscricaoInicio: string; inscricaoFim: string; eleicaoEm: string;
  localVotacao: string; horarioVotacao: string; votantes: number | null; posseEm: string | null;
  treinamentoInicio: string | null; treinamentoFim: string | null; instrutor: string | null;
  vagas: { efetivos: number; suplentes: number }; candidatos: CandidatoCipa[]; indicados: IndicadoCipa[];
  participacao: { votantes: number; empregados: number; percentual: number; valida: boolean } | null;
  cargaHoraria: number | null; fimMandato: string | null; avisos: string[];
};
export type DocumentoEleicao = 'edital' | 'inscricao' | 'inscritos' | 'cedulas' | 'ata-eleicao' | 'ata-posse' | 'certificados';

const rotaEleicoes = (empresaId: string) => `/empresas/${empresaId}/cipa/eleicoes`;
export const listarEleicoes = (empresaId: string) => chamar<EleicaoCipa[]>('GET', rotaEleicoes(empresaId));
export const criarEleicao = (empresaId: string, dados: Record<string, string>) => chamar<EleicaoCipa>('POST', rotaEleicoes(empresaId), dados);
export const atualizarEleicao = (empresaId: string, eleicaoId: string, dados: Record<string, string | number>) =>
  chamar<EleicaoCipa>('PATCH', `${rotaEleicoes(empresaId)}/${eleicaoId}`, dados);
export const adicionarMembroCipa = (empresaId: string, eleicaoId: string, dados: { colaboradorId: string; representacao: 'EMPREGADOS' | 'ORGANIZACAO'; titular?: boolean }) =>
  chamar<EleicaoCipa>('POST', `${rotaEleicoes(empresaId)}/${eleicaoId}/membros`, dados);
export const atualizarMembroCipa = (empresaId: string, eleicaoId: string, membroId: string, dados: { votos?: number; titular?: boolean; presidente?: boolean; vice?: boolean }) =>
  chamar<EleicaoCipa>('PATCH', `${rotaEleicoes(empresaId)}/${eleicaoId}/membros/${membroId}`, dados);
export const removerMembroCipa = (empresaId: string, eleicaoId: string, membroId: string) =>
  chamar<EleicaoCipa>('DELETE', `${rotaEleicoes(empresaId)}/${eleicaoId}/membros/${membroId}`);
export const gerarDocumentoEleicao = (empresaId: string, eleicaoId: string, documento: DocumentoEleicao) =>
  baixarPdf(`${rotaEleicoes(empresaId)}/${eleicaoId}/pdf/${documento}`, 'documento da CIPA');

// Reuniões mensais da CIPA e as atas (NR-05, 5.6).
export type EncaminhamentoCipa = { acao: string; responsavel: string | null; prazo: string | null };
export type ReuniaoCipa = {
  id: string; numero: number; tipo: 'ORDINARIA' | 'EXTRAORDINARIA'; data: string; horario: string | null; local: string;
  presentes: string[]; pauta: string; discussao: string; encaminhamentos: EncaminhamentoCipa[];
};
export const reunioesCipa = {
  listar: (e: string) => chamar<{ reunioes: ReuniaoCipa[]; diasDesdeUltimaOrdinaria: number | null }>('GET', `/empresas/${e}/cipa/reunioes`),
  criar: (e: string, d: { tipo: string; data: string; horario?: string; local: string; presentes: string[]; pauta: string; discussao: string; encaminhamentos: { acao: string; responsavel?: string; prazo?: string }[] }) =>
    chamar<ReuniaoCipa>('POST', `/empresas/${e}/cipa/reunioes`, d),
  excluir: (e: string, id: string) => chamar<{ ok: boolean }>('DELETE', `/empresas/${e}/cipa/reunioes/${id}`),
  pdf: (e: string, id: string) => baixarPdf(`/empresas/${e}/cipa/reunioes/${id}/pdf`, 'ata da reunião'),
};

export type EtapaApr = { etapa: string; riscos: string; medidas: string; epis: string };
export type Apr = { id: string; numero: number; atividade: string; local: string; gheId?: string | null; data: string; responsavel: string; equipe: string[]; etapas: EtapaApr[]; contextos?: string[] };
// Situações especiais da APR (altura, espaço confinado...): o que lembrar e a PT que a norma pede.
export type ContextoApr = { nome: string; norma: string; lembrar: string; pt?: TipoPt };
export type TipoPt = 'ALTURA' | 'ESPACO_CONFINADO' | 'QUENTE' | 'ELETRICIDADE' | 'ICAMENTO' | 'ESCAVACAO';
export type DetalhesPt = { equipamento?: string; pesoCargaKg?: number; capacidadeKg?: number; operador?: string; sinaleiro?: string; profundidadeM?: number; tipoSolo?: string; contencao?: string };
export type Permissao = {
  id: string; numero: number; tipo: TipoPt; atividade: string; local: string; inicio: string; fim: string;
  executantes: string[]; emitente: string; checklist: { item: string; ok: boolean }[]; encerradaEm: string | null; apr: { numero: number } | null; aprId?: string | null; gheId?: string | null;
  supervisorEntrada?: string | null; vigia?: string | null; medicoes?: MedicaoGas[];
  detalhes?: DetalhesPt; espacoId?: string | null; planoResgateId?: string | null;
  espaco?: { codigo: string; nome: string } | null; planoResgate?: { numero: number; titulo: string } | null;
};
// Leitura do detector de gases no espaço confinado: O2 e LIE em %, H2S e CO em ppm.
export type MedicaoGas = { hora: string; oxigenio: number; lie: number; h2s?: number | null; co?: number | null; outro?: string | null; responsavel: string };
export type Dds = { id: string; tema: string; conteudo: string; data: string; duracaoMin: number; ministrante: string; local?: string | null; participantes: string[] };
export type SugestoesDds = { temRiscos: boolean; sugestoes: { categoria: string; tema: string; motivo: string }[] };
// Tema da biblioteca de DDS: o que falar, a pergunta para a equipe, um caso para contar e a dinâmica vivencial.
export type TemaDds = { categoria: string; tema: string; conteudo: string; pergunta: string; situacao: string; dinamica: string };

export type ConteudoOperacao = {
  tiposPt: Record<TipoPt, { nome: string; norma: string; pede?: string; checklist: string[] }>;
  contextosApr?: Record<string, ContextoApr>;
  temasDds: TemaDds[];
  tiposEspaco: Record<string, string>;
  riscosConfinado: Record<string, string>;
  modelosResgate: Record<TipoResgate, { cenarios: string; equipamentos: string[]; procedimento: string; primeirosSocorros: string }>;
};

// Inventário de espaços confinados (NR-33) e planos de resgate (NR-33 e NR-35).
export type EspacoConfinado = {
  id: string; codigo: string; nome: string; local: string; tipo: string; descricao: string | null; acessos: string | null; produtos: string | null;
  riscos: string[]; medidasControle: string | null; sinalizado: boolean; isolado: boolean; ativo: boolean;
};
export type DadosEspaco = Omit<EspacoConfinado, 'id' | 'descricao' | 'acessos' | 'produtos' | 'medidasControle'> & { descricao?: string; acessos?: string; produtos?: string; medidasControle?: string };
export type TipoResgate = 'ALTURA' | 'ESPACO_CONFINADO';
export type PlanoResgate = {
  id: string; numero: number; tipo: TipoResgate; titulo: string; local: string; espacoId: string | null; espaco: { codigo: string; nome: string } | null;
  cenarios: string; equipe: string[]; equipeExterna: string | null; equipamentos: string[]; procedimento: string; primeirosSocorros: string | null;
  telefones: { nome: string; numero: string }[]; hospital: string | null; ultimoSimulado: string | null; simuladoVencido: boolean;
};
export type DadosPlanoResgate = {
  tipo: TipoResgate; titulo: string; local: string; espacoId?: string; cenarios: string; equipe: string[]; equipeExterna?: string; equipamentos: string[];
  procedimento: string; primeirosSocorros?: string; telefones: { nome: string; numero: string }[]; hospital?: string; ultimoSimulado?: string;
};
export const confinados = {
  listar: (e: string) => chamar<EspacoConfinado[]>('GET', `/empresas/${e}/espacos-confinados`),
  criar: (e: string, d: DadosEspaco) => chamar<EspacoConfinado>('POST', `/empresas/${e}/espacos-confinados`, d),
  editar: (e: string, id: string, d: DadosEspaco) => chamar<EspacoConfinado>('PUT', `/empresas/${e}/espacos-confinados/${id}`, d),
  excluir: (e: string, id: string) => chamar<{ ok: boolean }>('DELETE', `/empresas/${e}/espacos-confinados/${id}`),
  pdf: (e: string) => baixarPdf(`/empresas/${e}/espacos-confinados/pdf`, 'cadastro de espaços confinados'),
};
export const planosResgate = {
  listar: (e: string) => chamar<PlanoResgate[]>('GET', `/empresas/${e}/planos-resgate`),
  criar: (e: string, d: DadosPlanoResgate) => chamar<PlanoResgate>('POST', `/empresas/${e}/planos-resgate`, d),
  editar: (e: string, id: string, d: DadosPlanoResgate) => chamar<PlanoResgate>('PUT', `/empresas/${e}/planos-resgate/${id}`, d),
  excluir: (e: string, id: string) => chamar<{ ok: boolean }>('DELETE', `/empresas/${e}/planos-resgate/${id}`),
  pdf: (e: string, id: string) => baixarPdf(`/empresas/${e}/planos-resgate/${id}/pdf`, 'plano de resgate'),
};

// Resultado das calculadoras guardado na empresa, com memória de cálculo em PDF.
export type TipoCalculo = 'CIPA' | 'SESMT' | 'BRIGADA' | 'RUIDO' | 'CALOR' | 'TAXAS';
export type LinhaCalculo = { rotulo: string; valor: string };
export type CalculoSalvo = { id: string; tipo: TipoCalculo; titulo: string; entradas: LinhaCalculo[]; resultado: LinhaCalculo[]; conclusao: string | null; observacao: string | null; criadoEm: string };
export type NovoCalculo = { tipo: TipoCalculo; titulo: string; entradas: LinhaCalculo[]; resultado: LinhaCalculo[]; conclusao?: string; observacao?: string };
export const calculos = {
  listar: (e: string) => chamar<CalculoSalvo[]>('GET', `/empresas/${e}/calculos`),
  criar: (e: string, d: NovoCalculo) => chamar<CalculoSalvo>('POST', `/empresas/${e}/calculos`, d),
  excluir: (e: string, id: string) => chamar<{ ok: boolean }>('DELETE', `/empresas/${e}/calculos/${id}`),
  pdf: (e: string, id: string) => baixarPdf(`/empresas/${e}/calculos/${id}/pdf`, 'memória de cálculo'),
};

export const buscarConteudoOperacao = () => chamar<ConteudoOperacao>('GET', '/operacao/conteudo');
export const listarAprs = (empresaId: string) => chamar<Apr[]>('GET', `/empresas/${empresaId}/aprs`);
// idEnvio: código do envio sem internet; repetir o mesmo envio não duplica o registro.
export const criarApr = (empresaId: string, dados: Omit<Apr, 'id' | 'numero'> & { idEnvio?: string }) => chamar<Apr>('POST', `/empresas/${empresaId}/aprs`, dados);
export const listarPermissoes = (empresaId: string) => chamar<Permissao[]>('GET', `/empresas/${empresaId}/permissoes`);
export const criarPermissao = (empresaId: string, dados: Omit<Permissao, 'id' | 'numero' | 'encerradaEm' | 'apr' | 'espaco' | 'planoResgate'> & { aprId?: string }) =>
  chamar<Permissao>('POST', `/empresas/${empresaId}/permissoes`, dados);
export const registrarMedicaoGas = (empresaId: string, id: string, dados: MedicaoGas) =>
  chamar<Permissao>('POST', `/empresas/${empresaId}/permissoes/${id}/medicoes`, dados);
export const encerrarPermissao = (empresaId: string, id: string) => chamar<Permissao>('POST', `/empresas/${empresaId}/permissoes/${id}/encerrar`);
export const listarDds = (empresaId: string) => chamar<Dds[]>('GET', `/empresas/${empresaId}/dds`);
export const criarDds = (empresaId: string, dados: Omit<Dds, 'id'> & { idEnvio?: string }) => chamar<Dds>('POST', `/empresas/${empresaId}/dds`, dados);
export const sugestoesDds = (empresaId: string) => chamar<SugestoesDds>('GET', `/empresas/${empresaId}/dds/sugestoes`);
export const gerarPdfOperacao = (empresaId: string, tipo: 'aprs' | 'permissoes' | 'dds', id: string) =>
  baixarPdf(`/empresas/${empresaId}/${tipo}/${id}/pdf`, 'documento');

export type ModeloTreinamento = { nome: string; norma: string | null; cargaHoraria: number | null; validadeMeses: number | null; conteudo: string[] };
export type Turma = {
  id: string; nome: string; norma: string | null; cargaHoraria: number; validadeMeses: number | null; conteudo: string[];
  inicio: string; fim: string; local: string; instrutor: string; qualificacao: string; responsavelTecnico: string; validade: string | null;
  participantes: { id: string; codigo: string; colaboradorId: string; nome: string; cargo: string }[];
};
export type CertificadoValidado = {
  codigo: string; participante: string; cpf: string | null; treinamento: string; norma: string | null; cargaHoraria: number;
  inicio: string; fim: string; instrutor: string; empresa: string; consultoria: string; validade: string | null; situacao: 'VALIDO' | 'VENCIDO';
};

export const buscarCatalogoTreinamentos = () => chamar<ModeloTreinamento[]>('GET', '/treinamentos/catalogo');
export const listarTurmas = (empresaId: string) => chamar<Turma[]>('GET', `/empresas/${empresaId}/turmas`);
export const criarTurma = (empresaId: string, dados: Omit<Turma, 'id' | 'validade' | 'participantes' | 'validadeMeses'> & { validadeMeses?: number }) =>
  chamar<Turma>('POST', `/empresas/${empresaId}/turmas`, dados);
export const adicionarParticipantes = (empresaId: string, turmaId: string, colaboradorIds: string[]) =>
  chamar<Turma>('POST', `/empresas/${empresaId}/turmas/${turmaId}/participantes`, { colaboradorIds });
export const removerParticipante = (empresaId: string, turmaId: string, id: string) =>
  chamar<Turma>('DELETE', `/empresas/${empresaId}/turmas/${turmaId}/participantes/${id}`);
export const gerarPdfTurma = (empresaId: string, turmaId: string, documento: 'lista' | 'certificados') =>
  baixarPdf(`/empresas/${empresaId}/turmas/${turmaId}/${documento}`, documento === 'lista' ? 'lista de presença' : 'certificados');

// Consulta pública do QR Code: não usa a sessão.
export async function validarCertificado(codigo: string): Promise<CertificadoValidado | null> {
  const res = await fetch(`${API_URL}/validar/${encodeURIComponent(codigo)}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('Não foi possível consultar o certificado agora. Tente de novo em instantes.');
  return res.json();
}

export type SituacaoDocumento = 'REGISTRADO' | 'SUBSTITUIDO' | 'REVOGADO';
export type DocumentoValidado = {
  codigo: string; titulo: string; empresa: string | null; consultoria: string; responsavel: string | null; paginas: number | null; emitidoEm: string;
  hash: string | null; situacao: SituacaoDocumento; substituidoEm: string | null; substituidoPor: string | null; revogadoEm: string | null; motivoRevogacao: string | null;
};
export type ValidacaoArquivo = { codigo: string; situacao: SituacaoDocumento; motivoRevogacao: string | null } | null;
export const documentosEmitidos = {
  revogar: (e: string, codigo: string, motivo: string) => chamar<{ codigo: string; situacao: SituacaoDocumento }>('POST', `/empresas/${e}/documentos-emitidos/${encodeURIComponent(codigo)}/revogar`, { motivo }),
  desfazer: (e: string, codigo: string) => chamar<{ codigo: string; situacao: SituacaoDocumento }>('POST', `/empresas/${e}/documentos-emitidos/${encodeURIComponent(codigo)}/desfazer-revogacao`),
};
export async function validarDocumento(codigo: string): Promise<DocumentoValidado | null> {
  const res = await fetch(`${API_URL}/validar-documento/${encodeURIComponent(codigo)}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('Não foi possível consultar o documento agora. Tente de novo em instantes.');
  return res.json();
}

export type AcessoEmpresa = { id: string; nome: string; email: string; createdAt: string };
export const listarAcessos = (empresaId: string) => chamar<AcessoEmpresa[]>('GET', `/empresas/${empresaId}/acessos`);
export type LinkSenha = { link: string; whatsapp: string; emailEnviado: boolean };
export const criarAcesso = (empresaId: string, dados: { nome: string; email: string; senha?: string }) =>
  chamar<AcessoEmpresa & Partial<LinkSenha>>('POST', `/empresas/${empresaId}/acessos`, dados);
export const reenviarConvite = (empresaId: string, id: string) => chamar<LinkSenha>('POST', `/empresas/${empresaId}/acessos/${id}/convite`);
export const removerAcesso = (empresaId: string, id: string) => chamar<{ ok: true }>('DELETE', `/empresas/${empresaId}/acessos/${id}`);

export type LinhaPainelGeral = {
  empresa: { id: string; razaoSocial: string; cnpj: string };
  percentual: number; vencidos: number; pendentes: number;
  principal: Pendencia | null;
  pendencias: { titulo: string; nivel: 'vencido' | 'pendente' | 'em-dia'; rota?: string }[];
  proximoVencimento: Vencimento | null;
};
export type PainelGeral = {
  totais: { empresas: number; saudeMedia: number; comVencidos: number; vencidos: number; pendentes: number };
  empresas: LinhaPainelGeral[];
  comercial?: {
    cobrancasVencidas: { id: string; descricao: string; valorCentavos: number; vencimento: string; empresa: { id: string; razaoSocial: string } }[];
    contratosARenovar: { id: string; numero: number; objeto: string; fim: string; empresa: { id: string; razaoSocial: string } }[];
  };
};
export const carregarPainelGeral = () => chamar<PainelGeral>('GET', '/painel-geral');

// Calendário do mês e planilha: o que tem data em todas as empresas (documento, ASO, ação do plano, reciclagem).
export type ItemAgenda = { data: string; tipo: 'Documento' | 'ASO' | 'Ação do plano' | 'Treinamento'; titulo: string; empresaId: string; empresa: string; rota: string };
export const carregarAgenda = (de: string, ate: string) => chamar<ItemAgenda[]>('GET', `/agenda?de=${de}&ate=${ate}`);
export async function baixarPlanilhaPendencias() {
  const res = await fetch(`${API_URL}/agenda/planilha`, { headers: cabecalhos() });
  verificarSessao(res);
  if (!res.ok) throw new Error(`Não foi possível montar a planilha (${res.status}).`);
  salvarArquivo(await res.blob(), `pendencias-${new Date().toISOString().slice(0, 10)}.csv`);
}

// Lupa do topo: funcionários, GHEs e terceirizadas de todas as empresas.
export type ResultadoBusca = {
  pessoas: { id: string; nome: string; cargo: string; desligado: boolean; empresaId: string; empresa: string }[];
  ghes: { id: string; nome: string; setor: string | null; empresaId: string; empresa: string }[];
  terceiros: { id: string; nome: string; empresaId: string; empresa: string }[];
};
export const buscarEmTudo = (q: string) => chamar<ResultadoBusca>('GET', `/busca?q=${encodeURIComponent(q)}`);

const rotaColaborador = (empresaId: string, colaboradorId: string) => `/empresas/${empresaId}/colaboradores/${colaboradorId}`;
export const buscarColaborador = (empresaId: string, colaboradorId: string) =>
  chamar<ColaboradorDetalhe>('GET', rotaColaborador(empresaId, colaboradorId));
export const registrarDesligamento = (empresaId: string, colaboradorId: string, data: string | null) =>
  chamar<{ dataDesligamento: string | null; rostoApagado?: boolean; demissional: SituacaoDemissional | null }>('PUT', `${rotaColaborador(empresaId, colaboradorId)}/desligamento`, { data });
export const editarColaborador = (empresaId: string, colaboradorId: string, dados: Record<string, string>) =>
  chamar<Colaborador>('PUT', rotaColaborador(empresaId, colaboradorId), dados);
export const devolverEpi = (empresaId: string, colaboradorId: string, entregaId: string, dados: { data: string; motivo: string; voltaAoEstoque?: boolean }) =>
  chamar<EntregaEpi>('POST', `${rotaColaborador(empresaId, colaboradorId)}/epis/${entregaId}/devolucao`, dados);
export const registrarAso = (empresaId: string, colaboradorId: string, dados: Record<string, string>) =>
  chamar<Aso>('POST', `${rotaColaborador(empresaId, colaboradorId)}/asos`, dados);
export const registrarEpi = (empresaId: string, colaboradorId: string, dados: Record<string, string | number>) =>
  chamar<EntregaEpi>('POST', `${rotaColaborador(empresaId, colaboradorId)}/epis`, dados);
export const gerarAso = (empresaId: string, colaboradorId: string, asoId: string) =>
  baixarPdf(`${rotaColaborador(empresaId, colaboradorId)}/asos/${asoId}/pdf`, 'ASO');
// PDF do ASO feito pela clínica: o sistema só guarda e controla o vencimento.
export function anexarAsoClinica(empresaId: string, colaboradorId: string, asoId: string, arquivo: File) {
  const f = new FormData();
  f.append('arquivo', arquivo);
  return chamar<{ ok: true }>('POST', `${rotaColaborador(empresaId, colaboradorId)}/asos/${asoId}/arquivo`, f);
}
export async function abrirAsoClinica(empresaId: string, colaboradorId: string, asoId: string): Promise<Blob> {
  const res = await fetch(`${API_URL}${rotaColaborador(empresaId, colaboradorId)}/asos/${asoId}/arquivo`, { headers: cabecalhos() });
  verificarSessao(res);
  if (!res.ok) throw new Error('Não consegui abrir o PDF da clínica.');
  return res.blob();
}
export const gerarFichaEpi = (empresaId: string, colaboradorId: string) =>
  baixarPdf(`${rotaColaborador(empresaId, colaboradorId)}/ficha-epi`, 'ficha de EPI');

// Faz o navegador baixar um PDF já gerado.
export function salvarArquivo(pdf: Blob, nome: string) {
  const url = URL.createObjectURL(pdf);
  const link = document.createElement('a');
  link.href = url;
  // Sem acentos: alguns navegadores trocam nomes acentuados por "download".
  link.download = nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Libera o arquivo só depois que o navegador começou a baixar.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export type Acesso = { token: string; usuario: Usuario };
// Com a verificação em duas etapas ligada, a senha certa não entra direto: vai um código para o e-mail.
export type PedeCodigo = { precisaCodigo: true; desafio: string; email: string };
export const entrar = (dados: { email: string; senha: string }) => chamar<Acesso | PedeCodigo>('POST', '/auth/entrar', dados);
export const entrarComCodigo = (desafio: string, codigo: string) => chamar<Acesso>('POST', '/auth/entrar/codigo', { desafio, codigo });
export const cadastrar = (dados: { nomeConsultoria: string; nome: string; email: string; senha: string; aceiteTermos: boolean; versaoTermos?: string }) =>
  chamar<Acesso>('POST', '/auth/cadastro', dados);
export const esqueciSenha = (email: string) => chamar<{ ok: true; emailLigado: boolean }>('POST', '/auth/esqueci', { email });
export const redefinirSenha = (token: string, senha: string) => chamar<Acesso>('POST', '/auth/redefinir', { token, senha });

// Saúde ocupacional: PPP, AET e CAT.
export const gerarPpp = (empresaId: string, colaboradorId: string) =>
  baixarPdf(`/empresas/${empresaId}/colaboradores/${colaboradorId}/ppp`, 'PPP');
// Dossiê do trabalhador: resumo de provas + ficha de EPI + OS + PPP num PDF só (defesa trabalhista e perícia).
export const gerarDossie = (empresaId: string, colaboradorId: string) =>
  baixarPdf(`/empresas/${empresaId}/colaboradores/${colaboradorId}/dossie`, 'dossiê do trabalhador');

export type RecomendacaoAet = { recomendacao: string; prazo?: string; responsavel?: string };
export type Aet = {
  id: string; posto: string; data: string; responsavel: string; demanda: string; funcionamento: string;
  metodos: string; diagnostico: string; recomendacoes: RecomendacaoAet[]; restituicao: string;
};
export const listarAets = (empresaId: string) => chamar<Aet[]>('GET', `/empresas/${empresaId}/aets`);
export const criarAet = (empresaId: string, dados: Omit<Aet, 'id'>) => chamar<Aet>('POST', `/empresas/${empresaId}/aets`, dados);
export const gerarAet = (empresaId: string, id: string) => baixarPdf(`/empresas/${empresaId}/aets/${id}/pdf`, 'AET');

export type Cat = {
  id: string; colaboradorId: string; colaborador?: { nome: string; cargo: string };
  tipoCat: 'INICIAL' | 'REABERTURA' | 'OBITO'; tipoAcidente: 'TIPICO' | 'TRAJETO' | 'DOENCA';
  dataHora: string; local: string; parteAtingida: string; agenteCausador: string; naturezaLesao: string; descricao: string;
  houveAfastamento: boolean; houveObito: boolean; prazo: string; enviadaEm: string | null; recibo: string | null;
};
export type NovaCat = Omit<Cat, 'id' | 'colaborador' | 'prazo' | 'enviadaEm' | 'recibo' | 'houveObito'> & {
  houveObito?: boolean; horasTrabalhadas?: string; registroPolicial?: boolean; testemunhas?: string;
  atendimentoData?: string; medicoNome?: string; medicoCrm?: string; cid?: string; diasTratamento?: number;
  investigacaoId?: string;
};
// Listas oficiais do eSocial para a CAT: 13 parte do corpo, 14 e 15 o que causou, 17 tipo de lesão.
export type ListasCat = { t13: [string, string][]; t14: [string, string][]; t15: [string, string][]; t17: [string, string][] };
export const listasCat = (empresaId: string) => chamar<ListasCat>('GET', `/empresas/${empresaId}/cat-listas`);
export const listarCats = (empresaId: string) => chamar<Cat[]>('GET', `/empresas/${empresaId}/cats`);
export const criarCat = (empresaId: string, dados: NovaCat) => chamar<Cat>('POST', `/empresas/${empresaId}/cats`, dados);
export const marcarCatEnviada = (empresaId: string, id: string, recibo: string) =>
  chamar<{ ok: boolean }>('POST', `/empresas/${empresaId}/cats/${id}/enviada`, { recibo });
export const gerarCat = (empresaId: string, id: string) => baixarPdf(`/empresas/${empresaId}/cats/${id}/pdf`, 'CAT');

// Laudos (NR-15 e NR-16), ordem de serviço e checklists.
export type AnexosLaudo = {
  nr15: { anexo: string; nome: string; grau: 'MINIMO' | 'MEDIO' | 'MAXIMO' | null }[];
  nr16: { codigo: string; anexo: string; nome: string }[];
};
export const buscarAnexosLaudo = () => chamar<AnexosLaudo>('GET', '/laudos/anexos');
export const definirPericulosidade = (empresaId: string, gheId: string, dados: { anexo: string; justificativa?: string }) =>
  chamar<Ghe>('PUT', `/empresas/${empresaId}/ghes/${gheId}/periculosidade`, dados);
export const gerarOs = (empresaId: string, colaboradorId: string) =>
  baixarPdf(`/empresas/${empresaId}/colaboradores/${colaboradorId}/os`, 'ordem de serviço');

export type ModeloChecklist = { modelo: string; titulo: string; grupo?: string; tipo?: 'S' | 'M'; itens: string[]; graus?: number[] };
export type ItemInspecao = { texto: string; resposta: 'C' | 'NC' | 'NA'; observacao?: string; grau?: number };
export type RelatorioInspecaoIa = { resumo: string; perigos: (PerigoIa & { foto: number | null })[]; boasPraticas: string[]; prazoSugeridoDias: number };
export type Inspecao = {
  id: string; modelo: string; titulo: string; local: string; data: string; inspetor: string; itens: ItemInspecao[];
  proximaInspecao?: string | null; fotos: { n: number; legenda: string }[]; relatorioIa: RelatorioInspecaoIa | null;
  resumo: { aplicaveis: number; conformes: number; naoConformes: number; percentual: number; multa?: { minimo: number; maximo: number } };
};
export type NovaInspecao = Pick<Inspecao, 'modelo' | 'titulo' | 'local' | 'data' | 'inspetor' | 'itens'> & { proximaInspecao?: string };
export const buscarModelosChecklist = () => chamar<ModeloChecklist[]>('GET', '/inspecoes/modelos');
export const listarInspecoes = (empresaId: string) => chamar<Inspecao[]>('GET', `/empresas/${empresaId}/inspecoes`);
export const criarInspecao = (empresaId: string, dados: NovaInspecao & { idEnvio?: string }) => chamar<Inspecao>('POST', `/empresas/${empresaId}/inspecoes`, dados);
export function enviarFotosInspecao(empresaId: string, id: string, fotos: { foto: Blob; legenda: string }[]) {
  const f = new FormData();
  fotos.forEach((x, n) => f.append('fotos', x.foto, `foto-${n + 1}.jpg`));
  f.append('legendas', JSON.stringify(fotos.map((x) => x.legenda)));
  return chamar<Inspecao>('POST', `/empresas/${empresaId}/inspecoes/${id}/fotos`, f);
}
export const removerFotoInspecao = (empresaId: string, id: string, n: number) => chamar<Inspecao>('DELETE', `/empresas/${empresaId}/inspecoes/${id}/fotos/${n}`);
export const fotoInspecao = (empresaId: string, id: string, n: number) => imagemProtegida(`/empresas/${empresaId}/inspecoes/${id}/fotos/${n}`);
export const analisarInspecaoIa = (empresaId: string, id: string) => chamar<Inspecao>('POST', `/empresas/${empresaId}/inspecoes/${id}/ia`);
export const definirProximaInspecao = (empresaId: string, id: string, data: string | null) => chamar<Inspecao>('PUT', `/empresas/${empresaId}/inspecoes/${id}/proxima`, { data });
export const gerarInspecao = (empresaId: string, id: string) => baixarPdf(`/empresas/${empresaId}/inspecoes/${id}/pdf`, 'relatório da inspeção');
// Folha com uma etiqueta QR por local/equipamento inspecionado: colar no extintor, na máquina etc.
export const etiquetasQr = (empresaId: string) => baixarPdf(`/empresas/${empresaId}/inspecoes/etiquetas`, 'folha de etiquetas QR');

// Emergência: brigada (IT 17 SP), AVCB, extintores e plano de emergência.
export type DivisaoIt17 = { divisao: string; descricao: string; risco: 'BAIXO' | 'MEDIO' | 'ALTO' };
export type ConfigEmergencia = {
  divisao: string; risco: 'BAIXO' | 'MEDIO' | 'ALTO'; populacaoPorPavimento: number[];
  pontoEncontro?: string; rotasFuga?: string; contatos?: string; coordenador?: string; uf?: string;
};
export type ControleEmergencia = { id: string; tipo: string; descricao: string; local: string | null; numero: string | null; validade: string | null };
export type SituacaoEmergencia = {
  config: ConfigEmergencia | null;
  calculo: { porPavimento: number[]; total: number | null; nivelTexto: string; observacao: string | null } | null;
  brigadistas: { nome: string; cargo: string; nivel: string; validade: string | null }[];
  controles: ControleEmergencia[];
};
export const buscarTabelaIt17 = () => chamar<{ divisoes: DivisaoIt17[]; cargaHoraria: Record<string, number> }>('GET', '/emergencia/tabela');
export const buscarEmergencia = (empresaId: string) => chamar<SituacaoEmergencia>('GET', `/empresas/${empresaId}/emergencia`);
export const salvarEmergencia = (empresaId: string, dados: ConfigEmergencia) => chamar<SituacaoEmergencia>('PUT', `/empresas/${empresaId}/emergencia`, dados);
export const criarControleEmergencia = (empresaId: string, dados: Omit<ControleEmergencia, 'id' | 'local' | 'numero' | 'validade'> & { local?: string; numero?: string; validade?: string }) =>
  chamar<ControleEmergencia>('POST', `/empresas/${empresaId}/emergencia/controles`, dados);
export const removerControleEmergencia = (empresaId: string, id: string) => chamar<{ ok: boolean }>('DELETE', `/empresas/${empresaId}/emergencia/controles/${id}`);
export const gerarPlanoEmergencia = (empresaId: string) => baixarPdf(`/empresas/${empresaId}/emergencia/plano`, 'plano de emergência');

// eSocial: certificado da consultoria e fila de eventos de SST.
export type CertificadoEsocial = { titular: string; documento: string; tipoDocumento: 'CNPJ' | 'CPF'; validoDe: string; validoAte: string };
export type EventoEsocial = {
  id: string; tipo: string; descricao: string; idEvento: string; ambiente: 'PRODUCAO_RESTRITA' | 'PRODUCAO';
  status: 'PENDENTE' | 'ENVIADO' | 'PROCESSADO' | 'ERRO' | 'EXCLUIDO'; protocolo: string | null; recibo: string | null;
  mensagens: { codigo?: string; descricao?: string; localizacao?: string }[] | null; createdAt: string; updatedAt: string;
};
export const buscarCertificado = () => chamar<CertificadoEsocial | null>('GET', '/esocial/certificado');
export function enviarCertificado(arquivo: File, senha: string) {
  const form = new FormData();
  form.append('arquivo', arquivo);
  form.append('senha', senha);
  return chamar<CertificadoEsocial>('PUT', '/esocial/certificado', form);
}
export const removerCertificado = () => chamar<{ ok: boolean }>('DELETE', '/esocial/certificado');
export const listarEventosEsocial = (empresaId: string) => chamar<EventoEsocial[]>('GET', `/empresas/${empresaId}/esocial/eventos`);
export const transmitirEsocial = (empresaId: string) =>
  chamar<{ eventos: number; cdResposta: string; descResposta: string; protocolo: string | null }[]>('POST', `/empresas/${empresaId}/esocial/enviar`);
export const consultarEsocial = (empresaId: string) => chamar<{ atualizados: number }>('POST', `/empresas/${empresaId}/esocial/consultar`);
export async function baixarXmlEsocial(empresaId: string, ev: EventoEsocial) {
  const res = await fetch(`${API_URL}/empresas/${empresaId}/esocial/eventos/${ev.id}/xml`, { headers: cabecalhos() });
  verificarSessao(res);
  if (!res.ok) throw new Error(`Não foi possível baixar o XML (${res.status}).`);
  salvarArquivo(await res.blob(), `${ev.tipo}-${ev.idEvento}.xml`);
}

export type SituacaoEvento = { tipo: string; referenciaId: string; status: EventoEsocial['status']; recibo: string | null } | null;
export type CatEsocial = {
  codSitGeradora?: string; codParteAting?: string; lateralidade?: number; codAgntCausador?: string; codLesao?: string;
  iniciatCAT?: number; tpLocal?: number; logradouro?: string; numero?: string; bairro?: string; cep?: string; codMunic?: string; uf?: string;
  cnpjLocal?: string; ultDiaTrab?: string; dtObito?: string; internacao?: boolean; medicoConselho?: number; medicoUf?: string; reciboCatOrigem?: string;
};
export type OrigensEsocial = {
  empresa: {
    esocialAmbiente: 'PRODUCAO_RESTRITA' | 'PRODUCAO'; medicoPcmsoNome: string | null; medicoPcmsoCrm: string | null; medicoPcmsoCpf: string | null; medicoPcmsoUf: string | null;
    responsavelTecnicoNome: string | null; responsavelTecnicoRegistro: string | null; responsavelTecnicoCpf: string | null;
    responsavelTecnicoConselho: string | null; responsavelTecnicoUf: string | null;
  };
  colaboradores: {
    id: string; nome: string; cpf: string | null; matricula: string | null; codCateg: string | null; cargo: string; dataAdmissao: string | null; ghe: string | null;
    s2240: SituacaoEvento; asos: { id: string; tipo: string; dataExame: string; resultado: string; s2220: SituacaoEvento }[];
  }[];
  cats: {
    id: string; colaborador: string; tipoCat: string; tipoAcidente: string; dataHora: string; local: string; horasTrabalhadas: string | null;
    atendimentoData: string | null; medicoNome: string | null; medicoCrm: string | null; cid: string | null; diasTratamento: number | null;
    esocial: CatEsocial | null; s2210: SituacaoEvento;
  }[];
  afastamentos: { id: string; colaborador: string; motivo: string; inicio: string; fim: string | null; inicioEvento: SituacaoEvento; fimEvento: SituacaoEvento }[];
  toxicologicos: { id: string; colaboradorId: string; colaborador: string; dataExame: string; cnpjLaboratorio: string; codigoExame: string; medicoNome: string; medicoCrm: string | null; medicoUf: string | null; s2221: SituacaoEvento }[];
};
export const buscarOrigensEsocial = (empresaId: string) => chamar<OrigensEsocial>('GET', `/empresas/${empresaId}/esocial/origens`);
export const salvarEsocialColaborador = (empresaId: string, colaboradorId: string, dados: { cpf?: string; matricula?: string; codCateg?: string }) =>
  chamar<Colaborador>('PUT', `/empresas/${empresaId}/colaboradores/${colaboradorId}/esocial`, dados);
export const salvarCodigoExame = (empresaId: string, gheId: string, exameId: string, codigoEsocial: string) =>
  chamar<Exame>('PUT', `/empresas/${empresaId}/ghes/${gheId}/exames/${exameId}/codigo`, { codigoEsocial });
export const salvarEsocialCat = (empresaId: string, catId: string, dados: CatEsocial & { horasTrabalhadas?: string; atendimentoData?: string; medicoNome?: string; medicoCrm?: string; cid?: string; diasTratamento?: number }) =>
  chamar<unknown>('PUT', `/empresas/${empresaId}/cats/${catId}/esocial`, dados);
export const registrarToxicologico = (empresaId: string, d: { colaboradorId: string; dataExame: string; cnpjLaboratorio: string; codigoExame: string; medicoNome: string; medicoCrm?: string; medicoUf?: string }) =>
  chamar<{ id: string }>('POST', `/empresas/${empresaId}/esocial/toxicologicos`, d);
export const removerToxicologico = (empresaId: string, id: string) => chamar<{ ok: boolean }>('DELETE', `/empresas/${empresaId}/esocial/toxicologicos/${id}`);
export const excluirEventoEsocial = (empresaId: string, eventoId: string) => chamar<EventoEsocial>('POST', `/empresas/${empresaId}/esocial/eventos/${eventoId}/excluir`);
export type Faixa = { minimo: number; maximo: number };
export type DiagnosticoEsocial = {
  empresas: { empresaId: string; razaoSocial: string; cnpj: string; trabalhadores: number; faltas: { s2220: number; s2240: number; s2210: number; s2230: number; cadastros: number; erros: number }; multa: Faixa }[];
  total: Faixa; valores: { s2220: Faixa; s2240: Faixa; s2210: Faixa }; nota: string;
};
export type ResumoEsocialEmpresa = { id: string; razaoSocial: string; cnpj: string; esocialAmbiente: string; pendentes: number; enviados: number; aceitos: number; erros: number; excluidos: number };
export type ResultadoEmpresas = { empresa: string; ok: boolean; eventos?: number; atualizados?: number; mensagem: string }[];
export const esocialGeral = {
  resumo: () => chamar<ResumoEsocialEmpresa[]>('GET', '/esocial/geral'),
  diagnostico: () => chamar<DiagnosticoEsocial>('GET', '/esocial/diagnostico'),
  enviarTodas: () => chamar<ResultadoEmpresas>('POST', '/esocial/enviar-todas'),
  consultarTodas: () => chamar<ResultadoEmpresas>('POST', '/esocial/consultar-todas'),
};
export const gerarEventoEsocial = (empresaId: string, tipo: 's2210' | 's2220' | 's2221' | 's2230' | 's2240', referenciaId: string, corpo: { inicio?: string; retificar?: boolean } = {}) =>
  chamar<EventoEsocial>('POST', `/empresas/${empresaId}/esocial/${tipo}/${referenciaId}`, corpo);

// Unidades de medida do S-2240 (campo unMed do XSD S-1.3).
export const UNIDADES_ESOCIAL: [number, string][] = [
  [1, 'dose diária de ruído'], [2, 'dB (linear)'], [3, 'dB(C)'], [4, 'dB(A)'], [5, 'm/s²'], [6, 'm/s¹·⁷⁵'], [7, 'ppm'], [8, 'mg/m³'], [9, 'f/cm³'],
  [10, '°C'], [11, 'm/s'], [12, '%'], [13, 'lux'], [14, 'ufc/m³'], [15, 'dose diária'], [16, 'dose mensal'], [17, 'dose trimestral'], [18, 'dose anual'],
  [19, 'W/m²'], [20, 'A/m'], [21, 'mT'], [22, 'μT'], [23, 'mA'], [24, 'kV/m'], [25, 'V/m'], [26, 'J/m²'], [27, 'mJ/cm²'], [28, 'mSv'], [29, 'mppdc'], [30, 'UR (%)'],
];
export const UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];

// Tabelas oficiais do eSocial: [código, descrição] (a 24 traz também o grupo).
export type TabelasEsocial = { t13: [string, string][]; t14: [string, string][]; t15: [string, string][]; t17: [string, string][]; t24: [string, string, string][]; t27: [string, string][] };
let cacheTabelas: Promise<TabelasEsocial> | null = null;
export const buscarTabelasEsocial = () => (cacheTabelas ??= chamar<TabelasEsocial>('GET', '/esocial/tabelas').catch((e) => { cacheTabelas = null; throw e; }));

// Afastamentos (S-2230).
export type Afastamento = {
  id: string; colaboradorId: string; colaborador: string; motivo: string; inicio: string; fim: string | null; mesmoMotivo: boolean | null;
  acidenteTransito: number | null; observacao: string | null; catId: string | null; dias: number; emAberto: boolean; pedeRetorno: boolean; asoRetorno: boolean;
};
export const buscarMotivosAfastamento = (empresaId: string) => chamar<[string, string][]>('GET', `/empresas/${empresaId}/afastamentos/motivos`);
export const listarAfastamentos = (empresaId: string) => chamar<Afastamento[]>('GET', `/empresas/${empresaId}/afastamentos`);
export const criarAfastamento = (empresaId: string, dados: { colaboradorId: string; motivo: string; inicio: string; fim?: string; mesmoMotivo?: boolean; acidenteTransito?: number; observacao?: string; catId?: string }) =>
  chamar<Afastamento>('POST', `/empresas/${empresaId}/afastamentos`, dados);
export const encerrarAfastamento = (empresaId: string, id: string, fim: string) => chamar<Afastamento>('PUT', `/empresas/${empresaId}/afastamentos/${id}/fim`, { fim });
export const removerAfastamento = (empresaId: string, id: string) => chamar<{ ok: boolean }>('DELETE', `/empresas/${empresaId}/afastamentos/${id}`);

export type MudancaHistorico = { tipo: string; rotulo: string; campos: { campo: string; antes: string; depois: string }[] };
export type ItemHistorico = { id: string; usuarioNome: string; papel: 'CONSULTORIA' | 'EMPRESA'; acao: string; createdAt: string; mudancas?: MudancaHistorico[] | null };
export const buscarHistorico = (empresaId: string, antes?: string) =>
  chamar<ItemHistorico[]>('GET', `/empresas/${empresaId}/historico${antes ? `?antes=${encodeURIComponent(antes)}` : ''}`);

// ---------- Lixeira (30 dias) ----------
export type ItemLixeira = { id: string; empresaId: string | null; empresa: string | null; descricao: string; quem: string; itens: number; criadoEm: string; saiDeVezEm: string };
export const listarLixeira = () => chamar<ItemLixeira[]>('GET', '/lixeira');
export const restaurarDaLixeira = (id: string) => chamar<{ ok: boolean; descricao: string }>('POST', `/lixeira/${id}/restaurar`);
export const apagarDaLixeira = (id: string) => chamar<{ ok: boolean }>('DELETE', `/lixeira/${id}`);

// ---------- Comercial (valores em centavos) ----------
export type ConfigComercial = { nome: string; cnpj: string | null; cidade: string | null; pixChave: string | null; pixNome: string | null };
export type ItemProposta = { descricao: string; quantidade: number; valorCentavos: number };
export type Proposta = { id: string; numero: number; empresaId: string | null; clienteNome: string; clienteCnpj: string | null; clienteContato: string | null; data: string; validadeDias: number; itens: ItemProposta[]; observacoes: string | null; status: 'ABERTA' | 'ACEITA' | 'RECUSADA'; total: number; contratos: { id: string; numero: number }[];
  token: string | null; respostaNome: string | null; respostaCargo: string | null; respostaEm: string | null; motivoRecusa: string | null };
export type Contrato = { id: string; numero: number; empresaId: string; empresa: { razaoSocial: string }; propostaId: string | null; objeto: string; valorMensalCentavos: number | null; diaVencimento: number | null; inicio: string; fim: string | null; status: 'ATIVO' | 'ENCERRADO' };
export type Servico = { id: string; numero: number; empresaId: string; empresa: { razaoSocial: string }; contratoId: string | null; descricao: string; previsto: string | null; responsavel: string | null; valorCentavos: number | null; concluidoEm: string | null; status: 'ABERTA' | 'CONCLUIDA' | 'CANCELADA'; cobrancas: { id: string; status: string }[] };
export type Cobranca = { id: string; empresaId: string; empresa: { razaoSocial: string }; descricao: string; valorCentavos: number; vencimento: string; status: 'ABERTA' | 'PAGA' | 'CANCELADA'; pagoEm: string | null; vencida: boolean };
export type ReguaCobranca = { ligada: boolean; emailLigado: boolean; semEmail: string[] };
export type PropostaPublica = {
  numero: number; data: string; validadeAte: string; vencida: boolean;
  consultoria: { nome: string; cnpj: string | null; cidade: string | null };
  cliente: { nome: string; cnpj: string | null; contato: string | null };
  itens: ItemProposta[]; total: number; observacoes: string | null;
  status: 'ABERTA' | 'ACEITA' | 'RECUSADA'; respostaNome: string | null; respostaEm: string | null;
};
export const propostaOnline = {
  ver: (token: string) => chamar<PropostaPublica>('GET', `/proposta-online/${token}`),
  aceitar: (token: string, d: { nome: string; cargo?: string }) => chamar<{ ok: boolean }>('POST', `/proposta-online/${token}/aceitar`, d),
  recusar: (token: string, d: { nome: string; motivo?: string }) => chamar<{ ok: boolean }>('POST', `/proposta-online/${token}/recusar`, d),
};
export type ResumoComercial = { emAberto: number; vencido: number; recebidoNoMes: number; contratosAtivos: number };
const C = '/comercial';
export const comercial = {
  configuracao: () => chamar<ConfigComercial>('GET', `${C}/configuracao`),
  salvarConfiguracao: (d: Partial<ConfigComercial>) => chamar<ConfigComercial>('PUT', `${C}/configuracao`, d),
  resumo: () => chamar<ResumoComercial>('GET', `${C}/resumo`),
  propostas: () => chamar<Proposta[]>('GET', `${C}/propostas`),
  criarProposta: (d: { empresaId?: string; clienteNome?: string; clienteCnpj?: string; clienteContato?: string; data: string; validadeDias?: number; itens: ItemProposta[]; observacoes?: string }) => chamar<Proposta>('POST', `${C}/propostas`, d),
  statusProposta: (id: string, status: Proposta['status']) => chamar<{ ok: boolean }>('PUT', `${C}/propostas/${id}/status`, { status }),
  pdfProposta: (id: string) => baixarPdf(`${C}/propostas/${id}/pdf`, 'proposta'),
  linkProposta: (id: string) => chamar<{ token: string; url: string }>('POST', `${C}/propostas/${id}/link`),
  regua: () => chamar<ReguaCobranca>('GET', `${C}/regua`),
  ligarRegua: (ligada: boolean) => chamar<ReguaCobranca>('PUT', `${C}/regua`, { ligada }),
  emailCobranca: (empresaId: string, email: string) => chamar<{ emailCobranca: string | null }>('PUT', `${C}/empresas/${empresaId}/email-cobranca`, { email: email || undefined }),
  contratos: () => chamar<Contrato[]>('GET', `${C}/contratos`),
  criarContrato: (d: { empresaId: string; propostaId?: string; objeto: string; valorMensalCentavos?: number; diaVencimento?: number; inicio: string; fim?: string; observacoes?: string }) => chamar<Contrato>('POST', `${C}/contratos`, d),
  encerrarContrato: (id: string) => chamar<{ ok: boolean }>('PUT', `${C}/contratos/${id}/encerrar`, {}),
  pdfContrato: (id: string) => baixarPdf(`${C}/contratos/${id}/pdf`, 'contrato'),
  mensalidades: (mes: string) => chamar<{ criadas: number; contratos: number }>('POST', `${C}/mensalidades`, { mes }),
  servicos: () => chamar<Servico[]>('GET', `${C}/servicos`),
  criarServico: (d: { empresaId: string; contratoId?: string; descricao: string; previsto?: string; responsavel?: string; valorCentavos?: number }) => chamar<Servico>('POST', `${C}/servicos`, d),
  concluirServico: (id: string) => chamar<{ ok: boolean; cobranca: boolean }>('PUT', `${C}/servicos/${id}/concluir`, {}),
  cobrancas: () => chamar<Cobranca[]>('GET', `${C}/cobrancas`),
  criarCobranca: (d: { empresaId: string; descricao: string; valorCentavos: number; vencimento: string }) => chamar<Cobranca>('POST', `${C}/cobrancas`, d),
  pagar: (id: string, data?: string) => chamar<{ ok: boolean }>('PUT', `${C}/cobrancas/${id}/paga`, data ? { data } : {}),
  cancelar: (id: string) => chamar<{ ok: boolean }>('PUT', `${C}/cobrancas/${id}/cancelar`, {}),
  pix: (id: string) => chamar<{ copiaECola: string; qr: string; recebedor: string } | null>('GET', `${C}/cobrancas/${id}/pix`),
  pdfCobranca: (id: string) => baixarPdf(`${C}/cobrancas/${id}/pdf`, 'cobrança'),
};
export const reais = (centavos: number | null | undefined) => (centavos === null || centavos === undefined ? '—' : (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
// "1.234,56" ou "1234.56" para centavos.
export function centavos(texto: string): number | undefined {
  const t = texto.trim().replace(/[R$\s]/g, '');
  if (!t) return undefined;
  const n = Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : undefined;
}

// ---------- Conectores: planilha do RH, terceiros e absenteísmo ----------
export type LinhaImportacao = { linha: number; nome: string; cpf: string | null; cargo: string | null; ghe: string | null; acao: 'novo' | 'atualizar' | 'erro'; erros: string[]; avisos: string[] };
export type PreviaImportacao = { colunas: string[]; ignoradas: string[]; resumo: { novos: number; atualizar: number; erros: number }; linhas: LinhaImportacao[] };
const comArquivo = (arquivo: File) => { const f = new FormData(); f.append('arquivo', arquivo); return f; };
export const previaImportacao = (empresaId: string, arquivo: File) => chamar<PreviaImportacao>('POST', `/empresas/${empresaId}/colaboradores/importar/previa`, comArquivo(arquivo));
export const importarColaboradores = (empresaId: string, arquivo: File) =>
  chamar<{ criados: number; atualizados: number; ignorados: number }>('POST', `/empresas/${empresaId}/colaboradores/importar`, comArquivo(arquivo));

export type Situacao = 'ok' | 'vencendo' | 'vencido' | 'sem-validade';
export type TerceiroDocumento = { id: string; tipo: string; validade: string | null; observacao: string | null; situacao: Situacao };
export type TreinamentoTerceiro = { nome: string; validade?: string; situacao?: Situacao };
export type TerceiroTrabalhador = { id: string; nome: string; cpf: string | null; funcao: string | null; asoValidade: string | null; integracao: string | null; treinamentos: TreinamentoTerceiro[]; pendencias: string[]; liberado: boolean };
export type Terceiro = {
  id: string; razaoSocial: string; cnpj: string | null; servico: string; contato: string | null; telefone: string | null; inicio: string | null; fim: string | null;
  documentos: TerceiroDocumento[]; trabalhadores: TerceiroTrabalhador[]; faltando: string[]; vencidos: string[]; contratoVencido: boolean; liberada: boolean;
};
export type TerceiroDados = { razaoSocial: string; cnpj?: string; servico: string; contato?: string; telefone?: string; inicio?: string; fim?: string };
export type TrabalhadorDados = { nome: string; cpf?: string; funcao?: string; asoValidade?: string; integracao?: string; treinamentos?: { nome: string; validade?: string }[] };
export const terceiros = {
  sugeridos: (e: string) => chamar<string[]>('GET', `/empresas/${e}/terceiros/documentos-sugeridos`),
  listar: (e: string) => chamar<Terceiro[]>('GET', `/empresas/${e}/terceiros`),
  criar: (e: string, d: TerceiroDados) => chamar<Terceiro>('POST', `/empresas/${e}/terceiros`, d),
  alterar: (e: string, id: string, d: TerceiroDados) => chamar<Terceiro>('PUT', `/empresas/${e}/terceiros/${id}`, d),
  remover: (e: string, id: string) => chamar<{ ok: boolean }>('DELETE', `/empresas/${e}/terceiros/${id}`),
  documento: (e: string, id: string, d: { tipo: string; validade?: string; observacao?: string }) => chamar<TerceiroDocumento>('POST', `/empresas/${e}/terceiros/${id}/documentos`, d),
  removerDocumento: (e: string, id: string, doc: string) => chamar<{ ok: boolean }>('DELETE', `/empresas/${e}/terceiros/${id}/documentos/${doc}`),
  trabalhador: (e: string, id: string, d: TrabalhadorDados) => chamar<TerceiroTrabalhador>('POST', `/empresas/${e}/terceiros/${id}/trabalhadores`, d),
  removerTrabalhador: (e: string, id: string, t: string) => chamar<{ ok: boolean }>('DELETE', `/empresas/${e}/terceiros/${id}/trabalhadores/${t}`),
};

export type Atestado = { id: string; colaboradorId: string; colaborador: { nome: string }; inicio: string; dias: number; horas: number | null; tipo: string; cid: string | null; medico: string | null; observacao: string | null };
export type AtestadoDados = { colaboradorId: string; inicio: string; dias: number; horas?: number; tipo: string; cid?: string; medico?: string; observacao?: string };
export type MesAbsenteismo = { mes: number; colaboradores: number; diasUteis: number; horasPrevistas: number; horasPerdidas: number; atestados: number; taxa: number };
export type Absenteismo = {
  ano: number; jornada: number; meses: MesAbsenteismo[];
  total: { horasPrevistas: number; horasPerdidas: number; atestados: number; taxa: number };
  porGhe: { nome: string; horas: number }[]; porTipo: { nome: string; horas: number }[]; porCid: { nome: string; horas: number }[]; quemMaisFaltou: { nome: string; horas: number }[];
  alertasInss: { colaboradorId: string; nome: string; cid: string | null; dias: number; desde: string; jaAfastado: boolean }[];
  alertasNexo?: { chave: string; colaboradorId: string; nome: string; cid: string | null; inicio: string; dias: number; doenca: string; riscoRelacionado: string | null; forte: boolean; texto: string }[];
};
export const atestados = {
  tipos: (e: string) => chamar<Record<string, string>>('GET', `/empresas/${e}/atestados/tipos`),
  listar: (e: string, ano: number) => chamar<Atestado[]>('GET', `/empresas/${e}/atestados?ano=${ano}`),
  criar: (e: string, d: AtestadoDados) => chamar<Atestado & { afastamentoCriado?: boolean; alertaNexo?: { texto: string; forte: boolean } | null }>('POST', `/empresas/${e}/atestados`, d),
  remover: (e: string, id: string) => chamar<{ ok: boolean }>('DELETE', `/empresas/${e}/atestados/${id}`),
  indicadores: (e: string, ano: number) => chamar<Absenteismo>('GET', `/empresas/${e}/absenteismo?ano=${ano}`),
  jornada: (e: string, horas: number) => chamar<{ jornadaDiariaHoras: number }>('PUT', `/empresas/${e}/absenteismo/jornada`, { jornadaDiariaHoras: horas }),
};

// ---------- Arquivo de documentos (GED) ----------
export type VersaoArquivo = { id: string; versao: number; criadoEm: string; criadoPorNome: string; nomeArquivo: string; validacao?: ValidacaoArquivo };
export type ItemArquivo = {
  id: string; titulo: string; categoria: string; origem: 'GERADO' | 'ENVIADO'; versao: number; nomeArquivo: string; mime: string; tamanho: number;
  descricao: string | null; criadoPorNome: string; criadoEm: string; visualizacoes: number; trecho: string | null; achadoNaVersao: number | null; anteriores: VersaoArquivo[];
  validacao?: ValidacaoArquivo;
};
export type AcessoArquivo = { id: string; usuarioNome: string; papel: 'CONSULTORIA' | 'EMPRESA'; em: string; arquivo: { versao: number } };
export const arquivo = {
  listar: (e: string, busca?: string) => chamar<ItemArquivo[]>('GET', `/empresas/${e}/arquivo${busca ? `?busca=${encodeURIComponent(busca)}` : ''}`),
  enviar: (e: string, arq: File, dados: { titulo?: string; categoria?: string; descricao?: string; versaoDe?: string }) => {
    const f = new FormData(); f.append('arquivo', arq);
    for (const [k, v] of Object.entries(dados)) if (v) f.append(k, v);
    return chamar<ItemArquivo>('POST', `/empresas/${e}/arquivo`, f);
  },
  acessos: (e: string, id: string) => chamar<AcessoArquivo[]>('GET', `/empresas/${e}/arquivo/${id}/acessos`),
  remover: (e: string, id: string) => chamar<{ ok: boolean }>('DELETE', `/empresas/${e}/arquivo/${id}`),
  baixar: async (e: string, id: string): Promise<Blob> => {
    const res = await fetch(`${API_URL}/empresas/${e}/arquivo/${id}/baixar`, { headers: cabecalhos() });
    verificarSessao(res);
    if (!res.ok) { const erro = await res.json().catch(() => null); throw new Error(erro?.message ? emPortugues(erro.message) : `Não foi possível abrir o documento (${res.status}).`); }
    return res.blob();
  },
};

// ---------- Assinaturas ----------
export type SignatarioPedido = { id: string; ordem: number; nome: string; cpf: string | null; papel: string; assinadoEm: string | null; presencial: boolean; latitude: number | null; link: string | null };
export type PedidoAssinatura = {
  id: string; titulo: string; status: 'ABERTO' | 'GERANDO' | 'CONCLUIDO' | 'CANCELADO'; codigo: string; icp: boolean; icpTitular: string | null;
  arquivoId: string; arquivoFinalId: string | null; criadoPorNome: string; criadoEm: string; concluidoEm: string | null; signatarios: SignatarioPedido[];
};
export type DadosAssinatura = { imagem: string; latitude?: number; longitude?: number; precisao?: number; cpf?: string };
export const assinaturas = {
  listar: (e: string) => chamar<PedidoAssinatura[]>('GET', `/empresas/${e}/assinaturas`),
  criar: (e: string, d: { arquivoId: string; icp: boolean; signatarios: { nome: string; cpf?: string; papel: string }[] }) => chamar<PedidoAssinatura>('POST', `/empresas/${e}/assinaturas`, d),
  assinarAqui: (e: string, id: string, sid: string, d: DadosAssinatura) => chamar<{ ok: boolean; faltam: number }>('POST', `/empresas/${e}/assinaturas/${id}/signatarios/${sid}/assinar`, d),
  cancelar: (e: string, id: string) => chamar<{ ok: boolean }>('POST', `/empresas/${e}/assinaturas/${id}/cancelar`),
  concluir: (e: string, id: string) => chamar<{ ok: boolean }>('POST', `/empresas/${e}/assinaturas/${id}/concluir`),
};
export type LinkAssinatura = { titulo: string; empresa: string; consultoria: string; status: string; nome: string; papel: string; pedeCpf: boolean; assinadoEm: string | null; codigo: string };
export const linkAssinatura = {
  dados: (token: string) => chamar<LinkAssinatura>('GET', `/assinar/${token}`),
  urlDocumento: (token: string) => `${API_URL}/assinar/${token}/documento`,
  assinar: (token: string, d: DadosAssinatura) => chamar<{ ok: boolean; faltam: number }>('POST', `/assinar/${token}`, d),
};
export type ConferenciaAssinatura = {
  titulo: string; empresa: string; consultoria: string; status: string; criadoEm: string; concluidoEm: string | null; hashOriginal: string; hashFinal: string | null; icpTitular: string | null;
  signatarios: { nome: string; cpf: string | null; papel: string; assinadoEm: string | null; presencial: boolean; comLocalizacao: boolean }[];
};
export const conferirAssinatura = (codigo: string) => chamar<ConferenciaAssinatura>('GET', `/assinatura/${encodeURIComponent(codigo)}`);

// ---------- Avaliação psicossocial ----------
export type DimensaoPs = { id: string; nome: string; tipo: 'casos' | 'media'; corte?: number; rotuloResultado: string; maiorEPior: boolean; pgr?: { fonte: string; consequencias: string; medida: string; severidade: string } };
export type QuestionarioPs = { id: string; sigla: string; nome: string; descricao: string; fonte: string; totalItens: number; validado: boolean };
export type NivelPs = 'BAIXO' | 'MODERADO' | 'ALTO' | 'CRITICO';
export type CelulaPs = { questionario: number | null; tecnica: number | null; final: number | null; probabilidade: string | null; severidade: string; nivel: NivelPs | null };
export type AvaliacaoPs = { id: string; titulo: string; questionario: string; sigla: string; status: 'ABERTA' | 'ENCERRADA'; minimoGrupo: number; link: string; criadoEm: string; criadoPorNome: string; _count: { respostas: number; acoes: number } };
export type LinhaPs = { setor: string; respostas: number; oculto: boolean; valores: Record<string, number | null> | null; matriz?: Record<string, CelulaPs> | null; tecnica?: Record<string, number | null> | null };
export type AcaoPs = { id: string; setor: string | null; dimensao: string; acao: string; responsavel: string | null; prazo: string | null; feita: boolean };
export type ResultadoPs = { avaliacao: AvaliacaoPs & { enviadoPgrEm?: string | null }; questionario: { id: string; sigla: string; nome: string; fonte: string; dimensoes: DimensaoPs[]; validado: boolean; comPgr: boolean }; total: LinhaPs; totalSemOcultos?: boolean; setores: LinhaPs[]; acoes: AcaoPs[]; ghes?: { nome: string; setor: string | null; funcoes: string[] }[] };
export const psicossocial = {
  questionarios: (e: string) => chamar<QuestionarioPs[]>('GET', `/empresas/${e}/psicossocial/questionarios`),
  listar: (e: string) => chamar<AvaliacaoPs[]>('GET', `/empresas/${e}/psicossocial`),
  criar: (e: string, d: { questionario: string; titulo: string; minimoGrupo?: number }) => chamar<AvaliacaoPs>('POST', `/empresas/${e}/psicossocial`, d),
  encerrar: (e: string, id: string) => chamar<AvaliacaoPs>('PUT', `/empresas/${e}/psicossocial/${id}/encerrar`),
  reabrir: (e: string, id: string) => chamar<AvaliacaoPs>('PUT', `/empresas/${e}/psicossocial/${id}/reabrir`),
  resultado: (e: string, id: string) => chamar<ResultadoPs>('GET', `/empresas/${e}/psicossocial/${id}/resultado`),
  acao: (e: string, id: string, d: { setor?: string; dimensao: string; acao: string; responsavel?: string; prazo?: string }) => chamar<AcaoPs>('POST', `/empresas/${e}/psicossocial/${id}/acoes`, d),
  marcar: (e: string, id: string, acaoId: string, feita: boolean) => chamar<{ ok: boolean }>('PUT', `/empresas/${e}/psicossocial/${id}/acoes/${acaoId}`, { feita }),
  removerAcao: (e: string, id: string, acaoId: string) => chamar<{ ok: boolean }>('DELETE', `/empresas/${e}/psicossocial/${id}/acoes/${acaoId}`),
  levarAoPgr: (e: string, id: string, d: { setor: string; dimensao: string; severidade: string }) => chamar<unknown>('POST', `/empresas/${e}/psicossocial/${id}/pgr`, d),
  tecnica: (e: string, id: string, d: { setor: string; valores: Record<string, number | null> }) => chamar<{ ok: boolean }>('PUT', `/empresas/${e}/psicossocial/${id}/tecnica`, d),
  enviarPgr: (e: string, id: string) => chamar<{ riscos: number; acoes: number; removidos: number }>('POST', `/empresas/${e}/psicossocial/${id}/enviar-pgr`),
};
export type FormularioPs = {
  titulo: string; empresa: string; consultoria: string; aberta: boolean; setores: string[]; opcoes?: { valor: string; rotulo: string }[];
  questionario: { sigla: string; nome: string; descricao: string; instrucao: string | null; escala: { valor: number; rotulo: string }[]; itens: { n: number; texto: string }[]; aviso: string | null };
};
export const formularioPs = {
  dados: (token: string) => chamar<FormularioPs>('GET', `/psicossocial/${token}`),
  responder: (token: string, d: { setor: string; valores: Record<string, number> }) => chamar<{ ok: boolean; aviso: string | null }>('POST', `/psicossocial/${token}`, d),
};

// ---------- SIPAT e 5S ----------
export type AtividadeSipat = { id: string; data: string; horario: string; titulo: string; responsavel: string; local: string; duracaoMin: number; presentes: string[] };
export type Sipat = { id: string; ano: number; tema: string; inicio: string; fim: string; atividades: AtividadeSipat[] };
export type Senso = { id: string; nome: string; itens: string[]; criterios?: [string, string, string][] };
export type Auditoria5s = { id: string; setor: string; data: string; auditor: string; notas: Record<string, number>; observacoes: string | null; resultado: { porSenso: { id: string; nome: string; percentual: number }[]; total: number } };
export const sipat = {
  listar: (e: string) => chamar<Sipat[]>('GET', `/empresas/${e}/sipat`),
  criar: (e: string, d: { ano: number; tema: string; inicio: string; fim: string }) => chamar<Sipat>('POST', `/empresas/${e}/sipat`, d),
  remover: (e: string, id: string) => chamar<{ ok: boolean }>('DELETE', `/empresas/${e}/sipat/${id}`),
  sugestao: (e: string, id: string) => chamar<{ temRiscos: boolean; sugestoes: { data: string; titulo: string; motivo: string; conteudo: string }[] }>('GET', `/empresas/${e}/sipat/${id}/sugestao`),
  atividade: (e: string, id: string, d: Omit<AtividadeSipat, 'id' | 'presentes'>) => chamar<AtividadeSipat>('POST', `/empresas/${e}/sipat/${id}/atividades`, d),
  removerAtividade: (e: string, id: string, a: string) => chamar<{ ok: boolean }>('DELETE', `/empresas/${e}/sipat/${id}/atividades/${a}`),
  presenca: (e: string, id: string, a: string, presentes: string[]) => chamar<{ presentes: number }>('PUT', `/empresas/${e}/sipat/${id}/atividades/${a}/presenca`, { presentes }),
  programacao: (e: string, id: string) => baixarPdf(`/empresas/${e}/sipat/${id}/programacao`, 'PDF da programação'),
  lista: (e: string, id: string, a: string) => baixarPdf(`/empresas/${e}/sipat/${id}/atividades/${a}/lista`, 'PDF da lista de presença'),
  relatorio: (e: string, id: string) => baixarPdf(`/empresas/${e}/sipat/${id}/relatorio`, 'PDF do relatório'),
};
export const cincoS = {
  checklist: (e: string) => chamar<{ escala: { valor: number; rotulo: string }[]; sensos: Senso[] }>('GET', `/empresas/${e}/5s/checklist`),
  listar: (e: string) => chamar<Auditoria5s[]>('GET', `/empresas/${e}/5s`),
  criar: (e: string, d: { setor: string; data: string; auditor: string; notas: Record<string, number>; observacoes?: string }) => chamar<Auditoria5s>('POST', `/empresas/${e}/5s`, d),
  remover: (e: string, id: string) => chamar<{ ok: boolean }>('DELETE', `/empresas/${e}/5s/${id}`),
  pdf: (e: string, id: string) => baixarPdf(`/empresas/${e}/5s/${id}/pdf`, 'PDF da auditoria'),
};

// ---------- FAP e RAT ----------
export type AnoFap = { id: string; ano: number; rat: number; fap: number; ratAjustado: number; efeito: 'reduz' | 'aumenta' | 'neutro'; percentual: number; folhaMensal: number | null; custoMensal: number | null; semFap: number | null; diferencaMensal: number | null; observacao: string | null };
export type DadosFap = { cnae: string | null; anos: AnoFap[]; ocorrencias: { desde: string; cats: number; comAfastamento: number; obitos: number; afastamentosInss: number } };
export const fapRat = {
  listar: (e: string) => chamar<DadosFap>('GET', `/empresas/${e}/fap`),
  salvar: (e: string, d: { ano: number; rat: number; fap: number; folhaMensal?: number; observacao?: string }) => chamar<{ id: string; ano: number }>('PUT', `/empresas/${e}/fap`, d),
  remover: (e: string, id: string) => chamar<{ ok: boolean }>('DELETE', `/empresas/${e}/fap/${id}`),
  relatorio: (e: string) => baixarPdf(`/empresas/${e}/fap/relatorio`, 'relatório de FAP e RAT'),
};

// ---------- Documentos antigos lidos com IA ----------
export type TipoRisco = 'FISICO' | 'QUIMICO' | 'BIOLOGICO' | 'ERGONOMICO' | 'ACIDENTE';
export type RiscoLido = { tipo: TipoRisco; agente: string; fonteGeradora: string | null; medidasControle: string | null; severidade: string | null; intensidade: string | null; limiteTolerancia: string | null; pagina: number | null };
export type GheLido = { nome: string; descricao: string | null; cargos: string[]; trabalhadores: number | null; riscos: RiscoLido[] };
export type DocumentoLido = { tipoDocumento: string | null; empresa: string | null; cnpj: string | null; dataElaboracao: string | null; responsavelTecnico: string | null; ghes: GheLido[]; avisos: string[] };
export type Leitura = { id: string; nomeArquivo: string; status: 'LENDO' | 'PRONTO' | 'ERRO' | 'IMPORTADO'; resultado: DocumentoLido | null; erro: string | null; criadoPorNome: string; createdAt: string; importadoEm: string | null; arquivoId: string | null };
export type RiscoImportar = { tipo: TipoRisco; agente: string; fonteGeradora: string; medidasControle?: string; severidade: string; intensidade?: string; limiteTolerancia?: string };
export const importarPdf = {
  situacao: (e: string) => chamar<{ iaLigada: boolean }>('GET', `/empresas/${e}/importar-pdf/situacao`),
  listar: (e: string) => chamar<Leitura[]>('GET', `/empresas/${e}/importar-pdf`),
  obter: (e: string, id: string) => chamar<Leitura & { ghesExistentes: string[] }>('GET', `/empresas/${e}/importar-pdf/${id}`),
  enviar: (e: string, arq: File, modo: 'gratis' | 'ia' = 'gratis') => { const f = new FormData(); f.append('modo', modo); f.append('arquivo', arq); return chamar<Leitura>('POST', `/empresas/${e}/importar-pdf`, f); },
  manual: (e: string) => chamar<Leitura>('POST', `/empresas/${e}/importar-pdf/manual`),
  importar: (e: string, id: string, ghes: { nome: string; descricao?: string; riscos: RiscoImportar[] }[]) => chamar<{ novosGhes: number; novosRiscos: number; repetidos: number }>('POST', `/empresas/${e}/importar-pdf/${id}/importar`, { ghes }),
  remover: (e: string, id: string, levarCadastro = false) => chamar<{ ok: boolean; riscos: number; ghes: number }>('DELETE', `/empresas/${e}/importar-pdf/${id}${levarCadastro ? '?cadastro=1' : ''}`),
};

// ---------- Prontuário de saúde ----------
export type TipoRegistro = 'VACINA' | 'AUDIOMETRIA' | 'ESPIROMETRIA' | 'OUTRO';
export type RegistroSaude = { id: string; colaboradorId: string; colaborador: { nome: string }; tipo: TipoRegistro; data: string; titulo: string; resultado: string | null; dados: Record<string, unknown> | null; profissional: string | null; lote: string | null; proximaData: string | null; observacao: string | null; alterado?: boolean };
export const prontuario = {
  listar: (e: string, colaboradorId?: string) => chamar<RegistroSaude[]>('GET', `/empresas/${e}/prontuario${colaboradorId ? `?colaboradorId=${colaboradorId}` : ''}`),
  criar: (e: string, d: Record<string, unknown>) => chamar<RegistroSaude>('POST', `/empresas/${e}/prontuario`, d),
  remover: (e: string, id: string) => chamar<{ ok: boolean }>('DELETE', `/empresas/${e}/prontuario/${id}`),
  pdf: (e: string, colaboradorId: string) => baixarPdf(`/empresas/${e}/prontuario/pdf/${colaboradorId}`, 'prontuário'),
};

// ---------- Painel SSMA ----------
export type MesSsma = { mes: string; acidentes: number; comAfastamento: number; obitos: number; diasPerdidos: number; hht: number; hhtEstimado: boolean; tf: number | null; tg: number | null };
export type PainelSsma = {
  empresa: { id: string; razaoSocial: string; jornadaDiariaHoras: number; custoDiaFalta: number | null };
  filtro: { fim: string; gheId: string | null; setor: string | null }; setores: { id: string; nome: string }[];
  saude: number | null; emDia: { item: string; ok: number; de: number; pct: number | null }[];
  atual: MesSsma & { variacaoTf: number | null; variacaoTg: number | null };
  serie: MesSsma[]; ranking: { nome: string; acidentes: number }[]; afastamento: { com: number; sem: number };
  estrategico: { diasAtestadoMes: number; custoAbsenteismoMes: number | null; diasAtestado12: number; custoAbsenteismo12: number | null; cids: { cid: string; dias: number }[]; diasInss12: number; fap: { ano: number; fap: number; diferencaMensal: number | null } | null; setorMaisCat: { nome: string; acidentes: number } | null };
};
const qs = (f: Record<string, string | undefined>) => new URLSearchParams(Object.entries(f).filter(([, v]) => v) as [string, string][]).toString();
export const ssma = {
  montar: (e: string, f: { fim?: string; gheId?: string }) => chamar<PainelSsma>('GET', `/empresas/${e}/ssma?${qs(f)}`),
  config: (e: string, custoDiaFalta: number | null) => chamar<{ ok: boolean }>('PUT', `/empresas/${e}/ssma/config`, { custoDiaFalta }),
  horas: (e: string, mes: string, horas: number | null) => chamar<{ ok: boolean }>('PUT', `/empresas/${e}/ssma/horas`, { mes, horas }),
  pdf: (e: string, f: { fim?: string; gheId?: string }) => baixarPdf(`/empresas/${e}/ssma/pdf?${qs(f)}`, 'painel SSMA'),
};

// Reconhecimento facial (face-api.js roda no navegador; a comparação é feita no servidor).
export type ConfigRosto = { ativo: boolean; limiar: number; consentimentoObrigatorio: boolean; provaDeVida: boolean; usos: { EPI: boolean; DDS: boolean; TREINAMENTO: boolean }; textoConsentimento: string };
export type StatusRosto = { cadastrado: boolean; consentimentoEm: string | null; hash: string | null };
export type Captura = { descritor: number[]; foto: string; latitude?: number; longitude?: number; precisao?: number; provaDeVida?: boolean; capturadoEm?: string };
export type PresencaRosto = { colaboradorId: string; nome: string; codigo: string; repetido: boolean };
export const rosto = {
  config: () => chamar<ConfigRosto>('GET', '/rosto/config'),
  listar: (e: string) => chamar<{ id: string; nome: string; cargo: string; cadastrado: boolean }[]>('GET', `/empresas/${e}/rosto`),
  baseCampo: (e: string) => chamar<{ limiar: number; rostos: { colaboradorId: string; amostras: number[][] }[] }>('GET', `/empresas/${e}/rosto/campo`),
  status: (e: string, c: string) => chamar<StatusRosto>('GET', `/empresas/${e}/colaboradores/${c}/rosto`),
  cadastrar: (e: string, c: string, descritores: number[][], consentimento: boolean) => chamar<StatusRosto>('PUT', `/empresas/${e}/colaboradores/${c}/rosto`, { descritores, consentimento }),
  remover: (e: string, c: string) => chamar<StatusRosto>('DELETE', `/empresas/${e}/colaboradores/${c}/rosto`),
  entregarEpi: (e: string, c: string, dados: Captura & Record<string, unknown>) => chamar<{ entrega: EntregaEpi; codigo: string; distancia: number }>('POST', `/empresas/${e}/colaboradores/${c}/epis/rosto`, dados),
  presencaDds: (e: string, ddsId: string, cap: Captura) => chamar<PresencaRosto>('POST', `/empresas/${e}/dds/${ddsId}/presenca-rosto`, cap),
  presencaTurma: (e: string, turmaId: string, cap: Captura) => chamar<PresencaRosto>('POST', `/empresas/${e}/turmas/${turmaId}/presenca-rosto`, cap),
  comprovantes: (e: string, tipo: 'EPI' | 'DDS' | 'TREINAMENTO', refId: string) => chamar<{ codigo: string; colaboradorId: string; nome: string; em: string }[]>('GET', `/empresas/${e}/presencas-faciais?${qs({ tipo, refId })}`),
  pdf: (e: string, codigo: string) => baixarPdf(`/empresas/${e}/presencas-faciais/${codigo}/pdf`, 'comprovante'),
  validar: (codigo: string) => chamar<{ codigo: string; tipo: string; titulo: string; itens: [string, string][]; colaborador: string; cpf: string | null; empresa: string; em: string; hash: string; comLocal: boolean }>('GET', `/validar-rosto/${codigo}`),
};

// Almoxarifado de EPI.
export type ItemEstoque = { id: string; epi: string; ca: string; validadeCa: string | null; tamanho: string | null; fabricante?: string | null; quantidade: number; minimo: number; vidaUtilDias?: number | null; vidaUtilEstimada?: boolean; lote?: string | null; fabricacao?: string | null; aquisicao?: string | null; ativo: boolean; baixo: boolean; caVencido: boolean };
export type MovEstoque = { id: string; tipo: 'ENTRADA' | 'SAIDA' | 'AJUSTE' | 'BAIXA'; quantidade: number; saldo: number; observacao: string | null; colaborador: string | null; createdAt: string };
export const estoque = {
  listar: (e: string) => chamar<ItemEstoque[]>('GET', `/empresas/${e}/estoque`),
  criar: (e: string, d: { epi: string; ca: string; validadeCa?: string; tamanho?: string; fabricante?: string; quantidade: number; minimo?: number; vidaUtilDias?: number; lote?: string; fabricacao?: string; aquisicao?: string }) => chamar<ItemEstoque>('POST', `/empresas/${e}/estoque`, d),
  editar: (e: string, id: string, d: { validadeCa?: string | null; minimo?: number; ativo?: boolean; fabricante?: string; vidaUtilDias?: number }) => chamar<ItemEstoque>('PATCH', `/empresas/${e}/estoque/${id}`, d),
  entrada: (e: string, id: string, quantidade: number, observacao?: string) => chamar<ItemEstoque>('POST', `/empresas/${e}/estoque/${id}/entrada`, { quantidade, observacao }),
  // Descarte, extravio ou vencido: sai do saldo com o motivo.
  baixa: (e: string, id: string, quantidade: number, motivo: 'DESCARTE' | 'EXTRAVIO' | 'VENCIDO', observacao?: string) => chamar<ItemEstoque>('POST', `/empresas/${e}/estoque/${id}/baixa`, { quantidade, motivo, observacao }),
  ajuste: (e: string, id: string, quantidade: number, observacao: string) => chamar<ItemEstoque>('POST', `/empresas/${e}/estoque/${id}/ajuste`, { quantidade, observacao }),
  movimentos: (e: string, id: string) => chamar<MovEstoque[]>('GET', `/empresas/${e}/estoque/${id}/movimentos`),
  trocas: (e: string, dias = 30) => chamar<TrocasEpi>('GET', `/empresas/${e}/estoque/trocas?dias=${dias}`),
};
// Troca de EPI pela vida útil: quem precisa trocar e quanto comprar para dar conta.
export type TrocaEpi = { entregaId: string; colaboradorId: string; nome: string; cargo: string; epi: string; ca: string; quantidade: number; entregueEm: string; trocaEm: string; atrasada: boolean; estoqueId: string | null };
export type TrocasEpi = { dias: number; trocas: TrocaEpi[]; compra: { estoqueId: string; epi: string; ca: string; tamanho: string | null; saldo: number; precisa: number; comprar: number }[] };

// Lista de toque: cada pessoa assina com o dedo na lista de presença do DDS ou do treinamento.
export type PessoaLista = { colaboradorId: string; nome: string; cargo: string; cpf: string | null; foto: string | null; assinadoEm: string | null; testemunha: string | null };
export type ListaToque = { titulo: string; subtitulo: string; responsavel: string; pessoas: PessoaLista[]; assinadas: number; foraDaLista: number };
export type TipoListaToque = 'dds' | 'turmas';
export const listaToque = {
  ver: (e: string, t: TipoListaToque, id: string) => chamar<ListaToque>('GET', `/empresas/${e}/lista-toque/${t}/${id}`),
  marcarTodos: (e: string, t: TipoListaToque, id: string) => chamar<ListaToque>('POST', `/empresas/${e}/lista-toque/${t}/${id}/marcar-todos`),
  assinar: (e: string, t: TipoListaToque, id: string, colab: string, d: { imagem: string; foto?: string; latitude?: number; longitude?: number; precisao?: number; aRogo?: boolean }) =>
    chamar<ListaToque>('POST', `/empresas/${e}/lista-toque/${t}/${id}/${colab}`, d),
};
export const fotoColaborador = {
  ver: (e: string, c: string) => chamar<{ foto: string | null }>('GET', `/empresas/${e}/colaboradores/${c}/foto`),
  salvar: (e: string, c: string, imagem: string) => chamar<{ foto: string | null }>('PUT', `/empresas/${e}/colaboradores/${c}/foto`, { imagem }),
  apagar: (e: string, c: string) => chamar<{ foto: string | null }>('DELETE', `/empresas/${e}/colaboradores/${c}/foto`),
};

// Painel ADM da plataforma (só o dono do Safety Nexo).
export type PlanoPlataforma = { codigo: string; nome: string; precoMensal: number; limiteEmpresas: number | null };
export type ConsultoriaAdm = {
  id: string; nome: string; cnpj: string | null; cidade: string | null; plano: string; limiteEmpresas: number;
  bloqueada: boolean; motivoBloqueio: string | null; observacaoAdm: string | null; criadaEm: string;
  pedidoPlano: string | null; pedidoPlanoEm: string | null; dono: boolean;
  planoDesde: string | null; planoPagoAte: string | null;
  assinatura: { forma: FormaPagamento | null; status: string | null; plano: string | null; pixAutomatico: boolean } | null;
  responsavel: { nome: string; email: string } | null;
  empresas: number; usuarios: number; colaboradores: number; documentos: number; ultimoAcesso: string | null;
};
export type PainelAdm = {
  planos: PlanoPlataforma[];
  totais: {
    consultorias: number; ativas: number; bloqueadas: number; novasNoMes: number; usaramEm30Dias: number;
    pagantes: number; receitaMensal: number; porPlano: { codigo: string; nome: string; total: number }[];
  };
  consultorias: ConsultoriaAdm[];
};
export type ConsultoriaAdmDetalhe = {
  id: string; nome: string;
  usuarios: { id: string; nome: string; email: string; papel: 'CONSULTORIA' | 'EMPRESA'; createdAt: string; ultimoAcesso: string | null; empresa: { razaoSocial: string } | null }[];
  empresas: { id: string; razaoSocial: string; cnpj: string; createdAt: string; _count: { colaboradores: number; documentos: number; arquivos: number } }[];
};
export const admin = {
  painel: () => chamar<PainelAdm>('GET', '/admin/consultorias'),
  detalhe: (id: string) => chamar<ConsultoriaAdmDetalhe>('GET', `/admin/consultorias/${id}`),
  atualizar: (id: string, dados: { plano?: string; limiteEmpresas?: number; bloqueada?: boolean; motivoBloqueio?: string; observacaoAdm?: string; renovarMeses?: 1 | 12; pagoAte?: string }) =>
    chamar<unknown>('PATCH', `/admin/consultorias/${id}`, dados),
  convites: () => chamar<{ link: string; whatsapp: string }>('GET', '/admin/convites'),
  exemplosEmailsPlano: () => chamar<{ enviados: number; para: string }>('POST', '/admin/emails-plano/exemplos'),
  linkSenha: (usuarioId: string) => chamar<{ link: string; whatsapp: string }>('POST', `/admin/usuarios/${usuarioId}/link-senha`),
  avisosCelular: () => chamar<{ chavePublica: string; aparelhos: { endpoint: string; aparelho: string | null; criadoEm: string }[]; preferencias: Record<string, boolean>; tipos: { id: string; nome: string }[] }>('GET', '/admin/avisos-celular'),
  preferenciasAvisos: (p: Record<string, boolean>) => chamar<Record<string, boolean>>('PUT', '/admin/avisos-celular/preferencias', p),
  suporte: () => chamar<PedidoSuporteAdm[]>('GET', '/admin/suporte'),
  responderSuporte: (id: string, d: { resposta?: string; status?: StatusSuporte }) => chamar<PedidoSuporte>('PATCH', `/admin/suporte/${id}`, d),
  ligarAvisosCelular: (d: { endpoint: string; keys: { p256dh: string; auth: string }; aparelho: string }) => chamar<{ ok: boolean }>('POST', '/admin/avisos-celular', d),
  desligarAvisosCelular: (endpoint: string) => chamar<{ ok: boolean }>('DELETE', '/admin/avisos-celular', { endpoint }),
  testarAvisosCelular: () => chamar<{ enviados: number; aparelhos: number }>('POST', '/admin/avisos-celular/teste'),
  diagnostico: () => chamar<Diagnostico>('GET', '/admin/diagnostico'),
  resolverFalha: (id: string) => chamar<{ ok: boolean }>('DELETE', `/admin/diagnostico/falhas/${id}`),
};

// "Relatar problema": pedidos de ajuda dos clientes, que avisam o dono no celular.
export type TipoSuporte = 'PROBLEMA' | 'DUVIDA' | 'SUGESTAO';
export type StatusSuporte = 'ABERTO' | 'RESPONDIDO' | 'RESOLVIDO';
export type PedidoSuporte = { id: string; tipo: TipoSuporte; mensagem: string; tela: string | null; status: StatusSuporte; resposta: string | null; respondidoEm: string | null; createdAt: string };
export type PedidoSuporteAdm = PedidoSuporte & { usuario: { nome: string; email: string; papel: string } | null; consultoria: string | null };
export const suporte = {
  enviar: (d: { tipo: TipoSuporte; mensagem: string; tela?: string }) => chamar<PedidoSuporte>('POST', '/suporte', d),
  meus: () => chamar<PedidoSuporte[]>('GET', '/suporte'),
};

// Diagnóstico do Painel ADM ("Doutor Nexo").
export type SituacaoDiagnostico = 'ok' | 'atencao' | 'falha';
export type ItemDiagnostico = {
  id: string; grupo: string; titulo: string; situacao: SituacaoDiagnostico; resumo: string;
  detalhes?: string[]; comoResolver?: string; pedido?: string; falhaId?: string; resolvido?: boolean;
};
export type Diagnostico = {
  feitoEm: string; levouMs: number; saude: number;
  totais: { falha: number; atencao: number; ok: number; resolvidos: number };
  itens: ItemDiagnostico[]; pedidoGeral: string | null;
};

// Erro que o cliente viu numa tela: vai para o caderno do Diagnóstico. Nunca atrapalha a tela se falhar.
let falhasEnviadas = 0;
export function avisarFalhaDaTela(mensagem: string, detalhe?: string) {
  if (typeof window === 'undefined' || falhasEnviadas >= 5) return;
  falhasEnviadas++;
  fetch(`${API_URL}/diagnostico/falha-tela`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true,
    body: JSON.stringify({ mensagem: mensagem.slice(0, 1000), rota: window.location.pathname.slice(0, 300), detalhe: detalhe?.slice(0, 4000) }),
  }).catch(() => undefined);
}

// ---------- Novidades: normas, prevenção, IA, votação da CIPA, espaço do trabalhador, e-mail ----------

// Imagem protegida (foto de relato ou de ação): busca com o login e devolve um endereço local.
export async function imagemProtegida(caminho: string): Promise<string> {
  const res = await fetch(`${API_URL}${caminho}`, { headers: cabecalhos() });
  verificarSessao(res);
  if (!res.ok) throw new Error('Não foi possível abrir a foto.');
  return URL.createObjectURL(await res.blob());
}

export type AvisoNorma = {
  id: string; titulo: string; normas: string[]; resumo: string; oQueFazer: string | null; linkOficial: string | null;
  publicadaEm: string | null; vigenciaEm: string | null; cnaePrefixos: string[]; grauRiscoMin: number | null; funcionariosMin: number | null; criadoEm: string;
  status?: 'RASCUNHO' | 'PUBLICADO' | 'DESCARTADO'; origem?: 'MANUAL' | 'AUTOMATICO'; textoOficial?: string | null; publicadoEm?: string | null;
};
export type BuscaNormas = {
  em: string; periodo: string; lidos: number; mudancas: number; novos: { titulo: string; comIa: boolean }[]; jaCadastrados: number; erros: string[];
};
export type AvisoNormaConsultoria = AvisoNorma & { lido: boolean; empresas: { id: string; razaoSocial: string }[] };
export type NovoAvisoNorma = Omit<AvisoNorma, 'id' | 'criadoEm' | 'status' | 'origem' | 'textoOficial' | 'publicadoEm' | 'oQueFazer' | 'linkOficial' | 'publicadaEm' | 'vigenciaEm' | 'grauRiscoMin' | 'funcionariosMin'> & {
  oQueFazer?: string; linkOficial?: string; publicadaEm?: string; vigenciaEm?: string; grauRiscoMin?: number; funcionariosMin?: number;
};
export const normas = {
  avisos: () => chamar<AvisoNormaConsultoria[]>('GET', '/normas/avisos'),
  lido: (id: string) => chamar<{ ok: boolean }>('POST', `/normas/avisos/${id}/lido`),
  adminListar: () => chamar<(AvisoNorma & { _count: { lidos: number } })[]>('GET', '/admin/normas'),
  adminCriar: (d: NovoAvisoNorma) => chamar<AvisoNorma>('POST', '/admin/normas', d),
  adminAtualizar: (id: string, d: NovoAvisoNorma) => chamar<AvisoNorma>('PUT', `/admin/normas/${id}`, d),
  adminRemover: (id: string) => chamar<{ ok: boolean }>('DELETE', `/admin/normas/${id}`),
  adminPublicar: (id: string) => chamar<AvisoNorma>('POST', `/admin/normas/${id}/publicar`),
  adminDescartar: (id: string) => chamar<{ ok: boolean }>('POST', `/admin/normas/${id}/descartar`),
  adminBusca: () => chamar<{ ultima: BuscaNormas | null; iaLigada: boolean }>('GET', '/admin/normas/busca'),
  adminBuscarAgora: () => chamar<BuscaNormas>('POST', '/admin/normas/busca'),
};

export const avisosEmail = {
  previa: () => chamar<{ avisosEmail: boolean; emailLigado: boolean; html: string }>('GET', '/avisos/previa'),
  preferencia: (avisosEmail: boolean) => chamar<{ avisosEmail: boolean }>('PUT', '/avisos/preferencia', { avisosEmail }),
};

export type TipoRelato = 'QUASE_ACIDENTE' | 'CONDICAO_INSEGURA' | 'ATO_INSEGURO' | 'SUGESTAO' | 'DENUNCIA';
export const TIPOS_RELATO: Record<TipoRelato, string> = { QUASE_ACIDENTE: 'Quase acidente', CONDICAO_INSEGURA: 'Algo perigoso no local', ATO_INSEGURO: 'Alguém fazendo algo arriscado', SUGESTAO: 'Ideia para melhorar', DENUNCIA: 'Denúncia de assédio ou abuso' };
export type PerigoIa = { descricao: string; nr: string | null; tipo: string; probabilidade: number; severidade: number; acoes: string[] };
export type AnaliseFotoIa = { resumo: string; imagemUtil: boolean; perigos: PerigoIa[]; boasPraticas: string[] };
export type Relato = {
  id: string; numero: number; tipo: TipoRelato; descricao: string; local: string | null; nome: string | null;
  status: SituacaoRelato; resposta: string | null; analiseIa: AnaliseFotoIa | null; criadoEm: string; temFoto: boolean; acoes: boolean;
  protocolo: string | null; responsavel: string | null; prazo: string | null; classificacao: 'BAIXA' | 'MEDIA' | 'ALTA' | null; concluidoEm: string | null; atualizadoEm: string | null;
  tratativas: TratativaRelato[];
};
export type SituacaoRelato = 'NOVO' | 'EM_ANALISE' | 'EM_TRATAMENTO' | 'AGUARDANDO' | 'ENCERRADO' | 'ARQUIVADO';
export const NOME_SITUACAO_RELATO: Record<SituacaoRelato, string> = { NOVO: 'Recebido', EM_ANALISE: 'Em análise', EM_TRATAMENTO: 'Em tratamento', AGUARDANDO: 'Aguardando informações', ENCERRADO: 'Concluído', ARQUIVADO: 'Arquivado' };
export type TratativaRelato = { id: string; texto: string; paraAutor: boolean; status: string | null; autorNome: string; criadoEm: string };
export type AcompanhamentoRelato = { protocolo: string; empresa: string; tipo: TipoRelato; situacao: SituacaoRelato; nomeSituacao: string; recebidoEm: string; atualizadoEm: string; concluidoEm: string | null; prazo: string | null; mensagens: { texto: string; em: string }[] };
export type Prioridade = 'ALTA' | 'MEDIA' | 'BAIXA';
export type Esforco = 'RAPIDO' | 'MEDIO' | 'DEMORADO';
export type AcaoCorretiva = {
  id: string; origem: string; origemId: string | null; origemTexto: string | null; descricao: string; local: string | null; responsavel: string | null; responsavelEmail?: string | null;
  prazo: string | null; prioridade: Prioridade; esforco: Esforco; status: 'ABERTA' | 'ANDAMENTO' | 'FEITA'; feitaEm: string | null; feitaPor: string | null;
  observacao: string | null; temEvidencia: boolean; criadoEm: string; somenteLeitura: boolean;
  tema: string | null; hierarquia: Hierarquia | null; riscoId: string | null; nivelAntes: string | null; nivelDepois: string | null; eficaz: boolean | null; verificadaEm: string | null;
  risco: { agente: string; ghe: string; severidade: string; probabilidade: string } | null;
};
// Hierarquia de controle da NR-01: primeiro eliminar o perigo, por último o EPI.
export type Hierarquia = 'ELIMINAR' | 'SUBSTITUIR' | 'EPC' | 'ADMINISTRATIVA' | 'EPI';
export type NovaAcao = { descricao: string; local?: string; responsavel?: string; responsavelEmail?: string; prazo?: string; prioridade?: Prioridade; esforco?: Esforco; origem?: string; origemId?: string; origemTexto?: string; hierarquia?: Hierarquia; riscoId?: string };
export type CategoriaCausa = 'METODO' | 'MAQUINA' | 'MATERIAL' | 'PESSOAS' | 'AMBIENTE' | 'GESTAO';
export const CATEGORIAS_CAUSA: Record<CategoriaCausa, string> = { METODO: 'Método (como o trabalho é feito)', MAQUINA: 'Máquina ou equipamento', MATERIAL: 'Material', PESSOAS: 'Pessoas (treino, cansaço, pressa)', AMBIENTE: 'Ambiente (piso, luz, calor)', GESTAO: 'Gestão (regras, supervisão)' };
export type Investigacao = { id: string; catId: string | null; relatoId: string | null; titulo: string; dataOcorrencia: string; local: string; descricao: string; equipe: string; porques: string[]; causas: { categoria: CategoriaCausa; texto: string }[]; conclusao: string | null; criadoEm: string };
export type NovaInvestigacao = Omit<Investigacao, 'id' | 'criadoEm' | 'catId' | 'relatoId' | 'conclusao'> & { catId?: string; relatoId?: string; conclusao?: string; medidas: { descricao: string; responsavel?: string; prazo?: string; prioridade?: Prioridade }[] };
export type InvestigacaoIa = { porques: string[]; causas: { categoria: CategoriaCausa; texto: string }[]; medidas: { descricao: string; prioridade: Prioridade }[]; observacao: string | null };

const comFoto = (campos: Record<string, string | undefined>, foto?: Blob | null) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(campos)) if (v !== undefined && v !== '') f.append(k, v);
  if (foto) f.append('foto', foto, 'foto.jpg');
  return f;
};

export const prevencao = {
  qr: (e: string) => chamar<{ link: string; qr: string }>('GET', `/empresas/${e}/relatos/qr`),
  novoQr: (e: string) => chamar<{ link: string; qr: string }>('POST', `/empresas/${e}/relatos/qr/novo`),
  cartaz: (e: string) => baixarPdf(`/empresas/${e}/relatos/cartaz`, 'cartaz'),
  relatos: (e: string) => chamar<Relato[]>('GET', `/empresas/${e}/relatos`),
  fotoRelato: (e: string, id: string) => imagemProtegida(`/empresas/${e}/relatos/${id}/foto`),
  tratar: (e: string, id: string, d: { status: Relato['status']; resposta?: string; responsavel?: string | null; prazo?: string | null; classificacao?: string | null }) => chamar<Relato>('PUT', `/empresas/${e}/relatos/${id}`, d),
  tratativa: (e: string, id: string, d: { texto: string; paraAutor: boolean }) => chamar<TratativaRelato>('POST', `/empresas/${e}/relatos/${id}/tratativas`, d),
  removerTratativa: (e: string, id: string, tid: string) => chamar<{ ok: boolean }>('DELETE', `/empresas/${e}/relatos/${id}/tratativas/${tid}`),
  analisarRelato: (e: string, id: string) => chamar<AnaliseFotoIa>('POST', `/empresas/${e}/relatos/${id}/ia`),
  acoes: (e: string) => chamar<AcaoCorretiva[]>('GET', `/empresas/${e}/acoes`),
  criarAcao: (e: string, d: NovaAcao) => chamar<AcaoCorretiva>('POST', `/empresas/${e}/acoes`, d),
  atualizarAcao: (e: string, id: string, d: Partial<Pick<AcaoCorretiva, 'descricao' | 'responsavel' | 'responsavelEmail' | 'prazo' | 'prioridade' | 'esforco' | 'status' | 'observacao' | 'hierarquia'>>) => chamar<AcaoCorretiva>('PUT', `/empresas/${e}/acoes/${id}`, d),
  removerAcao: (e: string, id: string) => chamar<{ ok: boolean }>('DELETE', `/empresas/${e}/acoes/${id}`),
  eficacia: (e: string, id: string, d: { severidade: string; probabilidade: string; observacao?: string; atualizarRisco?: boolean; novaAcaoSeIneficaz?: boolean }) => chamar<AcaoCorretiva>('PUT', `/empresas/${e}/acoes/${id}/eficacia`, d),
  acoesDosRiscos: (e: string) => chamar<{ criadas: number }>('POST', `/empresas/${e}/acoes/dos-riscos`),
  evidencia: (e: string, id: string, foto: Blob) => chamar<{ ok: boolean }>('POST', `/empresas/${e}/acoes/${id}/evidencia`, comFoto({}, foto)),
  verEvidencia: (e: string, id: string) => imagemProtegida(`/empresas/${e}/acoes/${id}/evidencia`),
  acoesDaInspecao: (e: string, inspecaoId: string) => chamar<{ criadas: number }>('POST', `/empresas/${e}/acoes/da-inspecao/${inspecaoId}`),
  pdfPlano: (e: string) => baixarPdf(`/empresas/${e}/acoes/pdf`, 'plano de ação'),
  investigacoes: (e: string) => chamar<Investigacao[]>('GET', `/empresas/${e}/investigacoes`),
  criarInvestigacao: (e: string, d: NovaInvestigacao) => chamar<Investigacao>('POST', `/empresas/${e}/investigacoes`, d),
  removerInvestigacao: (e: string, id: string) => chamar<{ ok: boolean }>('DELETE', `/empresas/${e}/investigacoes/${id}`),
  pdfInvestigacao: (e: string, id: string) => baixarPdf(`/empresas/${e}/investigacoes/${id}/pdf`, 'relatório da investigação'),
};

export const relatoPublico = {
  dados: (token: string) => chamar<{ empresa: string; consultoria: string; setores: string[] }>('GET', `/relato/${token}`),
  enviar: (token: string, d: { tipo: TipoRelato; descricao: string; local?: string; nome?: string }, foto?: Blob | null) =>
    chamar<{ ok: boolean; numero: number; protocolo: string | null }>('POST', `/relato/${token}`, comFoto(d, foto)),
  acompanhar: (protocolo: string) => chamar<AcompanhamentoRelato>('GET', `/relato/acompanhar/${encodeURIComponent(protocolo.trim())}`),
};

export type AprIa = { etapas: EtapaApr[]; permissoes: string[]; observacao: string | null };
export const ia = {
  status: () => chamar<{ ligada: boolean }>('GET', '/ia/status'),
  foto: (e: string, foto: Blob, contexto?: string) => chamar<AnaliseFotoIa>('POST', `/empresas/${e}/ia/foto`, comFoto({ contexto }, foto)),
  apr: (e: string, atividade: string, local?: string, foto?: Blob | null) => chamar<AprIa>('POST', `/empresas/${e}/ia/apr`, comFoto({ atividade, local }, foto)),
  investigacao: (e: string, descricao: string) => chamar<InvestigacaoIa>('POST', `/empresas/${e}/ia/investigacao`, { descricao }),
};

export type SituacaoVotacao = {
  inicio: string | null; fim: string | null; apuradaEm: string | null; estado: 'NAO_ABERTA' | 'AGENDADA' | 'ABERTA' | 'ENCERRADA' | 'APURADA';
  total: number; votaram: number; eleitores: { nome: string; cargo: string; codigo: string; link: string; votou: boolean }[];
  resultado: { candidatos: { nome: string; votos: number }[]; brancos: number; nulos: number } | null;
};
const rotaVotacao = (e: string, eleicaoId: string) => `/empresas/${e}/cipa/eleicoes/${eleicaoId}/votacao`;
export const votacaoCipa = {
  situacao: (e: string, id: string) => chamar<SituacaoVotacao>('GET', rotaVotacao(e, id)),
  abrir: (e: string, id: string, d: { inicio: string; fim: string }) => chamar<SituacaoVotacao>('POST', rotaVotacao(e, id), d),
  encerrar: (e: string, id: string) => chamar<SituacaoVotacao>('POST', `${rotaVotacao(e, id)}/encerrar`),
  apurar: (e: string, id: string) => chamar<SituacaoVotacao>('POST', `${rotaVotacao(e, id)}/apurar`),
  tirinhas: (e: string, id: string) => baixarPdf(`${rotaVotacao(e, id)}/tirinhas`, 'códigos de votação'),
};
export type Cedula = { empresa: string; primeiroNome: string; inicio: string | null; fim: string | null; votou: boolean; aberta: boolean; pedeCpf: boolean; candidatos: { id: string; nome: string; cargo: string }[] };
export const votoPublico = {
  cedula: (codigo: string) => chamar<Cedula>('GET', `/cipa-voto/${codigo}`),
  votar: (codigo: string, d: { escolha: string; cpfInicio?: string }) => chamar<{ ok: boolean }>('POST', `/cipa-voto/${codigo}`, d),
};

export type TreinamentoSugerido = { norma: string; modelo: string; motivo: string; onde: string[]; total: number; pendentes: { id: string; nome: string; cargo: string }[] };
export const treinamentosSugeridos = (e: string) => chamar<TreinamentoSugerido[]>('GET', `/empresas/${e}/treinamentos/sugeridos`);

export type LinkPortal = { id: string; nome: string; cargo: string; temCpf: boolean; link: string | null };
export const portal = {
  links: (e: string) => chamar<LinkPortal[]>('GET', `/empresas/${e}/portal`),
  gerar: (e: string) => chamar<LinkPortal[]>('POST', `/empresas/${e}/portal/gerar`),
  novo: (e: string, colaboradorId: string) => chamar<{ link: string }>('POST', `/empresas/${e}/portal/${colaboradorId}/novo`),
};
export type MeuEspaco = {
  nome: string; cargo: string; empresa: string; consultoria: string;
  asos: { tipo: string; dataExame: string; resultado: string; proximoExame: string | null }[];
  epis: { epi: string; ca: string; quantidade: number; dataEntrega: string }[];
  treinamentos: { nome: string; norma: string | null; cargaHoraria: number; concluidoEm: string; validade: string | null; vencido: boolean; certificado: string }[];
  assinar: { titulo: string; papel: string; link: string }[];
  votar: string | null; relato: string | null;
};
export const meuEspaco = {
  abrir: (token: string) => chamar<{ primeiroNome: string; empresa: string }>('GET', `/portal/${token}`),
  entrar: (token: string, cpf: string) => chamar<MeuEspaco>('POST', `/portal/${token}`, { cpf }),
};

// Meu plano: plano da consultoria, empresas usadas e pedido de troca (o dono da plataforma confirma no painel ADM).
export type MeuPlano = {
  plano: string; nomePlano: string; limiteEmpresas: number | null; empresas: number; acessoTotal: boolean;
  pedidoPlano: string | null; pedidoPlanoEm: string | null;
  planoDesde?: string | null; planoPagoAte?: string | null; criadaEm?: string;
  situacao?: SituacaoPlano; consultaDesde?: string | null;
  emTeste?: boolean; testeAte?: string | null; recursos?: string[];
  limites?: { funcionarios: number | null; psicossocialMes: number | null; equipe: number | null } | null;
  // Mais empresas do que o plano permite: as ativas (as outras ficam só para consulta) e quando dá para trocar.
  ativas?: { acima: boolean; ids: string[]; escolhidas: boolean; proximaTroca: string | null };
};
export type SituacaoPlano = 'EM_DIA' | 'TOLERANCIA' | 'CONSULTA';
export type RecursosPlano = {
  codigo: string; nome: string; emTeste: boolean; testeAte: string | null; recursos: string[]; limites: MeuPlano['limites'];
  situacao?: SituacaoPlano; pagoAte?: string | null; consultaDesde?: string | null;
  foraDoPlano?: string[]; // empresas só para consulta porque passaram do limite do plano
};
export type FormaPagamento = 'CARTAO' | 'PIX' | 'BOLETO';
export type PagamentoPlano = {
  ligado: boolean; teste: boolean; toleranciaDias: number;
  assinatura: { plano: string | null; forma: FormaPagamento | null; status: 'AGUARDANDO' | 'ATIVA' | 'ATRASADA' | 'CANCELADA' | null; pixAutomatico: boolean } | null;
  faturaAberta: { link: string; valorCentavos: number; vencimento: string; status: string } | null;
  historico: { id: string; plano: string; valorCentavos: number; forma: string | null; vencimento: string; status: string; pagoEm: string | null; linkFatura: string | null }[];
};
export type PessoaEquipe = { id: string; nome: string; email: string; createdAt: string; ultimoAcesso: string | null; dono: boolean };
export const equipe = {
  listar: () => chamar<{ pessoas: PessoaEquipe[]; limite: number | null; eu: string; souDono: boolean }>('GET', '/equipe'),
  mudarFuncao: (id: string, dono: boolean) => chamar<{ ok: true }>('PUT', `/equipe/${id}/dono`, { dono }),
  convidar: (dados: { nome: string; email: string }) => chamar<{ id: string; nome: string } & LinkSenha>('POST', '/equipe', dados),
  remover: (id: string) => chamar<{ ok: true }>('DELETE', `/equipe/${id}`),
};
export const meuPlano = {
  recursos: () => chamar<RecursosPlano>('GET', '/meu-plano/recursos'),
  ver: () => chamar<MeuPlano>('GET', '/meu-plano'),
  pedir: (plano: string) => chamar<MeuPlano>('POST', '/meu-plano/pedido', { plano }),
  escolherAtivas: (ids: string[]) => chamar<MeuPlano>('PUT', '/meu-plano/empresas-ativas', { ids }),
  pagamento: () => chamar<PagamentoPlano>('GET', '/meu-plano/pagamento'),
  assinar: (dados: { plano: string; forma: FormaPagamento; cpfCnpj: string }) =>
    chamar<{ link: string | null; vencimento: string; emDia: boolean }>('POST', '/meu-plano/pagamento/assinar', dados),
  cancelarAssinatura: () => chamar<PagamentoPlano>('POST', '/meu-plano/pagamento/cancelar'),
};

// ---------- Resumo de emissões, perfil e integrações ----------
export type Emissoes = {
  total: number; noMes: number; porTipo: { nome: string; quantidade: number }[];
  ultimas: { id: string; titulo: string; tipo: string; categoria: string; versao: number; criadoEm: string; criadoPorNome: string }[];
};
export const buscarEmissoes = (empresaId: string) => chamar<Emissoes>('GET', `/empresas/${empresaId}/painel/emissoes`);

export type MinhaConta = {
  nome: string; email: string; papel: 'CONSULTORIA' | 'EMPRESA'; criadoEm: string; adminPlataforma: boolean; empresa: string | null;
  dono: boolean; doisFatores: boolean; emailLigado: boolean;
  consultoria: { nome: string; cnpj: string | null; cidade: string | null; plano: string | null; logo: string | null };
};
export type Integracoes = {
  ia: { ligada: boolean };
  email: { ligado: boolean; dominioProprio: boolean; avisosEmail: boolean };
  certificado: { titular: string; validoAte: string; valido: boolean } | null;
  armazenamentoNuvem: boolean; pix: boolean;
  uso: { colaboradores: number; terceiros: number; relatos: number };
};
export const conta = {
  ver: () => chamar<MinhaConta>('GET', '/conta'),
  salvar: (d: { nome?: string; email?: string; nomeConsultoria?: string; cnpj?: string; cidade?: string }) => chamar<MinhaConta>('PUT', '/conta', d),
  trocarSenha: (atual: string, nova: string) => chamar<{ ok: boolean } & Acesso>('PUT', '/conta/senha', { atual, nova }),
  doisFatores: (ligar: boolean, senha: string) => chamar<{ ok: boolean; doisFatores: boolean }>('PUT', '/conta/dois-fatores', { ligar, senha }),
  atalhos: () => chamar<{ atalhos: string[] }>('GET', '/conta/atalhos'),
  salvarAtalhos: (atalhos: string[]) => chamar<{ atalhos: string[] }>('PUT', '/conta/atalhos', { atalhos }),
  enviarLogo: (arq: File) => { const f = new FormData(); f.append('arquivo', arq); return chamar<unknown>('PUT', '/consultoria/logo', f); },
  integracoes: () => chamar<Integracoes>('GET', '/integracoes'),
};

// API aberta (folha, ERP, RH): a chave inteira só volta ao criar.
export type ChaveApi = { id: string; nome: string; prefixo: string; ultimoUso: string | null; createdAt: string };
export const chavesApi = {
  listar: () => chamar<ChaveApi[]>('GET', '/conta/chaves-api'),
  criar: (nome: string) => chamar<ChaveApi & { chave: string }>('POST', '/conta/chaves-api', { nome }),
  excluir: (id: string) => chamar<{ ok: boolean }>('DELETE', `/conta/chaves-api/${id}`),
};

// Conferência entre documentos: o que não bate entre PGR, PCMSO, LTCAT, treinamentos, EPI, ASO e eSocial.
export type GravidadeConferencia = 'ALTA' | 'MEDIA' | 'BAIXA';
export type ItemConferencia = { id: string; grupo: string; gravidade: GravidadeConferencia; titulo: string; detalhe: string; onde: string[]; corrigir: string; link: string };
export type Conferencia = {
  nota: number; faixa: string; conferidoEm: string; itens: ItemConferencia[]; semDados: boolean;
  revisao: { ultimoPgr: string | null; venceEm: string | null; motivos: { texto: string; detalhe: string; base: string }[] };
};
export const conferirDocumentos = (empresaId: string) => chamar<Conferencia>('GET', `/empresas/${empresaId}/conferencia`);

// Pasta da fiscalização: o que o auditor costuma pedir, conferido, e os documentos já emitidos num PDF só.
export type SituacaoFiscalizacao = 'OK' | 'ATENCAO' | 'FALTA' | 'NAO_SE_APLICA';
export type ItemFiscalizacao = { id: string; titulo: string; norma: string; situacao: SituacaoFiscalizacao; detalhe: string; link: string };
export type Fiscalizacao = { empresa: string; itens: ItemFiscalizacao[]; prontos: number; total: number };
export const conferirFiscalizacao = (empresaId: string) => chamar<Fiscalizacao>('GET', `/empresas/${empresaId}/fiscalizacao`);
export const gerarPastaFiscalizacao = (empresaId: string) => baixarPdf(`/empresas/${empresaId}/fiscalizacao/pasta`, 'pasta da fiscalização');

// Excluir documentos lançados errado (só a consultoria). Cada tela pergunta antes de apagar.
type Ok = { ok: boolean };
export const excluir = {
  apr: (e: string, id: string) => chamar<Ok>('DELETE', `/empresas/${e}/aprs/${id}`),
  permissao: (e: string, id: string) => chamar<Ok>('DELETE', `/empresas/${e}/permissoes/${id}`),
  dds: (e: string, id: string) => chamar<Ok>('DELETE', `/empresas/${e}/dds/${id}`),
  inspecao: (e: string, id: string) => chamar<Ok>('DELETE', `/empresas/${e}/inspecoes/${id}`),
  turma: (e: string, id: string) => chamar<Ok>('DELETE', `/empresas/${e}/turmas/${id}`),
  aet: (e: string, id: string) => chamar<Ok>('DELETE', `/empresas/${e}/aets/${id}`),
  cat: (e: string, id: string) => chamar<Ok>('DELETE', `/empresas/${e}/cats/${id}`),
  aso: (e: string, c: string, id: string) => chamar<Ok>('DELETE', `/empresas/${e}/colaboradores/${c}/asos/${id}`),
  entregaEpi: (e: string, c: string, id: string) => chamar<Ok>('DELETE', `/empresas/${e}/colaboradores/${c}/epis/${id}`),
  eleicaoCipa: (e: string, id: string) => chamar<Ok>('DELETE', `/empresas/${e}/cipa/eleicoes/${id}`),
  psicossocial: (e: string, id: string) => chamar<Ok>('DELETE', `/empresas/${e}/psicossocial/${id}`),
  proposta: (id: string) => chamar<Ok>('DELETE', `/comercial/propostas/${id}`),
  contrato: (id: string) => chamar<Ok>('DELETE', `/comercial/contratos/${id}`),
  servico: (id: string) => chamar<Ok>('DELETE', `/comercial/servicos/${id}`),
  cobranca: (id: string) => chamar<Ok>('DELETE', `/comercial/cobrancas/${id}`),
  colaborador: (e: string, id: string) => chamar<Ok>('DELETE', `/empresas/${e}/colaboradores/${id}`),
  oQueSaiColaborador: (e: string, id: string) => chamar<{ nome: string; saiu: boolean; itens: string[]; noEsocial: number }>('GET', `/empresas/${e}/colaboradores/${id}/exclusao`),
  exameGhe: (e: string, gheId: string, id: string) => chamar<Ok>('DELETE', `/empresas/${e}/ghes/${gheId}/exames/${id}`),
  riscoGhe: (e: string, gheId: string, id: string) => chamar<Ok>('DELETE', `/empresas/${e}/ghes/${gheId}/riscos/${id}`),
  emissao: (e: string, id: string) => chamar<Ok>('DELETE', `/empresas/${e}/emissoes/${id}`),
  itemEstoque: (e: string, id: string) => chamar<Ok>('DELETE', `/empresas/${e}/estoque-epi/${id}`),
  relato: (e: string, id: string) => chamar<Ok>('DELETE', `/empresas/${e}/relatos/${id}`),
};

// Versões emitidas dos programas e laudos (o histórico de revisões que sai no PDF).
export type Emissao = { id: string; tipo: string; nome: string; versao: number; geradoEm: string; vencimento: string | null; mudancas: string | null };
export const listarEmissoes = (e: string) => chamar<Emissao[]>('GET', `/empresas/${e}/emissoes`);

// Fotos de CAT, investigação e PT ficam no Arquivo da empresa (pasta "Fotos"), com um título que diz de onde vieram.
export async function guardarFotos(empresaId: string, fotos: Blob[], titulo: string, descricao?: string) {
  let n = 0;
  for (const foto of fotos) {
    n += 1;
    const nome = `${titulo.replace(/[^\p{L}\p{N} -]/gu, '').trim().replace(/\s+/g, '-')}${fotos.length > 1 ? `-${n}` : ''}.jpg`;
    await arquivo.enviar(empresaId, new File([foto], nome, { type: 'image/jpeg' }), { titulo: fotos.length > 1 ? `${titulo} (${n})` : titulo, categoria: 'Fotos', descricao });
  }
}

// Foto própria da consultoria num slide do material de treinamento (uma por slide).
export type FotoMaterial = { id: string; slide: number; legenda: string | null; imagem: string };
export const fotosMaterial = {
  listar: (material: string) => chamar<FotoMaterial[]>('GET', `/material-fotos/${encodeURIComponent(material)}`),
  salvar: (material: string, slide: number, arquivo: Blob, legenda: string) => {
    const f = new FormData();
    f.append('arquivo', arquivo, 'foto.jpg');
    f.append('legenda', legenda);
    return chamar<{ id: string }>('PUT', `/material-fotos/${encodeURIComponent(material)}/${slide}`, f);
  },
  excluir: (material: string, slide: number) => chamar<{ ok: boolean }>('DELETE', `/material-fotos/${encodeURIComponent(material)}/${slide}`),
};

// Biblioteca de imagens dos treinamentos (da plataforma). Clientes leem só as aprovadas; o ADM importa e revisa.
export type ImagemBiblioteca = { id: string; material: string; slide: number; situacao: 'em-revisao' | 'aprovada' | 'recusada'; legenda: string | null; nomeOriginal: string; criadoEm: string; imagem: string };
export const bibliotecaImagens = {
  aprovadas: (material: string) => chamar<ImagemBiblioteca[]>('GET', `/biblioteca-imagens/aprovadas/${encodeURIComponent(material)}`),
  revisao: (material?: string) => chamar<ImagemBiblioteca[]>('GET', `/biblioteca-imagens/revisao${material ? `?material=${encodeURIComponent(material)}` : ''}`),
  resumo: () => chamar<{ material: string; situacao: string; total: number }[]>('GET', '/biblioteca-imagens/resumo'),
  importar: (material: string, slide: number, arquivo: Blob, nome: string) => {
    const f = new FormData();
    f.append('arquivo', arquivo, `${material}-s${slide}.webp`);
    f.append('nome', nome);
    return chamar<{ id: string }>('PUT', `/biblioteca-imagens/${encodeURIComponent(material)}/${slide}`, f);
  },
  aprovar: (id: string, legenda?: string) => chamar<{ ok: boolean }>('POST', `/biblioteca-imagens/${encodeURIComponent(id)}/aprovar`, { legenda }),
  recusar: (id: string) => chamar<{ ok: boolean }>('POST', `/biblioteca-imagens/${encodeURIComponent(id)}/recusar`, {}),
  mudarSlide: (id: string, material: string, slide: number) => chamar<{ ok: boolean }>('POST', `/biblioteca-imagens/${encodeURIComponent(id)}/slide`, { material, slide }),
  excluir: (id: string) => chamar<{ ok: boolean }>('DELETE', `/biblioteca-imagens/${encodeURIComponent(id)}`),
};

// Carteirinha digital do colaborador (cadastro + treinamentos). O QR abre /carteirinha/<código>, sem CPF nem dados de saúde.
export type SituacaoCapacitacao = 'VIGENTE' | 'VENCENDO' | 'VENCIDO' | 'SEM_VALIDADE';
export type Capacitacao = { nome: string; norma: string | null; realizadoEm: string; validade: string | null; situacao: SituacaoCapacitacao };
export type Carteirinha = {
  ativa: boolean; link: string | null; emitidaEm: string | null; mostrarFoto: boolean; temFoto: boolean; desligado: boolean;
  nome: string; cargo: string; matricula: string | null; empresa: string; capacitacoes: Capacitacao[];
};
export type CarteirinhaPublica = {
  nome: string; cargo: string; matricula: string | null; empresa: string; exemplo: boolean; desligado: boolean;
  emitidaEm: string | null; consultadoEm: string; foto: string | null; capacitacoes: Capacitacao[];
};
export const carteirinha = {
  ver: (empresaId: string, colaboradorId: string) => chamar<Carteirinha>('GET', `${rotaColaborador(empresaId, colaboradorId)}/carteirinha`),
  emitir: (empresaId: string, colaboradorId: string) => chamar<Carteirinha>('POST', `${rotaColaborador(empresaId, colaboradorId)}/carteirinha`),
  cancelar: (empresaId: string, colaboradorId: string) => chamar<Carteirinha>('DELETE', `${rotaColaborador(empresaId, colaboradorId)}/carteirinha`),
  foto: (empresaId: string, colaboradorId: string, mostrar: boolean) => chamar<Carteirinha>('PUT', `${rotaColaborador(empresaId, colaboradorId)}/carteirinha/foto`, { mostrar }),
  pdf: (empresaId: string, colaboradorId: string) => baixarPdf(`${rotaColaborador(empresaId, colaboradorId)}/carteirinha/pdf`, 'carteirinha'),
  consultar: (token: string) => chamar<CarteirinhaPublica>('GET', `/carteirinha/${token}`),
};

// Diário de Campo SST: relatório do dia montado com os registros que já estão no sistema.
export type ParteDiario = 'DDS' | 'APR' | 'PT' | 'INSPECAO' | 'DESVIOS' | 'EPI' | 'TREINAMENTO' | 'ACOES' | 'PENDENCIAS';
export type RegistroDiario = { quando: string | null; titulo: string; local: string | null; quem: string; detalhe: string | null };
export type ColetaDiario = {
  inicio: string; fim: string; umDia: boolean;
  contagem: { dds: number; pessoasDds: number; aprs: number; pts: number; inspecoes: number; desvios: number; epis: number; pessoasEpi: number; treinamentos: number; pessoasTreinadas: number; acoesAbertas: number; acoesFeitas: number; pendencias: number };
  registros: {
    dds: RegistroDiario[]; aprs: RegistroDiario[]; pts: RegistroDiario[]; inspecoes: RegistroDiario[]; treinamentos: RegistroDiario[];
    desvios: { inspecao: string; local: string; data: string; item: string; observacao: string | null }[];
    epis: { epi: string; ca: string; quantidade: number; pessoas: number; nomes: string[] }[];
    acoesAbertas: { descricao: string; local: string | null; responsavel: string | null; prazo: string | null; origem: string | null }[];
    acoesFeitas: { descricao: string; local: string | null; feitaEm: string | null; feitaPor: string | null }[];
    pendencias: { descricao: string; responsavel: string | null; prazo: string | null; atrasada: boolean }[];
  };
  fotosDisponiveis: { inspecaoId: string; n: number; legenda: string; titulo: string }[];
  sugestaoEfetivo: number | null;
  acoesDeRelatoFora: number;
};
export type FotoDiarioTela = { origem: 'DIARIO'; n: number; legenda: string } | { origem: 'INSPECAO'; inspecaoId: string; n: number; legenda: string };
export type DiarioCampo = {
  id: string; data: string; dataFim: string | null; local: string | null; responsavel: string; soDoResponsavel: boolean; incluir: ParteDiario[];
  complementos: Record<string, string>; fotos: FotoDiarioTela[]; versao: number; emitidoEm: string | null; pendentesNaEmissao: number | null; atualizadoEm: string;
};
export type ItemDiario = { id: string; data: string; dataFim: string | null; local: string | null; responsavel: string; versao: number; emitidoEm: string | null; atualizadoEm: string };
export type DadosDiario = Pick<DiarioCampo, 'data' | 'dataFim' | 'local' | 'responsavel' | 'soDoResponsavel' | 'incluir' | 'complementos'> & { fotos: FotoDiarioTela[] };
const rotaDiario = (e: string) => `/empresas/${e}/diario-campo`;
export const diarioCampo = {
  listar: (e: string, f: { de?: string; ate?: string; responsavel?: string } = {}) => chamar<ItemDiario[]>('GET', `${rotaDiario(e)}?${new URLSearchParams(Object.entries(f).filter(([, v]) => v) as [string, string][])}`),
  coletar: (e: string, f: { data: string; dataFim?: string | null; local?: string | null; responsavel?: string; so?: boolean }) =>
    chamar<ColetaDiario>('GET', `${rotaDiario(e)}/coletar?${new URLSearchParams({ data: f.data, ...(f.dataFim ? { dataFim: f.dataFim } : {}), ...(f.local ? { local: f.local } : {}), ...(f.responsavel ? { responsavel: f.responsavel } : {}), ...(f.so ? { so: '1' } : {}) })}`),
  ver: (e: string, id: string) => chamar<DiarioCampo>('GET', `${rotaDiario(e)}/${id}`),
  criar: (e: string, d: DadosDiario) => chamar<DiarioCampo>('POST', rotaDiario(e), d),
  salvar: (e: string, id: string, d: DadosDiario) => chamar<DiarioCampo>('PUT', `${rotaDiario(e)}/${id}`, d),
  excluir: (e: string, id: string) => chamar<{ ok: boolean }>('DELETE', `${rotaDiario(e)}/${id}`),
  enviarFotos: (e: string, id: string, fotos: Blob[]) => { const f = new FormData(); fotos.forEach((x, n) => f.append('fotos', x, `foto-${n + 1}.jpg`)); return chamar<DiarioCampo>('POST', `${rotaDiario(e)}/${id}/fotos`, f); },
  foto: (e: string, id: string, n: number) => imagemProtegida(`${rotaDiario(e)}/${id}/fotos/${n}`),
  removerFoto: (e: string, id: string, n: number) => chamar<DiarioCampo>('DELETE', `${rotaDiario(e)}/${id}/fotos/${n}`),
  pdf: (e: string, id: string, pendentes: number) => baixarPdf(`${rotaDiario(e)}/${id}/pdf${pendentes ? `?pendentes=${pendentes}` : ''}`, 'Diário de Campo'),
};
