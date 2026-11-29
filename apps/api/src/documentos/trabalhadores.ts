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
