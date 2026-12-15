import { caixaPlano } from './plano';
import { mkdir, readFile, unlink, writeFile } from 'fs/promises';
import { dirname, join } from 'path';

// Onde ficam os arquivos (logos e documentos).
// Com SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY: no Supabase Storage (bucket privado), que não se perde quando o servidor reinicia.
// Sem elas: numa pasta do disco (uso local).

// Endereço do Supabase (https://<ref>.supabase.co). Se o SUPABASE_URL do Render estiver vazio ou com um texto
// que não é endereço (já aconteceu de colarem a dica "Project Settings > API > Project URL."), o endereço é
// montado a partir do DATABASE_URL, que no pooler do Supabase traz o ref no usuário (postgres.<ref>).
export function enderecoSupabase(env: NodeJS.ProcessEnv = process.env): { url?: string; aviso?: string } {
  const bruto = env.SUPABASE_URL?.trim();
  if (bruto) {
    try {
      const u = new URL(bruto);
      if (u.protocol === 'https:' || u.protocol === 'http:') return { url: u.origin };
    } catch { /* não é endereço: tenta o DATABASE_URL abaixo */ }
  }
  const ref = refDoBanco(env.DATABASE_URL);
  const url = ref ? `https://${ref}.supabase.co` : undefined;
  if (!bruto) return { url };
  const errado = `o SUPABASE_URL no Render está "${bruto.slice(0, 60)}", que não é um endereço (o certo é https://xxxx.supabase.co)`;
  return { url, aviso: url ? `Usando ${url}, tirado do DATABASE_URL, porque ${errado}.` : `Não dá para guardar arquivos: ${errado}.` };
}

function refDoBanco(dbUrl?: string): string | undefined {
  if (!dbUrl) return undefined;
  try {
    const u = new URL(dbUrl);
    const doUsuario = /^postgres\.([a-z0-9]{15,30})$/i.exec(decodeURIComponent(u.username))?.[1];
    const doHost = /^db\.([a-z0-9]{15,30})\.supabase\.co$/i.exec(u.hostname)?.[1];
    return (doUsuario ?? doHost)?.toLowerCase();
  } catch { return undefined; }
}

