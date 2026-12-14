// Fila do Modo Campo: o que foi preenchido sem internet e ainda não chegou ao sistema.
// Fica no IndexedDB. A fila antiga, do localStorage, é trazida na primeira leitura e só
// sai de lá depois que o IndexedDB confirmou a gravação. Sem IndexedDB, continua no localStorage.
export type ItemFila = { id: string; criadoEm: string; erro?: string };

// Onde a fila fica (IndexedDB no navegador; em memória nos testes).
export type Armazem<T extends ItemFila> = {
  todos(): Promise<T[]>;
  gravar(itens: T[]): Promise<void>; // tudo numa transação só
  apagar(id: string): Promise<void>;
};
// O localStorage, usado antes desta mudança e como reserva.
export type Legado = { ler(): string | null; gravar(texto: string): boolean; apagar(): void };

const lerLegado = <T,>(l: Legado): T[] => {
  try { const t = l.ler(); const v = t ? JSON.parse(t) : []; return Array.isArray(v) ? v : []; } catch { return []; }
};
const porData = <T extends ItemFila>(a: T, b: T) => a.criadoEm.localeCompare(b.criadoEm);

export function criarFila<T extends ItemFila>(armazem: Armazem<T>, legado: Legado) {
  // Traz o que estava no localStorage. Se o IndexedDB falhar, nada sai de lá.
  async function trazerLegado(): Promise<boolean> {
    const antigos = lerLegado<T>(legado);
    if (!antigos.length) return true;
    try { await armazem.gravar(antigos); legado.apagar(); return true; } catch { return false; }
  }

  async function ler(): Promise<T[]> {
    await trazerLegado();
    try {
      const doBanco = await armazem.todos();
      // O que ainda estiver no localStorage (IndexedDB falhou) aparece também, sem repetir.
      const ids = new Set(doBanco.map((x) => x.id));
      return [...doBanco, ...lerLegado<T>(legado).filter((x) => !ids.has(x.id))].sort(porData);
    } catch { return lerLegado<T>(legado).sort(porData); }
  }

  async function guardar(item: T) {
    try { await armazem.gravar([item]); return; } catch { /* sem IndexedDB: tenta o localStorage */ }
    if (!legado.gravar(JSON.stringify([...lerLegado<T>(legado).filter((x) => x.id !== item.id), item]))) {
      throw new Error('O aparelho está sem espaço para guardar. Libere espaço e tente de novo.');
    }
  }

  async function remover(id: string) {
    await armazem.apagar(id).catch(() => undefined);
    const antigos = lerLegado<T>(legado);
    if (antigos.some((x) => x.id === id)) legado.gravar(JSON.stringify(antigos.filter((x) => x.id !== id)));
  }

  async function mudar(id: string, f: (x: T) => T) {
    const atual = (await ler()).find((x) => x.id === id);
    if (atual) await guardar(f(atual));
  }

  return { ler, guardar, remover, mudar };
}
