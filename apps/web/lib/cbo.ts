// Tabela oficial da CBO 2002 (Classificação Brasileira de Ocupações, Ministério do Trabalho).
// O arquivo public/cbo/cbo-2002.json é gerado pelo scripts/cbo/gerar-cbo.mjs a partir dos arquivos baixados
// em cbo.mte.gov.br (Downloads: "Estrutura CBO (CSV)").
// O texto da função vem das grandes áreas de atividade do perfil ocupacional da família (4 primeiros dígitos):
// todas as ocupações da família dividem o mesmo texto.
// Só carrega quando alguém mexe no campo CBO, para não pesar a abertura da tela.

export type TabelaCbo = {
  fonte: string;                                   // de onde e de quando veio
  ocupacoes: Record<string, string>;               // "724315": "Soldador"
  familias: Record<string, { titulo: string; descricao: string }>; // "7243": { titulo, descricao } (descrição vazia quando a CBO não traz)
  sinonimos?: Record<string, string[]>;            // "514320": ["Auxiliar de manutenção predial", ...]
};

export type ResultadoCbo =
  | { achou: true; codigo: string; titulo: string | null; familia: string; tituloFamilia: string; descricao: string }
  | { achou: false; motivo: 'incompleto' | 'nao-achou' | 'sem-tabela' }
  | { achou: false; motivo: 'sem-descricao'; titulo: string | null };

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
  if (!fam || (d.length === 6 && !titulo)) return { achou: false, motivo: 'nao-achou' };
  if (!fam.descricao) return { achou: false, motivo: 'sem-descricao', titulo };
  return { achou: true, codigo: d, titulo, familia, tituloFamilia: fam.titulo, descricao: fam.descricao };
}

const semAcento = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Para quem sabe o nome da função mas não o número: "soldador" mostra os CBOs com esse nome.
export function cboPeloNome(tabela: TabelaCbo | null, nome: string, limite = 6): { codigo: string; titulo: string }[] {
  const termos = semAcento(nome).split(/\s+/).filter((t) => t.length > 1);
  if (!tabela || !termos.length) return [];
  const achados = new Map<string, { codigo: string; titulo: string; nota: number }>();
  const testar = (codigo: string, titulo: string, nome: string, extra: number) => {
    const t = semAcento(nome);
    if (!termos.every((x) => t.includes(x))) return;
    const nota = (t === termos.join(' ') ? 0 : t.startsWith(termos[0]) ? 1 : 2) + extra;
    const antes = achados.get(codigo);
    if (!antes || nota < antes.nota) achados.set(codigo, { codigo, titulo: extra ? `${nome} (${titulo})` : titulo, nota });
  };
  for (const [codigo, titulo] of Object.entries(tabela.ocupacoes)) testar(codigo, titulo, titulo, 0);
  // Nomes populares da mesma ocupação (ex.: "Auxiliar de serviços gerais"), que a CBO lista como sinônimos.
  for (const [codigo, lista] of Object.entries(tabela.sinonimos ?? {})) {
    const titulo = tabela.ocupacoes[codigo];
    if (titulo) for (const s of lista) testar(codigo, titulo, s, 0.5);
  }
  return [...achados.values()].sort((a, b) => a.nota - b.nota || a.titulo.length - b.titulo.length).slice(0, limite).map(({ codigo, titulo }) => ({ codigo, titulo }));
}
