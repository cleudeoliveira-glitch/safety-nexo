// Filtros da biblioteca de treinamentos (/material): por norma, tipo e público.
// O público é o setor de quem faz o treinamento. Um material pode servir a mais de um.
export const PUBLICOS = [
  'Todos os trabalhadores',
  'Indústria e manutenção',
  'Construção civil',
  'Eletricidade',
  'Movimentação de cargas',
  'Inflamáveis, explosivos e incêndio',
  'Saúde',
  'Rural e ao ar livre',
  'Mar, portos e petróleo',
  'Mineração',
  'Frigoríficos e alimentos',
  'Limpeza urbana',
  'Lideranças, CIPA e SESMT',
] as const;
export type Publico = (typeof PUBLICOS)[number];

const P: Record<string, Publico[]> = {
  nr01: ['Todos os trabalhadores'],
  nr05: ['Lideranças, CIPA e SESMT'],
  nr06: ['Todos os trabalhadores'],
  'nr07-ps': ['Todos os trabalhadores', 'Lideranças, CIPA e SESMT'],
  nr10: ['Eletricidade', 'Indústria e manutenção'],
  nr11: ['Movimentação de cargas', 'Indústria e manutenção'],
  nr12: ['Indústria e manutenção'],
  'nr13-caldeira': ['Indústria e manutenção'],
  'nr13-processo': ['Indústria e manutenção'],
  nr14: ['Indústria e manutenção'],
  nr17: ['Todos os trabalhadores'],
  nr18: ['Construção civil'],
  nr19: ['Inflamáveis, explosivos e incêndio', 'Mineração'],
  nr20: ['Inflamáveis, explosivos e incêndio', 'Indústria e manutenção'],
  nr21: ['Rural e ao ar livre', 'Construção civil'],
  nr22: ['Mineração'],
  nr23: ['Inflamáveis, explosivos e incêndio', 'Todos os trabalhadores'],
  nr25: ['Indústria e manutenção'],
  nr26: ['Todos os trabalhadores', 'Indústria e manutenção'],
  nr29: ['Mar, portos e petróleo', 'Movimentação de cargas'],
  nr30: ['Mar, portos e petróleo'],
  'nr31-agro': ['Rural e ao ar livre'],
  nr32: ['Saúde'],
  nr33: ['Indústria e manutenção', 'Construção civil'],
  nr34: ['Mar, portos e petróleo', 'Indústria e manutenção'],
  nr35: ['Construção civil', 'Indústria e manutenção', 'Eletricidade'],
  nr36: ['Frigoríficos e alimentos'],
  nr37: ['Mar, portos e petróleo'],
  nr38: ['Limpeza urbana'],
  loto: ['Indústria e manutenção', 'Eletricidade'],
  'permissao-trabalho': ['Lideranças, CIPA e SESMT', 'Indústria e manutenção', 'Construção civil'],
  apr: ['Lideranças, CIPA e SESMT', 'Indústria e manutenção', 'Construção civil'],
  'trabalho-quente': ['Indústria e manutenção', 'Inflamáveis, explosivos e incêndio', 'Construção civil'],
  icamento: ['Movimentação de cargas', 'Construção civil', 'Indústria e manutenção'],
};

export const publicosDo = (codigo: string): Publico[] => P[codigo] ?? ['Todos os trabalhadores'];

// Tira acento e maiúscula para a busca achar "eletrica" em "Elétrica".
export const semAcento = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
