// Assistente de implantação: os 10 passos para deixar uma empresa pronta para os documentos.
// Só mostra onde a pessoa está. Nunca trava nada: dá para gerar documento com passo pendente,
// e a pessoa pode marcar "Não se aplica" (ex.: quem só faz o PGR não precisa de médico do PCMSO).
// Base: NR-01, 1.5.7 (inventário de riscos e plano de ação do PGR) e NR-07 (exames do PCMSO).
import { lerFuncoes } from './ghe-ambiente';

export type SituacaoPasso = 'CONCLUIDO' | 'ANDAMENTO' | 'PENDENTE' | 'NAO_SE_APLICA';

export type PassoImplantacao = {
  id: string;
  numero: number;
  titulo: string;
  explicacao: string;
  situacao: SituacaoPasso;
  falta: string | null; // o que ainda falta, em uma frase
  rota: string; // "#aba" dentro do cadastro da empresa ou "/x" dentro da empresa
  norma: string;
  podeNaoAplicar: boolean;
  automatico?: boolean; // "Não se aplica" decidido pelo próprio sistema (ex.: quantidade digitada no GHE)
};

export const PASSOS_IMPLANTACAO = [
  'dados', 'responsaveis', 'colaboradores', 'setores-funcoes', 'ghe', 'riscos', 'medidas', 'exames', 'plano-acao', 'conferencia',
] as const;

export type DadosImplantacao = {
  empresa: {
    cnae: string | null; grauRisco: number | null; numFuncionarios: number; endereco: string | null;
    responsavelTecnicoNome: string | null; responsavelTecnicoRegistro: string | null;
    medicoPcmsoNome: string | null; medicoPcmsoCrm: string | null;
  };
  ghes: {
    setor: string | null; funcoes: unknown;
    riscos: { medidasControle: string | null; medidasEpc: string | null; medidasEpi: string | null }[];
    exames: number;
  }[];
  colaboradoresAtivos: number;
  colaboradoresSemGhe: number;
  acoes: number;
  pgrEmitido: boolean;
  naoSeAplica: string[];
};

const tem = (v: string | null | undefined) => !!v && !!v.trim();

// Parte feita de uma lista: todos = concluído; alguns = em andamento; nenhum = pendente.
function porParte(feitos: number, total: number): SituacaoPasso {
  if (total > 0 && feitos === total) return 'CONCLUIDO';
  return feitos > 0 ? 'ANDAMENTO' : 'PENDENTE';
}

