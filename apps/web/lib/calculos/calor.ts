// Calor pela NR-15, Anexo 3 (Portaria SEPRT 1.359/2019), com a metodologia da NHO-06 (Fundacentro, 2017).
// IBUTG médio e taxa metabólica média ponderados nos 60 minutos corridos mais críticos (item 2.4),
// comparados com o limite do Quadro 1 para a taxa metabólica média (item 2.3).

// Quadro 1: taxa metabólica (W) e IBUTG máximo (°C).
export const QUADRO1: [number, number][] = [
  [100, 33.7], [102, 33.6], [104, 33.5], [106, 33.4], [108, 33.3], [110, 33.2], [112, 33.1], [115, 33.0], [117, 32.9], [119, 32.8],
  [122, 32.7], [124, 32.6], [127, 32.5], [129, 32.4], [132, 32.3], [135, 32.2], [137, 32.1], [140, 32.0], [143, 31.9], [146, 31.8],
  [149, 31.7], [152, 31.6], [155, 31.5], [158, 31.4], [161, 31.3], [165, 31.2], [168, 31.1], [171, 31.0], [175, 30.9], [178, 30.8],
  [182, 30.7], [186, 30.6], [189, 30.5], [193, 30.4], [197, 30.3], [201, 30.2], [205, 30.1], [209, 30.0], [214, 29.9], [218, 29.8],
  [222, 29.7], [227, 29.6], [231, 29.5], [236, 29.4], [241, 29.3], [246, 29.2], [251, 29.1], [256, 29.0], [261, 28.9], [266, 28.8],
  [272, 28.7], [277, 28.6], [283, 28.5], [289, 28.4], [294, 28.3], [300, 28.2], [306, 28.1], [313, 28.0], [319, 27.9], [325, 27.8],
  [332, 27.7], [339, 27.6], [346, 27.5], [353, 27.4], [360, 27.3], [367, 27.2], [374, 27.1], [382, 27.0], [390, 26.9], [398, 26.8],
  [406, 26.7], [414, 26.6], [422, 26.5], [431, 26.4], [440, 26.3], [448, 26.2], [458, 26.1], [467, 26.0], [476, 25.9], [486, 25.8],
  [496, 25.7], [506, 25.6], [516, 25.5], [526, 25.4], [537, 25.3], [548, 25.2], [559, 25.1], [570, 25.0], [582, 24.9], [594, 24.8],
  [606, 24.7],
];

