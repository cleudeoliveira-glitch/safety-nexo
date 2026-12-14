// Banco do aparelho (IndexedDB) usado pelo Modo Campo: fotos da inspeção e a fila do que falta enviar.
// Aguenta muito mais que o localStorage e o navegador não descarta um registro pela metade.
const BANCO = 'safety-nexo-campo';
export const LOJAS = { fotos: 'fotos', pendentes: 'pendentes' } as const;
type Loja = (typeof LOJAS)[keyof typeof LOJAS];

function abrir(): Promise<IDBDatabase> {
  return new Promise((ok, falha) => {
    if (typeof indexedDB === 'undefined') { falha(new Error('Este navegador não tem IndexedDB.')); return; }
    // Versão 2: a fila de pendentes entrou junto das fotos (versão 1). Nada da versão 1 é apagado.
    const r = indexedDB.open(BANCO, 2);
    r.onupgradeneeded = () => {
      for (const loja of Object.values(LOJAS)) if (!r.result.objectStoreNames.contains(loja)) r.result.createObjectStore(loja);
    };
    r.onsuccess = () => {
      // Outra aba precisa atualizar o banco: fecha esta conexão para não travar a outra.
      r.result.onversionchange = () => r.result.close();
      ok(r.result);
    };
    r.onerror = () => falha(r.error);
  });
}

// Uma transação: só termina (ok) depois que o navegador confirmou a gravação.
export async function usarLoja<T>(loja: Loja, modo: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const db = await abrir();
  return new Promise((ok, falha) => {
    const t = db.transaction(loja, modo);
    const req = f(t.objectStore(loja));
    t.oncomplete = () => { ok(req ? req.result : undefined); db.close(); };
    t.onerror = () => { falha(t.error); db.close(); };
    t.onabort = () => { falha(t.error ?? new Error('Gravação cancelada pelo navegador.')); db.close(); };
  });
}