const ENDERECO = enderecoSupabase();
const URL_SB = ENDERECO.url;
// Limpa o que costuma vir grudado quando a chave é colada no Render: aspas, "Bearer " na frente,
// espaço ou quebra de linha no meio (a chave JWT é comprida e às vezes quebra em duas linhas ao copiar).
export function limparChave(bruta?: string): string | undefined {
  if (!bruta) return undefined;
  let c = bruta.trim().replace(/^["'`]+|["'`]+$/g, '').trim();
  c = c.replace(/^bearer\s+/i, '').replace(/^(SUPABASE_SERVICE_ROLE_KEY|service_role|secret)\s*[=:]\s*/i, '');
  c = c.replace(/\s+/g, '');
  return c || undefined;
}

const refDoEndereco = (url?: string) => (url ? /^https?:\/\/([a-z0-9]{15,30})\.supabase\.co$/i.exec(url)?.[1]?.toLowerCase() : undefined);

// Diz que tipo de chave está no Render, sem mostrar a chave inteira, e se ela serve para o Storage.
// A chave antiga (JWT "eyJ...") traz dentro o projeto (ref) e o papel (role): dá para conferir os dois.
// A chave nova (sb_secret_...) não traz o projeto: só o Supabase sabe de qual projeto ela é.
export function descreverChave(chave: string | undefined, url: string | undefined): { tipo: string; problema?: string } {
  if (!chave) return { tipo: 'nenhuma', problema: 'o SUPABASE_SERVICE_ROLE_KEY está vazio no Render' };
  const ponta = chave.length > 12 ? `${chave.slice(0, chave.startsWith('sb_') ? 14 : 6)}…${chave.slice(-4)}` : '(curta demais)';
  if (chave.startsWith('sb_secret_')) return { tipo: `chave secreta nova (${ponta}, ${chave.length} letras)` };
  if (chave.startsWith('sb_publishable_')) return { tipo: `chave pública (${ponta})`, problema: 'no Render está a chave PÚBLICA (sb_publishable_), e o motor precisa da SECRETA (sb_secret_ ou a service_role)' };
  const partes = chave.split('.');
  if (partes.length === 3 && chave.startsWith('eyJ')) {
    try {
      const dados = JSON.parse(Buffer.from(partes[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')) as { role?: string; ref?: string };
      const tipo = `chave antiga JWT (${ponta}, papel ${dados.role ?? '?'}, projeto ${dados.ref ?? '?'})`;
      if (dados.role && dados.role !== 'service_role') return { tipo, problema: `a chave no Render é a "${dados.role}", e o motor precisa da "service_role"` };
      const refUrl = refDoEndereco(url);
      if (dados.ref && refUrl && dados.ref.toLowerCase() !== refUrl) return { tipo, problema: `a chave é do projeto ${dados.ref}, mas o endereço é do projeto ${refUrl}; as duas têm que ser do mesmo projeto` };
      return { tipo };
    } catch { /* cai no aviso abaixo */ }
  }
  if (chave.startsWith('eyJ')) return { tipo: `começa como JWT (${ponta}) mas está incompleta`, problema: 'a chave no Render parece cortada ou com pedaço faltando (uma chave JWT tem três partes separadas por ponto)' };
  return { tipo: `texto que não é chave do Supabase (${ponta})`, problema: 'o que está no Render não parece uma chave do Supabase (deveria começar com sb_secret_ ou eyJ)' };
}

const CHAVE = limparChave(process.env.SUPABASE_SERVICE_ROLE_KEY);
const BUCKET = process.env.SUPABASE_BUCKET ?? 'safety-nexo';
export const guardaNaNuvem = !!(URL_SB && CHAVE);
if (ENDERECO.aviso) console.warn(`[guarda] ${ENDERECO.aviso}`);

// A chave vai sempre nos dois cabeçalhos, apikey e Authorization, do mesmo jeito que a biblioteca oficial do
// Supabase faz. O Storage exige o Authorization: sem ele responde 400 "headers must have required property
// 'authorization'". Com a chave nova (sb_secret_...) repetida no Authorization, o próprio Supabase troca por um
// passe interno de serviço antes de chegar ao Storage; com a chave antiga (JWT "eyJ...") ela já é o passe.
export const cabecalhoSupabase = (chave: string): Record<string, string> => ({ apikey: chave, Authorization: `Bearer ${chave}` });
const cabecalho = () => cabecalhoSupabase(CHAVE!);
const urlObjeto = (caminho: string) => `${URL_SB}/storage/v1/object/${BUCKET}/${caminho.split('/').map(encodeURIComponent).join('/')}`;

// Cria a pasta (bucket) privada no Supabase. Só fica lembrado quando deu certo (ou ela já existia):
// antes, uma primeira tentativa recusada ficava guardada até o servidor reiniciar, e nenhum arquivo subia
// ("Bucket not found" em logos, fotos dos slides, ASO etc.).
let bucketPronto: Promise<void> | null = null;
function garantirBucket(): Promise<void> {
  bucketPronto ??= (async () => {
    const r = await fetch(`${URL_SB}/storage/v1/bucket`, {
      method: 'POST', headers: { ...cabecalho(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: BUCKET, name: BUCKET, public: false }),
    });
    if (r.ok) return;
    const corpo = await r.text();
    if (/already exists|Duplicate|409/i.test(corpo) || r.status === 409) return;
    throw new Error(`Supabase Storage não criou a pasta "${BUCKET}" (${r.status}): ${corpo.slice(0, 200)}`);
  })().catch((e) => { bucketPronto = null; throw e; });
  return bucketPronto;
}
const semBucket = (status: number, corpo: string) => (status === 400 || status === 404) && /bucket not found|NoSuchBucket/i.test(corpo);

// O Storage recusou a CHAVE (não o arquivo). "Invalid Compact JWS" quer dizer que chegou ao Storage algo que não é
// um passe válido: o Supabase só troca a chave sb_secret_ por um passe quando ela é uma chave ativa DESTE projeto.
// Então é chave de outro projeto, chave apagada/trocada no Supabase, ou texto errado colado no Render.
export const recusouAChave = (status: number, corpo: string) =>
  status === 401 || status === 403 || /Invalid Compact JWS|invalid signature|jwt (malformed|expired)|"code":"AccessDenied"|Unauthorized/i.test(corpo);

// O que dizer ao ADM quando o Storage recusa a chave: o tipo de chave que está no Render e o que pôr no lugar.
export function explicarRecusa(corpo: string): string {
  const d = descreverChave(CHAVE, URL_SB);
  const ref = refDoEndereco(URL_SB) ?? 'do banco';
  const causa = d.problema
    ? `Achei o motivo: ${d.problema}.`
    : /Invalid Compact JWS/i.test(corpo) && CHAVE?.startsWith('sb_secret_')
      ? `A chave no Render (${d.tipo}) não é aceita pelo projeto ${ref}: ou ela é de outro projeto do Supabase, ou foi apagada/trocada lá.`
      : `A chave no Render (${d.tipo}) não é aceita pelo projeto ${ref}.`;
  return `O Supabase Storage recusou a chave do servidor (${corpo.slice(0, 120)}). ${causa} ` +
    `Para resolver: no Supabase do projeto ${ref}, abra Project Settings > API Keys, copie a chave secreta (aba "Legacy API Keys" > service_role, que começa com eyJ, ou uma sb_secret_ ativa) e cole no Render em safety-nexo-api > Environment > SUPABASE_SERVICE_ROLE_KEY, sem aspas e sem espaço. ` +
    `Enquanto isso os arquivos novos ficam guardados no banco e nenhum cliente vê erro.`;
}

// ---------- Reserva no banco ----------
// Quando o Storage recusa a chave, o arquivo vai para a tabela ArquivoReserva (no próprio banco do Supabase)
// e o cliente não vê erro. Quando a chave volta a funcionar, o Diagnóstico passa os arquivos para o Storage.
type Banco = {
  $executeRawUnsafe(sql: string, ...v: unknown[]): Promise<number>;
  $queryRawUnsafe<T = unknown>(sql: string, ...v: unknown[]): Promise<T>;
};
let banco: Banco | null = null;
export function ligarReserva(b: Banco) { banco = b; }
let ultimaRecusa: string | null = null;

async function guardarNaReserva(caminho: string, conteudo: Buffer, mime: string) {
  await banco!.$executeRawUnsafe(
    'INSERT INTO "ArquivoReserva" ("caminho","conteudo","mime") VALUES ($1,$2,$3) ON CONFLICT ("caminho") DO UPDATE SET "conteudo"=EXCLUDED."conteudo","mime"=EXCLUDED."mime","createdAt"=now()',
    caminho, conteudo, mime,
  );
}
async function lerDaReserva(caminho: string): Promise<Buffer | null> {
  if (!banco) return null;
  try {
    const r = await banco.$queryRawUnsafe<{ conteudo: Uint8Array }[]>('SELECT "conteudo" FROM "ArquivoReserva" WHERE "caminho"=$1', caminho);
    return r[0] ? Buffer.from(r[0].conteudo) : null;
  } catch { return null; }
}
async function apagarDaReserva(caminho: string) {
  if (banco) await banco.$executeRawUnsafe('DELETE FROM "ArquivoReserva" WHERE "caminho"=$1', caminho).catch(() => undefined);
}
async function resumoDaReserva(): Promise<{ qtd: number; mb: number }> {
  if (!banco) return { qtd: 0, mb: 0 };
  try {
    const r = await banco.$queryRawUnsafe<{ qtd: bigint | number; bytes: bigint | number | null }[]>('SELECT count(*) AS qtd, sum(octet_length("conteudo")) AS bytes FROM "ArquivoReserva"');
    return { qtd: Number(r[0]?.qtd ?? 0), mb: Math.round((Number(r[0]?.bytes ?? 0) / 1048576) * 10) / 10 };
  } catch { return { qtd: 0, mb: 0 }; }
}

// Com o Storage funcionando, leva para lá o que ficou no banco (de 20 em 20, a cada conferência do Diagnóstico).
async function esvaziarReserva(): Promise<number> {
  if (!banco || !guardaNaNuvem) return 0;
  let levados = 0;
  try {
    const linhas = await banco.$queryRawUnsafe<{ caminho: string; conteudo: Uint8Array; mime: string }[]>('SELECT "caminho","conteudo","mime" FROM "ArquivoReserva" ORDER BY "createdAt" LIMIT 20');
    for (const l of linhas) {
      const r = await fetch(urlObjeto(l.caminho), { method: 'POST', headers: { ...cabecalho(), 'Content-Type': l.mime, 'x-upsert': 'true' }, body: new Uint8Array(l.conteudo) });
      if (!r.ok) break;
      await apagarDaReserva(l.caminho);
      levados++;
    }
  } catch { /* tenta de novo na próxima conferência */ }
  return levados;
}

async function comReserva(motivo: string): Promise<string> {
  const { qtd, mb } = await resumoDaReserva();
  return qtd ? `${motivo} Hoje há ${qtd} arquivo(s) (${mb} MB) guardados no banco esperando a chave certa.` : motivo;
}

// Diagnóstico: o Supabase Storage responde e a pasta (bucket) existe?
export async function conferirGuarda(): Promise<{ ok: boolean; motivo: string }> {
  if (!guardaNaNuvem) {
    if (CHAVE && ENDERECO.aviso) return { ok: false, motivo: ENDERECO.aviso };
    return { ok: false, motivo: 'Sem SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY: os arquivos ficam no disco do servidor e somem quando ele reinicia.' };
  }
  const obs = ENDERECO.aviso ? ` Funciona, mas vale corrigir: ${ENDERECO.aviso}` : '';
  try {
    const r = await fetch(`${URL_SB}/storage/v1/bucket/${BUCKET}`, { headers: cabecalho(), signal: AbortSignal.timeout(8000) });
    if (r.ok) {
      ultimaRecusa = null;
      const levados = await esvaziarReserva();
      const { qtd } = await resumoDaReserva();
      const reserva = levados || qtd ? ` ${levados} arquivo(s) guardados no banco foram passados agora para o Storage${qtd ? `; faltam ${qtd}, que vão na próxima conferência` : ''}.` : '';
      return { ok: true, motivo: `Pasta "${BUCKET}" do Supabase Storage respondendo.${reserva}${obs}` };
    }
    const corpo = r.status === 400 || r.status === 404 ? await r.text() : '';
    if (recusouAChave(r.status, corpo) || /authorization|jwt|signature|Compact JWS/i.test(corpo)) return { ok: false, motivo: await comReserva(explicarRecusa(corpo)) };
    if (r.status === 404 || r.status === 400) {
      // A pasta não existe: cria agora. Antes o Diagnóstico dava "ok" aqui e os envios falhavam sem ninguém ver.
      try {
        bucketPronto = null;
        await garantirBucket();
        return { ok: true, motivo: `A pasta "${BUCKET}" não existia e foi criada agora no Supabase Storage.${obs}` };
      } catch (e) {
        const msg = (e as Error).message;
        if (recusouAChave(0, msg)) return { ok: false, motivo: await comReserva(explicarRecusa(msg)) };
        return { ok: false, motivo: `A pasta "${BUCKET}" não existe no Supabase Storage e não deu para criar: ${msg}` };
      }
    }
    if (r.status === 401 || r.status === 403) return { ok: false, motivo: await comReserva(explicarRecusa(await r.text())) };
    return { ok: false, motivo: `O Supabase Storage respondeu ${r.status}: ${(await r.text()).slice(0, 200)}` };
  } catch (e) {
    return { ok: false, motivo: `O Supabase Storage não respondeu: ${(e as Error).message}` };
  }
}

export class Guarda {
  constructor(private readonly prefixo: string, private readonly pastaLocal: string) {}

  async gravar(caminho: string, conteudo: Buffer, mime = 'application/octet-stream') {
    if (guardaNaNuvem) {
      const enviar = () => fetch(urlObjeto(`${this.prefixo}/${caminho}`), { method: 'POST', headers: { ...cabecalho(), 'Content-Type': mime, 'x-upsert': 'true' }, body: new Uint8Array(conteudo) });
      await garantirBucket().catch(() => undefined); // se falhar aqui, tenta de novo abaixo e mostra o motivo
      let r = await enviar();
      if (!r.ok) {
        let corpo = await r.text();
        if (semBucket(r.status, corpo)) {
          // A pasta sumiu ou nunca foi criada: cria agora e manda de novo.
          bucketPronto = null;
          try {
            await garantirBucket();
            r = await enviar();
            corpo = r.ok ? '' : await r.text();
          } catch (e) { corpo = (e as Error).message; } // ex.: a pasta não foi criada porque a chave foi recusada
        }
        if (!r.ok && recusouAChave(r.status, corpo) && banco) {
          // A chave do Render não serve: guarda no banco para o cliente não perder o arquivo nem ver erro.
          await guardarNaReserva(`${this.prefixo}/${caminho}`, conteudo, mime);
          if (ultimaRecusa !== corpo) console.warn(`[guarda] ${explicarRecusa(corpo)}`);
          ultimaRecusa = corpo;
          return;
        }
        if (!r.ok) throw new Error(`Supabase Storage recusou o arquivo (${r.status}): ${corpo.slice(0, 300)}`);
      }
      return;
    }
    const destino = join(this.pastaLocal, caminho);
    await mkdir(dirname(destino), { recursive: true });
    await writeFile(destino, conteudo);
  }

  async ler(caminho: string): Promise<Buffer> {
    if (guardaNaNuvem) {
      const r = await fetch(urlObjeto(`${this.prefixo}/${caminho}`), { headers: cabecalho() });
      if (r.ok) return Buffer.from(await r.arrayBuffer());
      const daReserva = await lerDaReserva(`${this.prefixo}/${caminho}`);
      if (daReserva) return daReserva;
      throw new Error(`arquivo não encontrado no Supabase Storage (${r.status})`);
    }
    return readFile(join(this.pastaLocal, caminho));
  }

  // Dentro de uma exclusão feita pelo usuário, o arquivo não sai na hora: fica guardado junto com o item na Lixeira
  // e só é apagado de vez quando a Lixeira é esvaziada (30 dias) ou quando o item sai dela.
  async apagar(caminho: string) {
    const lixeira = caixaPlano.getStore()?.lixeira;
    if (lixeira) { lixeira.arquivos.push({ prefixo: this.prefixo, pastaLocal: this.pastaLocal, caminho }); return; }
    return this.apagarDeVez(caminho);
  }

  async apagarDeVez(caminho: string) {
    if (guardaNaNuvem) {
      await apagarDaReserva(`${this.prefixo}/${caminho}`);
      await fetch(urlObjeto(`${this.prefixo}/${caminho}`), { method: 'DELETE', headers: cabecalho() });
      return;
    }
    await unlink(join(this.pastaLocal, caminho));
  }
}