// Quadro 2: taxa metabólica por tipo de atividade (W). Atividade fora da lista: usar a mais parecida (item 2.2.1).
export const QUADRO2: { grupo: string; atividade: string; w: number }[] = [
  ...([
    ['Em repouso', 100], ['Trabalho leve com as mãos', 126], ['Trabalho moderado com as mãos', 153], ['Trabalho pesado com as mãos', 171],
    ['Trabalho leve com um braço', 162], ['Trabalho moderado com um braço', 198], ['Trabalho pesado com um braço', 234],
    ['Trabalho leve com dois braços', 216], ['Trabalho moderado com dois braços', 252], ['Trabalho pesado com dois braços', 288],
    ['Trabalho leve com braços e pernas', 324], ['Trabalho moderado com braços e pernas', 441], ['Trabalho pesado com braços e pernas', 603],
  ] as [string, number][]).map(([atividade, w]) => ({ grupo: 'Sentado', atividade, w })),
  ...([
    ['Em repouso', 126], ['Trabalho leve com as mãos', 153], ['Trabalho moderado com as mãos', 180], ['Trabalho pesado com as mãos', 198],
    ['Trabalho leve com um braço', 189], ['Trabalho moderado com um braço', 225], ['Trabalho pesado com um braço', 261],
    ['Trabalho leve com dois braços', 243], ['Trabalho moderado com dois braços', 279], ['Trabalho pesado com dois braços', 315],
    ['Trabalho leve com o corpo', 351], ['Trabalho moderado com o corpo', 468], ['Trabalho pesado com o corpo', 630],
  ] as [string, number][]).map(([atividade, w]) => ({ grupo: 'Em pé, agachado ou ajoelhado', atividade, w })),
  ...([
    ['Andando no plano, sem carga, 2 km/h', 198], ['Andando no plano, sem carga, 3 km/h', 252], ['Andando no plano, sem carga, 4 km/h', 297],
    ['Andando no plano, sem carga, 5 km/h', 360], ['Andando no plano, com carga de 10 kg, 4 km/h', 333], ['Andando no plano, com carga de 30 kg, 4 km/h', 450],
    ['Correndo no plano, 9 km/h', 787], ['Correndo no plano, 12 km/h', 873], ['Correndo no plano, 15 km/h', 990],
    ['Subindo rampa sem carga, 5°, 4 km/h', 324], ['Subindo rampa sem carga, 15°, 3 km/h', 378], ['Subindo rampa sem carga, 25°, 3 km/h', 540],
    ['Subindo rampa com 20 kg, 15°, 4 km/h', 486], ['Subindo rampa com 20 kg, 25°, 4 km/h', 738],
    ['Descendo rampa sem carga, 5°, 5 km/h', 243], ['Descendo rampa sem carga, 15°, 5 km/h', 252], ['Descendo rampa sem carga, 25°, 5 km/h', 324],
    ['Subindo escada sem carga (80 degraus/min)', 522], ['Subindo escada com 20 kg (80 degraus/min)', 648],
    ['Descendo escada sem carga (80 degraus/min)', 279], ['Descendo escada com 20 kg (80 degraus/min)', 400],
  ] as [string, number][]).map(([atividade, w]) => ({ grupo: 'Em pé, em movimento', atividade, w })),
  ...([
    ['Trabalho moderado de braços (ex.: varrer, almoxarifado)', 320], ['Trabalho moderado de levantar ou empurrar', 349],
    ['Empurrar carrinho de mão com carga, no plano', 391], ['Carregar pesos ou movimentos vigorosos com os braços (ex.: foice)', 495],
    ['Trabalho pesado de levantar, empurrar ou arrastar pesos (ex.: pá, abrir valas)', 524],
  ] as [string, number][]).map(([atividade, w]) => ({ grupo: 'Outras atividades', atividade, w })),
];

// Limite do Quadro 1 para a taxa metabólica. Valor entre duas linhas: usa a linha de M imediatamente acima,
// que tem o limite menor (escolha a favor do trabalhador). Abaixo de 100 W vale a primeira linha; acima de 606 W o quadro não cobre.
export function limiteIbutg(m: number): number | null {
  if (!(m > 0) || m > 606) return null;
  const linha = QUADRO1.find(([w]) => w >= Math.round(m * 10) / 10);
  return linha ? linha[1] : null;
}

export type SituacaoCalor = { minutos: number; ibutg: number; m: number };

export type ResultadoCalor = {
  minutos: number;
  ibutgMedio: number;
  mMedio: number;
  limite: number | null;
  acima: boolean | null; // null = taxa metabólica fora do Quadro 1
};

// Média ponderada pelo tempo (NHO-06): soma de (valor × minutos) dividida pelo total, que deve fechar 60 minutos.
export function avaliarCalor(situacoes: SituacaoCalor[]): ResultadoCalor | null {
  const validas = situacoes.filter((s) => s.minutos > 0 && s.ibutg > 0 && s.m > 0);
  const minutos = validas.reduce((t, s) => t + s.minutos, 0);
  if (!minutos) return null;
  const ibutgMedio = validas.reduce((t, s) => t + s.ibutg * s.minutos, 0) / minutos;
  const mMedio = validas.reduce((t, s) => t + s.m * s.minutos, 0) / minutos;
  const limite = limiteIbutg(mMedio);
  return { minutos, ibutgMedio, mMedio, limite, acima: limite === null ? null : Math.round(ibutgMedio * 10) / 10 > limite };
}
