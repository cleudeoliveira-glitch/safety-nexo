import type { Pendencia } from '@/lib/api';

// "Minha rotina de hoje" em grupos que abrem e fecham (pedido do Rodrigo em 02/01/2027).
// Só separa a lista que o servidor já manda: não muda regra, prazo, nível nem o botão "Resolver".
// Cada pendência cai em um grupo só, na ordem abaixo (a primeira regra que servir).
export type IdCategoria = 'prioritarias' | 'operacionais' | 'documentais' | 'prazos' | 'normas';

export type Categoria = { id: IdCategoria; nome: string; explica: string; icone: 'alerta' | 'check' | 'documento' | 'calendario' | 'livro' };

export const CATEGORIAS: Categoria[] = [
  { id: 'prioritarias', nome: 'Ações prioritárias', explica: 'Já venceu ou passou do prazo. Resolva primeiro.', icone: 'alerta' },
  { id: 'operacionais', nome: 'Pendências operacionais', explica: 'O que se faz no dia a dia: EPI, relatos, DDS, emergência.', icone: 'check' },
  { id: 'documentais', nome: 'Pendências documentais', explica: 'Cadastro, GHE, riscos e documentos que faltam.', icone: 'documento' },
  { id: 'prazos', nome: 'Prazos e vencimentos', explica: 'O que vence nos próximos dias.', icone: 'calendario' },
  { id: 'normas', nome: 'Atualizações das Normas Regulamentadoras', explica: 'Mudanças nas NRs que afetam esta empresa.', icone: 'livro' },
];

const NORMA = /^Mudança na norma/;
const PRAZO = /vence em|em até \d+ dia|^Inspecionar de novo|^Publique o edital|^Envie a CAT| afastado há \d+ dias$|^Reunião mensal da CIPA/i;
const DOCUMENTO = /^Complete os dados|^Cadastre|^Vincule|GHE|^Gere o primeiro|^Revise o PGR|^PGR|^PCMSO|CIPA|representante da NR-05|^eSocial/;

export function categoriaDe(p: Pick<Pendencia, 'titulo' | 'nivel'>): IdCategoria {
  if (NORMA.test(p.titulo)) return 'normas';
  if (p.nivel === 'vencido') return 'prioritarias';
  if (PRAZO.test(p.titulo)) return 'prazos';
  if (DOCUMENTO.test(p.titulo)) return 'documentais';
  return 'operacionais';
}

export function agruparPendencias<T extends Pick<Pendencia, 'titulo' | 'nivel'>>(lista: T[]) {
  const grupos = new Map<IdCategoria, T[]>(CATEGORIAS.map((c) => [c.id, []]));
  for (const p of lista) grupos.get(categoriaDe(p))!.push(p);
  return CATEGORIAS.map((c) => ({ ...c, itens: grupos.get(c.id)! }));
}
