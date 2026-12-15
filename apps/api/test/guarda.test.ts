// Guarda de arquivos no Supabase Storage: a chave tem que ir também no Authorization, senão o Storage
// responde 400 "headers must have required property 'authorization'" (erro visto ao trazer PGR antigo).
import { test } from 'node:test';
import { strict as assert } from 'node:assert';

test('Grava no Storage com a chave nova (sb_secret_) mandando apikey e Authorization', async () => {
  process.env.SUPABASE_URL = 'https://abcdefghijklmnopqrst.supabase.co';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'sb_secret_chave-de-teste';
  const pedidos: { url: string; headers: Record<string, string> }[] = [];
  const original = globalThis.fetch;
  // Imita o Storage: sem Authorization, recusa do mesmo jeito que o Supabase recusou no site.
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    const headers = (init?.headers ?? {}) as Record<string, string>;
    pedidos.push({ url: String(url), headers });
    const temAuth = Object.keys(headers).some((h) => h.toLowerCase() === 'authorization');
    if (!temAuth) return new Response(JSON.stringify({ statusCode: '400', message: "headers must have required property 'authorization'" }), { status: 400 });
    return new Response('{}', { status: 200 });
  }) as typeof fetch;
  try {
    const { Guarda, guardaNaNuvem } = await import('../src/common/guarda');
    assert.equal(guardaNaNuvem, true);
    await new Guarda('importacoes', '/tmp/nao-usado').gravar('empresa1/pgr.pdf', Buffer.from('%PDF-1.4'), 'application/pdf');
    const envio = pedidos.find((p) => p.url.includes('/storage/v1/object/'));
    assert.ok(envio, 'o arquivo foi enviado');
    assert.equal(envio!.headers.Authorization, 'Bearer sb_secret_chave-de-teste');
    assert.equal(envio!.headers.apikey, 'sb_secret_chave-de-teste');
  } finally {
    globalThis.fetch = original;
  }
});

test('Chave antiga (JWT) também vai nos dois cabeçalhos', async () => {
  const { cabecalhoSupabase } = await import('../src/common/guarda');
  assert.deepEqual(cabecalhoSupabase('eyJabc'), { apikey: 'eyJabc', Authorization: 'Bearer eyJabc' });
});

// Visto no site (2026-12-15): a pasta "safety-nexo" não existia no Storage e logo da empresa e foto do slide
// davam erro. A primeira tentativa de criar a pasta tinha sido recusada e ficava lembrada até o servidor reiniciar.
test('Pasta (bucket) que não existe é criada na hora e o arquivo sobe', async () => {
  let existe = false;
  const original = globalThis.fetch;
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    const u = String(url);
    if (u.endsWith('/storage/v1/bucket') && init?.method === 'POST') { existe = true; return new Response('{"name":"safety-nexo"}', { status: 200 }); }
    if (u.includes('/storage/v1/object/') && !existe) return new Response(JSON.stringify({ statusCode: '404', error: 'Bucket not found', message: 'Bucket not found', code: 'NoSuchBucket' }), { status: 400 });
    return new Response('{}', { status: 200 });
  }) as typeof fetch;
  try {
    const { Guarda } = await import('../src/common/guarda');
    await new Guarda('logos', '/tmp/nao-usado').gravar('empresa-1.png', Buffer.from('png'), 'image/png');
    assert.equal(existe, true);
  } finally {
    globalThis.fetch = original;
  }
});

test('Se o Storage recusar o arquivo, o erro diz o motivo (vai para o Diagnóstico)', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = (async (url: string) => String(url).includes('/storage/v1/object/')
    ? new Response('{"message":"Payload too large"}', { status: 413 })
    : new Response('{}', { status: 200 })) as typeof fetch;
  try {
    const { Guarda } = await import('../src/common/guarda');
    await assert.rejects(new Guarda('logos', '/tmp/x').gravar('a.png', Buffer.from('x'), 'image/png'), /413.*Payload too large/);
  } finally {
    globalThis.fetch = original;
  }
});
