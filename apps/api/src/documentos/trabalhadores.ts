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
  origem: 'CADASTRO' | 'DIGITADO' | 'MISTO' | 'DECLARADO' | 'MANTIDO';
  divergente: boolean; // total diferente do declarado
  contados: number; // cadastrados + digitados (o que o sistema contaria sem a decisão de manter)
  mantido: { em: string; por: string | null } | null; // a consultora decidiu manter o número informado
};

export type EfetivoMantido = { declarados: number; contados: number; em: string; por?: string | null };

// A decisão de manter o número informado vale enquanto ele não mudar e o cadastro continuar abaixo dele.
// Se alguém troca o número informado ou o cadastro chega ao informado, a conferência volta a valer.
export function lerEfetivoMantido(v: unknown, declarados: number, contados: number): EfetivoMantido | null {
  if (!v || typeof v !== 'object') return null;
  const m = v as Partial<EfetivoMantido>;
  if (typeof m.declarados !== 'number' || typeof m.em !== 'string') return null;
  if (m.declarados !== declarados || declarados <= 0 || contados >= declarados) return null;
  return { declarados: m.declarados, contados: Number(m.contados) || 0, em: m.em, por: m.por ?? null };
}

// Mesma regra do PGR: cadastrados ativos + digitados nos GHEs sem cadastro; sem nada disso, o declarado.
// Chamar depois de aplicarTrabalhadoresDigitados.
export function contarTrabalhadores(
  empresa: { numFuncionarios: number; ghes: { funcoes: unknown }[]; efetivoMantido?: unknown },
  ativos: { gheId: string | null }[],
): ContagemTrabalhadores {
  const digitadosGhes = empresa.ghes.filter(ehDigitado);
  const digitados = digitadosGhes.reduce((t, g) => t + quantidadeDigitada(g), 0);
  const funcoesSemQuantidade = digitadosGhes.reduce((t, g) => t + lerFuncoes(g.funcoes).filter((f) => f.quantidade == null).length, 0);
  const cadastrados = ativos.length;
  const contados = cadastrados + digitados;
  const declarados = empresa.numFuncionarios || 0;
  const mantido = lerEfetivoMantido(empresa.efetivoMantido, declarados, contados);
  const total = mantido ? declarados : contados || declarados;
  const origem = mantido ? 'MANTIDO' : !contados ? 'DECLARADO' : cadastrados && digitados ? 'MISTO' : cadastrados ? 'CADASTRO' : 'DIGITADO';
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
    contados,
    mantido: mantido ? { em: mantido.em, por: mantido.por ?? null } : null,
  };
}
