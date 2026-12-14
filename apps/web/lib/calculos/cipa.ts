// Cópia de apps/api/src/cipa/dimensionamento.ts para a calculadora funcionar no celular, até sem internet. Mude os dois juntos.
// NR-05 (Portaria MTP nº 422/2021), Quadro I. Cada faixa vai até o limite indicado.
// Os números são dos representantes dos empregados; a organização indica o mesmo número (paridade).
const FAIXAS = [19, 29, 50, 80, 100, 120, 140, 300, 500, 1000, 2500, 5000, 10000];

// [efetivos, suplentes] por faixa; null = faixa sem CIPA obrigatória. O último par é o acréscimo
// para cada grupo de 2.500 acima de 10.000.
const QUADRO_I: Record<number, ([number, number] | null)[]> = {
  1: [null, null, null, null, [1, 1], [1, 1], [1, 1], [1, 1], [2, 2], [4, 3], [5, 4], [6, 5], [8, 6], [1, 1]],
  2: [null, null, null, [1, 1], [1, 1], [2, 1], [2, 1], [3, 2], [4, 3], [5, 4], [6, 5], [8, 6], [10, 8], [1, 1]],
  3: [null, [1, 1], [1, 1], [2, 1], [2, 1], [2, 1], [3, 2], [4, 2], [5, 4], [6, 4], [8, 6], [10, 8], [12, 8], [2, 2]],
  4: [null, [1, 1], [2, 1], [3, 2], [3, 2], [4, 2], [4, 2], [4, 3], [5, 4], [6, 5], [9, 7], [11, 8], [13, 10], [2, 2]],
};

export type Dimensionamento =
  | { situacao: 'SEM_GRAU' }
  | { situacao: 'REPRESENTANTE'; minimoParaCipa: number }
  | { situacao: 'CIPA'; efetivos: number; suplentes: number };

export function dimensionarCipa(grauRisco: number | null, empregados: number): Dimensionamento {
  const quadro = grauRisco ? QUADRO_I[grauRisco] : undefined;
  if (!quadro) return { situacao: 'SEM_GRAU' };

  let membros: [number, number] | null;
  const faixa = FAIXAS.findIndex((limite) => empregados <= limite);
  if (faixa >= 0) {
    membros = quadro[faixa];
  } else {
    // O texto fala em "cada grupo de 2500": só grupos completos acrescentam.
    const grupos = Math.floor((empregados - 10000) / 2500);
    const [base, extra] = [quadro[FAIXAS.length - 1]!, quadro[FAIXAS.length]!];
    membros = [base[0] + grupos * extra[0], base[1] + grupos * extra[1]];
  }

  if (!membros) {
    // Item 5.4.13: abaixo do Quadro I, a organização nomeia um representante (salvo SESMT ou MEI).
    const primeira = quadro.findIndex((m) => m !== null);
    return { situacao: 'REPRESENTANTE', minimoParaCipa: FAIXAS[primeira - 1] + 1 };
  }
  return { situacao: 'CIPA', efetivos: membros[0], suplentes: membros[1] };
}

// Nome da faixa do Quadro I em que o número de empregados cai, para a memória de cálculo.
export function faixaQuadroI(empregados: number): string {
  if (empregados > 10000) return 'acima de 10.000';
  const i = FAIXAS.findIndex((limite) => empregados <= limite);
  const de = i <= 0 ? 0 : FAIXAS[i - 1] + 1;
  return `${de.toLocaleString('pt-BR')} a ${FAIXAS[i].toLocaleString('pt-BR')}`;
}

// O que a empresa precisa ter, depois de responder as perguntas (NR-05):
// CIPA pelo Quadro I; abaixo dele, representante nomeado (5.4.13), salvo se atendida por SESMT (5.4.13.1) ou MEI (5.4.13.2).
// Sem grau de risco ou sem número de empregados, não há conclusão: o que falta aparece no lugar.
export type Conclusao = 'SEM_GRAU' | 'SEM_EMPREGADOS' | 'CIPA' | 'REPRESENTANTE' | 'SESMT' | 'MEI';

export function conclusaoCipa(d: Dimensionamento, empregados: number, respostas: { atendidaSesmt: boolean; mei: boolean }): Conclusao {
  if (d.situacao === 'SEM_GRAU') return 'SEM_GRAU';
  if (!(empregados > 0)) return 'SEM_EMPREGADOS';
  if (d.situacao === 'CIPA') return 'CIPA';
  if (respostas.mei) return 'MEI';
  if (respostas.atendidaSesmt) return 'SESMT';
  return 'REPRESENTANTE';
}
