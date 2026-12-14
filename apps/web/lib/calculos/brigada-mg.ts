// Brigada de incêndio em Minas Gerais: Instrução Técnica 12 do CBMMG, 3ª edição
// (Portaria 57/2020, com as Portarias 60/2020, 61/2020 e 73/2023), Anexo A e Anexo B.
// Conta por pavimento: % dos primeiros 10 da população fixa + % dos que passam de 10, arredondando para cima.
// Mínimo de 2 brigadistas nas divisões da nota A.2.

type LinhaMg = { divisoes: string[]; primeiros?: number; seguintes?: number; todos?: true; isento?: true; nota?: string };

const T = (divisoes: string, r: Omit<LinhaMg, 'divisoes'>): LinhaMg => ({ divisoes: divisoes.split(' '), ...r });

export const TABELA_MG: LinhaMg[] = [
  T('A-1', { isento: true }),
  T('A-2', { nota: 'Habitação multifamiliar segue a nota A.1 da IT 12 (MG).' }),
  T('A-3 B-1 B-2', { primeiros: 50, seguintes: 10 }),
  T('C-1 C-2', { primeiros: 40, seguintes: 5 }),
  T('C-3', { primeiros: 50, seguintes: 20 }),
  T('D-1', { primeiros: 30, seguintes: 10 }),
  T('D-2 D-3 D-4', { primeiros: 40, seguintes: 10 }),
  T('E-1 E-2 E-3 E-4', { primeiros: 40, seguintes: 20 }),
  T('E-5 E-6', { primeiros: 80, seguintes: 80 }),
  T('F-1 F-5 F-10', { todos: true }),
  T('F-2 F-3', { nota: 'Em MG, F-2 e F-3 dependem do público: 1 brigadista a cada 500 pessoas acima de 3.000, ou toda a população fixa entre 200 e 3.000, com formação profissional (IT 12, Anexo A).' }),
  T('F-4 F-8', { primeiros: 60, seguintes: 20 }),
  T('F-6', { nota: 'Em MG, F-6 depende do público: 1 brigadista a cada 250 pessoas acima de 250, mínimo de 2 (IT 12, Anexo A).' }),
  T('F-7', { nota: 'Em MG, F-7 pede 1 brigadista a cada 500 pessoas do público, mínimo de 2, com formação profissional (IT 12, Anexo A).' }),
  T('F-9 F-11', { primeiros: 40, seguintes: 10 }),
  T('G-1 G-2 G-3 H-2 H-5 L-1 L-2 L-3 M-3', { todos: true }),
  T('G-4 H-1', { primeiros: 50, seguintes: 10 }),
  T('G-5', { primeiros: 50, seguintes: 20 }),
  T('H-3', { primeiros: 60, seguintes: 20 }),
  T('H-4 M-4 M-6', { primeiros: 30, seguintes: 10 }),
  T('H-6 J-2', { primeiros: 40, seguintes: 10 }),
  T('I-1', { primeiros: 40, seguintes: 5 }),
  T('I-2', { primeiros: 50, seguintes: 7 }),
  T('I-3', { primeiros: 60, seguintes: 10 }),
  T('J-1 M-8', { isento: true }),
  T('J-3', { primeiros: 50, seguintes: 20 }),
  T('J-4', { primeiros: 60, seguintes: 30 }),
  T('M-1', { nota: 'Em MG, M-1 segue a nota A.9 da IT 12.' }),
  T('M-2', { primeiros: 60, seguintes: 10 }),
  T('M-5', { primeiros: 50, seguintes: 20 }),
  T('M-7', { primeiros: 40, seguintes: 15 }),
];

// Nota A.2: mínimo de 2 brigadistas.
const MINIMO_DOIS = (d: string) => /^[FL]-/.test(d) || ['E-1', 'E-5', 'E-6', 'H-2', 'H-3', 'H-5', 'I-2', 'I-3', 'J-3', 'J-4'].includes(d);

// Conta em números inteiros (pessoas x %) para o arredondamento não errar por vírgula.
export function porPavimentoMg(l: LinhaMg, pessoas: number): number {
  if (pessoas <= 0 || l.isento || l.nota) return 0;
  if (l.todos) return pessoas;
  const centesimos = Math.min(pessoas, 10) * (l.primeiros ?? 0) + Math.max(pessoas - 10, 0) * (l.seguintes ?? 0);
  return Math.floor((centesimos + 99) / 100);
}

export function dimensionarBrigadaMg(divisao: string, populacaoPorPavimento: number[]) {
  const l = TABELA_MG.find((x) => x.divisoes.includes(divisao));
  if (!l) return null;
  if (l.isento) return { porPavimento: [] as number[], total: 0, isento: true, nivelTexto: 'Isento', observacao: 'Isenta de brigada pela IT 12 de MG.' };
  if (l.nota) return { porPavimento: [] as number[], total: null, isento: false, nivelTexto: 'Conforme a IT 12 de MG', observacao: l.nota };
  const porPav = populacaoPorPavimento.map((p) => porPavimentoMg(l, p));
  let total = porPav.reduce((a, b) => a + b, 0);
  const minimo = MINIMO_DOIS(divisao) && total > 0 && total < 2;
  if (minimo) total = 2;
  const conta = l.todos ? 'toda a população fixa' : `${l.primeiros}% dos 10 primeiros e ${l.seguintes}% dos que passam de 10, por pavimento`;
  return {
    porPavimento: porPav, total, isento: false, nivelTexto: 'Básico',
    observacao: `IT 12 de MG: ${conta}.${minimo ? ' Mínimo de 2 brigadistas (nota A.2).' : ''}`,
  };
}
