// Tabela oficial da CBO 2002 (Classificação Brasileira de Ocupações, Ministério do Trabalho).
// O arquivo public/cbo/cbo-2002.json é gerado pelo scripts/cbo/gerar-cbo.mjs a partir dos arquivos baixados
// em cbo.mte.gov.br (Downloads: "Estrutura CBO (CSV)" e os Livros 1, 2 e 3 com as descrições).
// A descrição sumária é da família (4 primeiros dígitos): todas as ocupações da família dividem o mesmo texto.
// Só carrega quando alguém mexe no campo CBO, para não pesar a abertura da tela.

export type TabelaCbo = {
  fonte: string;                                   // de onde e de quando veio
  ocupacoes: Record<string, string>;               // "724315": "Soldador"
  familias: Record<string, { titulo: string; descricao: string }>; // "7243": { titulo, descricao }
};

export type ResultadoCbo =
  | { achou: true; codigo: string; titulo: string | null; familia: string; tituloFamilia: string; descricao: string }
  | { achou: false; motivo: 'incompleto' | 'nao-achou' | 'sem-tabela' };

let carregando: Promise<TabelaCbo | null> | null = null;

export function carregarCbo(): Promise<TabelaCbo | null> {
  if (!carregando) {
    carregando = fetch('/cbo/cbo-2002.json')
      .then((r) => (r.ok ? (r.json() as Promise<TabelaCbo>) : null))
      .catch(() => null);
  }
  return carregando;
}

export const soDigitos = (cbo: string) => cbo.replace(/\D/g, '');

// "724315" vira "7243-15", que é como a CBO escreve.
export const formatarCbo = (cbo: string) => {
  const d = soDigitos(cbo);
  return d.length === 6 ? `${d.slice(0, 4)}-${d.slice(4)}` : cbo;
};

export function procurarCbo(tabela: TabelaCbo | null, cbo: string): ResultadoCbo {
  const d = soDigitos(cbo);
  if (d.length !== 6 && d.length !== 4) return { achou: false, motivo: 'incompleto' };
  if (!tabela) return { achou: false, motivo: 'sem-tabela' };
  const familia = d.slice(0, 4);
  const fam = tabela.familias[familia];
  const titulo = d.length === 6 ? tabela.ocupacoes[d] ?? null : null;
  if (!fam || !fam.descricao || (d.length === 6 && !titulo)) return { achou: false, motivo: 'nao-achou' };
  return { achou: true, codigo: d, titulo, familia, tituloFamilia: fam.titulo, descricao: fam.descricao };
}

const semAcento = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Para quem sabe o nome da função mas não o número: "soldador" mostra os CBOs com esse nome.
export function cboPeloNome(tabela: TabelaCbo | null, nome: string, limite = 6): { codigo: string; titulo: string }[] {
  const termos = semAcento(nome).split(/\s+/).filter((t) => t.length > 1);
  if (!tabela || !termos.length) return [];
  const achados: { codigo: string; titulo: string; nota: number }[] = [];
  for (const [codigo, titulo] of Object.entries(tabela.ocupacoes)) {
    const t = semAcento(titulo);
    if (termos.every((x) => t.includes(x))) achados.push({ codigo, titulo, nota: t.startsWith(termos[0]) ? 0 : 1 });
  }
  return achados.sort((a, b) => a.nota - b.nota || a.titulo.length - b.titulo.length).slice(0, limite).map(({ codigo, titulo }) => ({ codigo, titulo }));
}
