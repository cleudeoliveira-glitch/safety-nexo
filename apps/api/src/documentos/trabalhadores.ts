import { lerFuncoes } from '../empresas/ghe-ambiente';

// Trabalhadores por função nos documentos (NR-01 1.5.7.3.2: GHE por setor e função; NR-07 7.5.6: PCMSO por função).
// O sistema escolhe sozinho, GHE por GHE:
// - com colaborador ativo ligado ao GHE: conta pelo cadastro;
// - sem ninguém ligado: vale a quantidade que a consultora escreveu em cada função do GHE (quem só elabora o documento).

type GheComFuncoes = { funcoes: unknown; _count: { colaboradores: number }; digitado?: boolean };

// Soma das quantidades digitadas nas funções do GHE.
export function quantidadeDigitada(ghe: { funcoes: unknown }): number {
  return lerFuncoes(ghe.funcoes).reduce((t, f) => t + (f.quantidade ?? 0), 0);
}

// GHE sem colaborador cadastrado passa a usar a soma digitada nas funções e fica marcado como "digitado".
// Assim PGR, PCMSO, LTCAT, laudos e mapa de risco usam o mesmo número sem mudar nada neles.
export function aplicarTrabalhadoresDigitados<G extends GheComFuncoes>(empresa: { ghes: G[] }): void {
  for (const g of empresa.ghes) {
    if (g._count.colaboradores || g.digitado) continue;
    g._count = { ...g._count, colaboradores: quantidadeDigitada(g) };
    g.digitado = true;
  }
}

// Depois de aplicarTrabalhadoresDigitados: true quando o número do GHE veio do que foi digitado.
export const ehDigitado = (g: object) => !!(g as { digitado?: boolean }).digitado;

export type LinhaFuncao = { funcao: string; ghe: string; quantidade: number | null; nomes?: string[] };

// Conferência do número de trabalhadores: de onde vem cada número e qual vale nos documentos.
export type ContagemTrabalhadores = {
  declarados: number; // número informado no cadastro da empresa (vale para CIPA e SESMT: NR-05 e NR-04 contam empregados do estabelecimento)
  cadastrados: number; // colaboradores ativos cadastrados
  cadastradosSemGhe: number; // ativos sem GHE: entram no total, mas não aparecem em nenhum grupo
  digitados: number; // soma das quantidades escritas nas funções dos GHEs sem cadastro
  ghesDigitados: number;
  funcoesSemQuantidade: number; // funções de GHE sem cadastro que ainda não têm quantidade
  total: number; // o número que sai em todos os documentos (PGR, PCMSO, LTCAT, laudos e programas)
  origem: 'CADASTRO' | 'DIGITADO' | 'MISTO' | 'DECLARADO';
  divergente: boolean; // total diferente do declarado
};

// Mesma regra do PGR: cadastrados ativos + digitados nos GHEs sem cadastro; sem nada disso, o declarado.
// Chamar depois de aplicarTrabalhadoresDigitados.
export function contarTrabalhadores(
  empresa: { numFuncionarios: number; ghes: { funcoes: unknown }[] },
  ativos: { gheId: string | null }[],
): ContagemTrabalhadores {
  const digitadosGhes = empresa.ghes.filter(ehDigitado);
  const digitados = digitadosGhes.reduce((t, g) => t + quantidadeDigitada(g), 0);
  const funcoesSemQuantidade = digitadosGhes.reduce((t, g) => t + lerFuncoes(g.funcoes).filter((f) => f.quantidade == null).length, 0);
  const cadastrados = ativos.length;
  const contados = cadastrados + digitados;
  const declarados = empresa.numFuncionarios || 0;
  const total = contados || declarados;
  const origem = !contados ? 'DECLARADO' : cadastrados && digitados ? 'MISTO' : cadastrados ? 'CADASTRO' : 'DIGITADO';
  return {
    declarados,
    cadastrados,
    cadastradosSemGhe: ativos.filter((a) => !a.gheId).length,
    digitados,
    ghesDigitados: digitadosGhes.length,
    funcoesSemQuantidade,
    total,
    origem,
    divergente: declarados > 0 && total !== declarados,
  };
}
