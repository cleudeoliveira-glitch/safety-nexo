import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { Armazem, criarFila, ItemFila, Legado } from '../../web/lib/fila-campo';

type Item = ItemFila & { titulo: string };
const item = (id: string, criadoEm: string): Item => ({ id, criadoEm, titulo: id });

function memoria(falhar = { gravar: false, ler: false }) {
  const m = new Map<string, Item>();
  const a: Armazem<Item> = {
    todos: async () => { if (falhar.ler) throw new Error('sem banco'); return [...m.values()]; },
    gravar: async (xs) => { if (falhar.gravar) throw new Error('sem banco'); for (const x of xs) m.set(x.id, x); },
    apagar: async (id) => { m.delete(id); },
  };
  return { a, m, falhar };
}
function local(inicial: Item[] | null) {
  let t: string | null = inicial ? JSON.stringify(inicial) : null;
  const l: Legado = { ler: () => t, gravar: (v) => { t = v; return true; }, apagar: () => { t = null; } };
  return { l, valor: () => t };
}

test('fila antiga do localStorage passa para o banco e só sai depois de gravada', async () => {
  const b = memoria(); const ls = local([item('b', '2026-12-02'), item('a', '2026-12-01')]);
  const f = criarFila(b.a, ls.l);
  assert.deepEqual((await f.ler()).map((x) => x.id), ['a', 'b']);
  assert.equal(b.m.size, 2);
  assert.equal(ls.valor(), null);
});

test('banco falhando: nada some do localStorage', async () => {
  const b = memoria({ gravar: true, ler: true }); const ls = local([item('a', '2026-12-01')]);
  const f = criarFila(b.a, ls.l);
  assert.deepEqual((await f.ler()).map((x) => x.id), ['a']);
  assert.notEqual(ls.valor(), null);
  await f.guardar(item('c', '2026-12-03'));
  assert.deepEqual((await f.ler()).map((x) => x.id), ['a', 'c']);
  await f.remover('a');
  assert.deepEqual((await f.ler()).map((x) => x.id), ['c']);
});

test('guardar, marcar erro, tirar erro e remover', async () => {
  const b = memoria(); const f = criarFila(b.a, local(null).l);
  await f.guardar(item('x', '2026-12-05'));
  await f.mudar('x', (i) => ({ ...i, erro: 'CPF inválido' }));
  assert.equal((await f.ler())[0].erro, 'CPF inválido');
  await f.mudar('x', (i) => ({ ...i, erro: undefined }));
  assert.equal((await f.ler())[0].erro, undefined);
  await f.remover('x');
  assert.equal((await f.ler()).length, 0);
});

test('mesmo registro no localStorage e no banco não aparece duas vezes', async () => {
  const b = memoria(); b.m.set('a', item('a', '2026-12-01'));
  const ls = local([item('a', '2026-12-01')]); b.falhar.gravar = true;
  const f = criarFila(b.a, ls.l);
  assert.equal((await f.ler()).length, 1);
});