export function passosImplantacao(d: DadosImplantacao): PassoImplantacao[] {
  const e = d.empresa;
  const ghes = d.ghes;
  const riscos = ghes.flatMap((g) => g.riscos);
  const funcoesPorGhe = ghes.map((g) => lerFuncoes(g.funcoes));
  // Com a quantidade digitada por função em todos os GHEs, o cadastro individual não é exigido (NR-01, 1.5.7.3.2).
  const porQuantidade = ghes.length > 0 && funcoesPorGhe.every((f) => f.length > 0 && f.every((x) => x.quantidade != null));

  const lista: Omit<PassoImplantacao, 'numero'>[] = [];

  const dadosOk = [tem(e.cnae), !!e.grauRisco, e.numFuncionarios > 0, tem(e.endereco)];
  const faltaDados = [!tem(e.cnae) && 'CNAE', !e.grauRisco && 'grau de risco', !(e.numFuncionarios > 0) && 'número de funcionários', !tem(e.endereco) && 'endereço'].filter(Boolean);
  lista.push({
    id: 'dados', titulo: 'Dados da empresa', explicacao: 'CNAE, grau de risco, número de funcionários e endereço.',
    situacao: porParte(dadosOk.filter(Boolean).length, dadosOk.length), falta: faltaDados.length ? `Falta: ${faltaDados.join(', ')}.` : null,
    rota: '#dados', norma: 'NR-04, Anexo I (grau de risco pelo CNAE)', podeNaoAplicar: false,
  });

  const resp = [tem(e.responsavelTecnicoNome) && tem(e.responsavelTecnicoRegistro), tem(e.medicoPcmsoNome) && tem(e.medicoPcmsoCrm)];
  lista.push({
    id: 'responsaveis', titulo: 'Responsáveis', explicacao: 'Responsável técnico com registro e médico do PCMSO.',
    situacao: porParte(resp.filter(Boolean).length, resp.length),
    falta: [!resp[0] && 'responsável técnico com registro', !resp[1] && 'médico do PCMSO com CRM'].filter(Boolean).join(' e ') || null,
    rota: '#dados', norma: 'NR-07, 7.3.2 (médico responsável pelo PCMSO)', podeNaoAplicar: true,
  });

  const colabFeitos = d.colaboradoresAtivos > 0 && d.colaboradoresSemGhe === 0;
  lista.push({
    id: 'colaboradores', titulo: 'Colaboradores', explicacao: 'Quem trabalha na empresa, cada um ligado a um GHE. Opcional se você digitou a quantidade por função no GHE.',
    situacao: porQuantidade && d.colaboradoresAtivos === 0 ? 'NAO_SE_APLICA' : colabFeitos ? 'CONCLUIDO' : d.colaboradoresAtivos > 0 ? 'ANDAMENTO' : 'PENDENTE',
    falta: d.colaboradoresAtivos === 0 ? 'Nenhum colaborador cadastrado.' : d.colaboradoresSemGhe ? `${d.colaboradoresSemGhe} sem GHE.` : null,
    rota: '/colaboradores', norma: 'NR-01, 1.5.7.3.2', podeNaoAplicar: true, automatico: porQuantidade && d.colaboradoresAtivos === 0,
  });

  const comSetorEFuncao = ghes.filter((g, i) => tem(g.setor) && funcoesPorGhe[i].length > 0).length;
  lista.push({
    id: 'setores-funcoes', titulo: 'Setores e funções', explicacao: 'Em cada GHE, o setor e as funções com o que cada uma faz.',
    situacao: porParte(comSetorEFuncao, ghes.length), falta: ghes.length && comSetorEFuncao < ghes.length ? `${ghes.length - comSetorEFuncao} GHE sem setor ou função.` : ghes.length ? null : 'Crie o primeiro GHE.',
    rota: '#ghes', norma: 'NR-01, 1.5.7.3.2, a e b', podeNaoAplicar: false,
  });

  lista.push({
    id: 'ghe', titulo: 'Grupos de exposição (GHE)', explicacao: 'Os grupos de trabalhadores expostos aos mesmos riscos.',
    situacao: ghes.length ? 'CONCLUIDO' : 'PENDENTE', falta: ghes.length ? null : 'Nenhum GHE criado.',
    rota: '#ghes', norma: 'NR-01, 1.5.7.3.2', podeNaoAplicar: false,
  });

  const comRisco = ghes.filter((g) => g.riscos.length > 0).length;
  lista.push({
    id: 'riscos', titulo: 'Perigos e riscos', explicacao: 'Os agentes, a fonte geradora e a avaliação de cada risco do GHE.',
    situacao: porParte(comRisco, ghes.length), falta: ghes.length && comRisco < ghes.length ? `${ghes.length - comRisco} GHE sem risco.` : null,
    rota: '#ghes', norma: 'NR-01, 1.5.4.4 e 1.5.7.3.2, c', podeNaoAplicar: false,
  });

  const comMedida = riscos.filter((r) => tem(r.medidasControle) || tem(r.medidasEpc) || tem(r.medidasEpi)).length;
  lista.push({
    id: 'medidas', titulo: 'Medidas de controle', explicacao: 'Para cada risco: o que elimina, a proteção coletiva (EPC) e o EPI.',
    situacao: porParte(comMedida, riscos.length), falta: riscos.length && comMedida < riscos.length ? `${riscos.length - comMedida} risco(s) sem medida.` : null,
    rota: '#ghes', norma: 'NR-01, 1.5.5.1.2 (hierarquia das medidas)', podeNaoAplicar: false,
  });

  const comExame = ghes.filter((g) => g.exames > 0).length;
  lista.push({
    id: 'exames', titulo: 'Exames (PCMSO)', explicacao: 'Os exames de cada GHE, puxados dos riscos.',
    situacao: porParte(comExame, ghes.length), falta: ghes.length && comExame < ghes.length ? `${ghes.length - comExame} GHE sem exame.` : null,
    rota: '#ghes', norma: 'NR-07, 7.5.6 e Anexos', podeNaoAplicar: true,
  });

  lista.push({
    id: 'plano-acao', titulo: 'Plano de ação', explicacao: 'O que fazer, quem faz e até quando, para os riscos que precisam de controle.',
    situacao: d.acoes > 0 ? 'CONCLUIDO' : 'PENDENTE', falta: d.acoes > 0 ? null : 'Nenhuma ação cadastrada.',
    rota: '/prevencao#acoes', norma: 'NR-01, 1.5.5.2', podeNaoAplicar: true,
  });

  lista.push({
    id: 'conferencia', titulo: 'Conferência e PGR', explicacao: 'Confira o que não bate entre os documentos e gere o PGR.',
    situacao: d.pgrEmitido ? 'CONCLUIDO' : 'PENDENTE', falta: d.pgrEmitido ? null : 'O PGR ainda não foi gerado.',
    rota: '/conferencia', norma: 'NR-01, 1.5.7.1', podeNaoAplicar: false,
  });

  return lista.map((p, i) => {
    const marcado = p.podeNaoAplicar && d.naoSeAplica.includes(p.id) && p.situacao !== 'CONCLUIDO';
    return { ...p, numero: i + 1, ...(marcado ? { situacao: 'NAO_SE_APLICA' as const, falta: null } : p.situacao === 'NAO_SE_APLICA' ? { falta: null } : {}) };
  });
}

// "4 de 10": conta concluídos e os que não se aplicam.
export const passosResolvidos = (p: PassoImplantacao[]) => p.filter((x) => x.situacao === 'CONCLUIDO' || x.situacao === 'NAO_SE_APLICA').length;
