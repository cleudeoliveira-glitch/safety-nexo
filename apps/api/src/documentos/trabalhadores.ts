import { lerFuncoes } from '../empresas/ghe-ambiente';

// Trabalhadores por função nos documentos (NR-01 1.5.7.3.2: GHE por setor e função; NR-07 7.5.6: PCMSO por função).
// Duas formas de preencher:
// - pelo cadastro: conta os colaboradores ativos de cada função (quem controla tudo dentro da empresa);
// - digitado: a consultora escreve no GHE quantos trabalham em cada função, sem cadastrar ninguém (quem só elabora o documento).

type GheComFuncoes = { funcoes: unknown; _count: { colaboradores: number } };

// Soma das quantidades digitadas nas funções do GHE.
export function quantidadeDigitada(ghe: { funcoes: unknown }): number {
  return lerFuncoes(ghe.funcoes).reduce((t, f) => t + (f.quantidade ?? 0), 0);
}

// No modo digitado, o número de trabalhadores de cada GHE passa a ser a soma digitada nas funções.
// Assim PGR, PCMSO, LTCAT, laudos e mapa de risco usam o mesmo número sem mudar nada neles.
export function aplicarTrabalhadoresDigitados<G extends GheComFuncoes>(empresa: { trabalhadoresDigitados: boolean; ghes: G[] }): void {
  if (!empresa.trabalhadoresDigitados) return;
  for (const g of empresa.ghes) g._count = { ...g._count, colaboradores: quantidadeDigitada(g) };
}

export type LinhaFuncao = { funcao: string; ghe: string; quantidade: number | null; nomes?: string[] };
