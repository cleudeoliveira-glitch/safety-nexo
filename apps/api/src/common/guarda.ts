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
const CHAVE = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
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

// Diagnóstico: o Supabase Storage responde e a pasta (bucket) existe?
export async function conferirGuarda(): Promise<{ ok: boolean; motivo: string }> {
  if (!guardaNaNuvem) {
    if (CHAVE && ENDERECO.aviso) return { ok: false, motivo: ENDERECO.aviso };
    return { ok: false, motivo: 'Sem SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY: os arquivos ficam no disco do servidor e somem quando ele reinicia.' };
  }
  const obs = ENDERECO.aviso ? ` Funciona, mas vale corrigir: ${ENDERECO.aviso}` : '';
  try {
    const r = await fetch(`${URL_SB}/storage/v1/bucket/${BUCKET}`, { headers: cabecalho(), signal: AbortSignal.timeout(8000) });
    if (r.ok) return { ok: true, motivo: `Pasta "${BUCKET}" do Supabase Storage respondendo.${obs}` };
    const corpo = r.status === 400 || r.status === 404 ? await r.text() : '';
    if (/authorization|jwt|signature/i.test(corpo)) return { ok: false, motivo: `O Supabase Storage recusou o acesso: ${corpo.slice(0, 200)}` };
    if (r.status === 404 || r.status === 400) {
      // A pasta não existe: cria agora. Antes o Diagnóstico dava "ok" aqui e os envios falhavam sem ninguém ver.
      try {
        bucketPronto = null;
        await garantirBucket();
        return { ok: true, motivo: `A pasta "${BUCKET}" não existia e foi criada agora no Supabase Storage.${obs}` };
      } catch (e) {
        return { ok: false, motivo: `A pasta "${BUCKET}" não existe no Supabase Storage e não deu para criar: ${(e as Error).message}` };
      }
    }
    if (r.status === 401 || r.status === 403) return { ok: false, motivo: `O Supabase recusou a chave (${r.status}). Confira se o SUPABASE_SERVICE_ROLE_KEY no Render é a chave secreta (service_role ou sb_secret_...) do mesmo projeto de ${URL_SB}.` };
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
          await garantirBucket();
          r = await enviar();
          corpo = r.ok ? '' : await r.text();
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
      if (!r.ok) throw new Error(`arquivo não encontrado no Supabase Storage (${r.status})`);
      return Buffer.from(await r.arrayBuffer());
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
    if (guardaNaNuvem) { await fetch(urlObjeto(`${this.prefixo}/${caminho}`), { method: 'DELETE', headers: cabecalho() }); return; }
    await unlink(join(this.pastaLocal, caminho));
  }
}
