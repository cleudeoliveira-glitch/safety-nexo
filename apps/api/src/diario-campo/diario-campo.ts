// Diário de Campo SST: regras puras (sem banco), para testar sem servidor.

// O que pode entrar no relatório. A ordem é a ordem das seções no PDF.
export const PARTES = ['DDS', 'APR', 'PT', 'INSPECAO', 'DESVIOS', 'EPI', 'TREINAMENTO', 'ACOES', 'PENDENCIAS'] as const;
export type Parte = (typeof PARTES)[number];
export const NOME_PARTE: Record<Parte, string> = {
  DDS: 'DDS realizados',
  APR: 'APR emitidas',
  PT: 'Permissões de trabalho',
  INSPECAO: 'Inspeções e checklists',
  DESVIOS: 'Desvios encontrados',
  EPI: 'EPIs entregues',
  TREINAMENTO: 'Treinamentos realizados',
  ACOES: 'Plano de ação (abertas e concluídas)',
  PENDENCIAS: 'Pendências',
};

// Campos que o profissional completa à mão (nada disso existe em outro lugar do sistema).
export const COMPLEMENTOS = [
  ['efetivo', 'Efetivo presente'],
  ['condicoes', 'Condições do local (tempo, acesso, organização)'],
  ['atividades', 'Atividades acompanhadas'],
  ['paralisacoes', 'Paralisações'],
  ['orientacoes', 'Orientações dadas'],
  ['ocorrencias', 'Ocorrências'],
  ['observacoes', 'Observações gerais'],
  ['recomendacoes', 'Recomendações'],
  ['proximoDia', 'Pendências para o próximo dia'],
] as const;
export type Complementos = Partial<Record<(typeof COMPLEMENTOS)[number][0], string>>;

export function limparComplementos(v: unknown): Complementos {
  const saida: Complementos = {};
  if (!v || typeof v !== 'object') return saida;
  for (const [chave] of COMPLEMENTOS) {
    const texto = String((v as Record<string, unknown>)[chave] ?? '').trim().slice(0, 3000);
    if (texto) saida[chave] = texto;
  }
  return saida;
}

export const partesValidas = (v: unknown): Parte[] =>
  Array.isArray(v) ? PARTES.filter((p) => v.includes(p)) : [...PARTES];

// Texto sem acento e em minúsculas, para comparar local e nome sem se prender a detalhes de digitação.
export const simples = (s: string | null | undefined) =>
  String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

// Local vazio = a empresa toda. Com local, entra o registro cujo local contém o texto (ou registro sem local).
export function noLocal(filtro: string | null | undefined, local: string | null | undefined, semLocalEntra = true): boolean {
  const f = simples(filtro);
  if (!f) return true;
  const l = simples(local);
  if (!l) return semLocalEntra;
  return l.includes(f) || f.includes(l);
}

// "Só os meus registros": compara o nome do responsável com quem fez (ministrante, inspetor, emitente...).
export function doResponsavel(responsavel: string, quem: string | null | undefined): boolean {
  const r = simples(responsavel);
  const q = simples(quem);
  if (!r || !q) return false;
  return q.includes(r) || r.includes(q);
}

// Período em UTC: do começo do primeiro dia até o começo do dia seguinte ao último.
export function periodo(data: string | Date, dataFim?: string | Date | null) {
  const dia = (d: string | Date) => {
    const x = typeof d === 'string' ? new Date(`${d.slice(0, 10)}T00:00:00Z`) : new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    if (Number.isNaN(x.getTime())) throw new Error('Data inválida.');
    return x;
  };
  const inicio = dia(data);
  const ultimo = dataFim ? dia(dataFim) : inicio;
  if (ultimo < inicio) throw new Error('A data final não pode ser antes da inicial.');
  if ((ultimo.getTime() - inicio.getTime()) / 86_400_000 > 31) throw new Error('Escolha um período de até 31 dias.');
  return { inicio, fim: new Date(ultimo.getTime() + 86_400_000), umDia: ultimo.getTime() === inicio.getTime() };
}

// Números que vão no topo do relatório.
export type Contagem = { dds: number; pessoasDds: number; aprs: number; pts: number; inspecoes: number; desvios: number; epis: number; pessoasEpi: number; treinamentos: number; pessoasTreinadas: number; acoesAbertas: number; acoesFeitas: number; pendencias: number };
export function indicadores(c: Contagem): [string, number, string?][] {
  return [
    ['DDS', c.dds, c.pessoasDds ? `${c.pessoasDds} participações` : undefined],
    ['APR', c.aprs],
    ['Permissões de trabalho', c.pts],
    ['Inspeções', c.inspecoes],
    ['Desvios encontrados', c.desvios],
    ['EPIs entregues', c.epis, c.pessoasEpi ? `para ${c.pessoasEpi} pessoa(s)` : undefined],
    ['Treinamentos', c.treinamentos, c.pessoasTreinadas ? `${c.pessoasTreinadas} pessoa(s)` : undefined],
    ['Ações abertas', c.acoesAbertas],
    ['Ações concluídas', c.acoesFeitas],
    ['Pendências', c.pendencias],
  ];
}

// Linha do tempo: o que tem hora vai primeiro, na ordem do dia; o resto mantém a ordem de chegada.
export function ordenarPorHorario<T extends { quando: Date | null }>(itens: T[]): T[] {
  return itens.map((x, i) => ({ x, i })).sort((a, b) => {
    const ta = a.x.quando?.getTime() ?? Number.POSITIVE_INFINITY;
    const tb = b.x.quando?.getTime() ?? Number.POSITIVE_INFINITY;
    return ta - tb || a.i - b.i;
  }).map((y) => y.x);
}
