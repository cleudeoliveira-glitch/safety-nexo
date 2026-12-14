// Trabalho de campo sem internet: o que a tela /campo precisa fica guardado no aparelho.
import { buscarConteudoOperacao, buscarModelosChecklist, criarApr, criarDds, criarInspecao, enviarFotosInspecao, estoque, listarColaboradores, listarDds, listarEmpresas, listarTurmas, ModeloChecklist, prevencao, rosto, TemaDds } from './api';
import { apagarFotos, lerFotos } from './fotos-offline';
import { carregarFaceApi, configRosto } from './rosto';
import { guardarRostosCampo } from './rosto-offline';
import { novoIdEnvio, umaAbaPorVez } from './envio-offline';
import { LOJAS, usarLoja } from './banco-campo';
import { criarFila } from './fila-campo';

const BASE = 'safety-nexo:campo';
const PENDENTES = 'safety-nexo:campo-pendentes';

export type BaseRosto = {
  colaboradores: { id: string; nome: string; cargo: string }[]; // só quem tem o rosto cadastrado
  estoque: { id: string; epi: string; ca: string; tamanho: string | null; quantidade: number }[];
  dds: { id: string; tema: string; data: string }[];
  turmas: { id: string; nome: string; norma: string | null }[];
};
export type BaseCampo = {
  empresas: { id: string; razaoSocial: string; localPadrao?: string | null }[]; modelos: ModeloChecklist[]; rosto?: Record<string, BaseRosto>; atualizadoEm: string;
  temasDds?: TemaDds[]; // biblioteca de DDS, para abrir o tema do dia sem internet
  pessoas?: Record<string, { id: string; nome: string; cargo: string }[]>; // funcionários de cada empresa (lista de presença do DDS)
};
export type Pendente = {
  id: string; tipo: 'inspecao' | 'apr' | 'dds'; empresaId: string; empresaNome: string; titulo: string; criadoEm: string;
  dados: Record<string, unknown>; erro?: string;
};

const ler = <T,>(chave: string, padrao: T): T => { try { const b = localStorage.getItem(chave); return b ? (JSON.parse(b) as T) : padrao; } catch { return padrao; } };
const gravar = (chave: string, v: unknown) => { try { localStorage.setItem(chave, JSON.stringify(v)); return true; } catch { return false; } };

export const lerBase = () => ler<BaseCampo | null>(BASE, null);

// Fila do que falta enviar: no IndexedDB do aparelho (ver fila-campo.ts).
const fila = criarFila<Pendente>(
  {
    todos: async () => ((await usarLoja(LOJAS.pendentes, 'readonly', (s) => s.getAll())) as Pendente[] | undefined) ?? [],
    gravar: async (itens) => { await usarLoja(LOJAS.pendentes, 'readwrite', (s) => { for (const i of itens) s.put(i, i.id); }); },
    apagar: async (id) => { await usarLoja(LOJAS.pendentes, 'readwrite', (s) => s.delete(id)); },
  },
  {
    ler: () => { try { return localStorage.getItem(PENDENTES); } catch { return null; } },
    gravar: (t) => { try { localStorage.setItem(PENDENTES, t); return true; } catch { return false; } },
    apagar: () => { try { localStorage.removeItem(PENDENTES); } catch { /* nada */ } },
  },
);
export const lerPendentes = () => fila.ler();
export const esquecerBase = () => { try { localStorage.removeItem(BASE); } catch { /* nada */ } };

// Com internet: baixa empresas e checklists para usar depois sem sinal.
export async function prepararCampo(): Promise<BaseCampo> {
  const [empresas, modelos, conteudo] = await Promise.all([listarEmpresas(), buscarModelosChecklist(), buscarConteudoOperacao().catch(() => null)]);
  const pessoas: Record<string, { id: string; nome: string; cargo: string }[]> = {};
  await Promise.all(empresas.map((e) => listarColaboradores(e.id).then((cs) => { pessoas[e.id] = cs.map((c) => ({ id: c.id, nome: c.nome, cargo: c.cargo })); }).catch(() => undefined)));
  // Para o rosto sem internet: quem tem rosto, almoxarifado e DDS/turmas recentes de cada empresa.
  const rostoBase: Record<string, BaseRosto> = {};
  await Promise.all(empresas.map(async (e) => {
    try {
      const [cols, est, dds, turmas] = await Promise.all([rosto.listar(e.id), estoque.listar(e.id).catch(() => []), listarDds(e.id).catch(() => []), listarTurmas(e.id).catch(() => [])]);
      rostoBase[e.id] = {
        colaboradores: cols.filter((c) => c.cadastrado).map(({ id, nome, cargo }) => ({ id, nome, cargo })),
        estoque: est.filter((i) => i.ativo && !i.caVencido).map(({ id, epi, ca, tamanho, quantidade }) => ({ id, epi, ca, tamanho, quantidade })),
        dds: dds.slice(0, 20).map((d) => ({ id: d.id, tema: d.tema, data: d.data })),
        turmas: turmas.slice(0, 20).map((t) => ({ id: t.id, nome: t.nome, norma: t.norma ?? null })),
      };
      // Código do rosto de cada funcionário, para conferir a entrega de EPI sem internet.
      if (cols.some((c) => c.cadastrado)) await rosto.baseCampo(e.id).then((b) => guardarRostosCampo(e.id, b)).catch(() => undefined);
    } catch { /* empresa sem acesso ao rosto */ }
  }));
  const base: BaseCampo = { empresas: empresas.map((e) => ({ id: e.id, razaoSocial: e.razaoSocial, localPadrao: e.localPadrao ?? null })), modelos, rosto: rostoBase, atualizadoEm: new Date().toISOString(), temasDds: conteudo?.temasDds, pessoas };
  // Deixa o reconhecimento facial guardado no aparelho (modelos e configuração).
  configRosto().then(() => carregarFaceApi()).catch(() => undefined);
  gravar(BASE, base);
  return base;
}

export async function guardarPendente(p: Omit<Pendente, 'id' | 'criadoEm'>) {
  const novo: Pendente = { ...p, id: novoIdEnvio(), criadoEm: new Date().toISOString() };
  await fila.guardar(novo);
  return novo;
}

export const removerPendente = (id: string) => fila.remover(id);

const marcarErro = (id: string, erro: string) => fila.mudar(id, (x) => ({ ...x, erro }));

// Manda o que estava guardado. Erro de internet: tenta de novo depois. Erro de dado: fica marcado para corrigir.
// Cada registro leva o próprio código (idEnvio): se a internet cair no meio, o reenvio não cria outro.
let enviando = false;
export function enviarPendentes(): Promise<{ enviados: number; falhas: number }> {
  return umaAbaPorVez('safety-nexo-envio-campo', enviarAgora, { enviados: 0, falhas: 0 });
}
async function enviarAgora(): Promise<{ enviados: number; falhas: number }> {
  if (enviando || (typeof navigator !== 'undefined' && !navigator.onLine)) return { enviados: 0, falhas: 0 };
  enviando = true;
  let enviados = 0; let falhas = 0;
  try {
    for (const p of await lerPendentes()) {
      if (p.erro) { falhas++; continue; }
      try {
        if (p.tipo === 'inspecao') {
          const { abrirAcoes, ...dados } = p.dados as Parameters<typeof criarInspecao>[1] & { abrirAcoes?: boolean };
          // Reenvio da mesma inspeção devolve a que já está no sistema, sem criar outra.
          const feita = await criarInspecao(p.empresaId, { ...dados, idEnvio: p.id });
          // As ações não se repetem: o servidor pula as que já existem para essa inspeção.
          if (abrirAcoes && feita.itens.some((i) => i.resposta === 'NC')) await prevencao.acoesDaInspecao(p.empresaId, feita.id).catch(() => undefined);
          const fotos = await lerFotos(p.id).catch(() => []);
          // As fotos só saem do aparelho depois que o servidor confirmar que recebeu.
          if (fotos.length && !feita.fotos?.length) {
            try { await enviarFotosInspecao(p.empresaId, feita.id, fotos); }
            catch (e) {
              if (e instanceof TypeError) break; // sem conexão: a inspeção e as fotos continuam guardadas
              await marcarErro(p.id, `A inspeção já foi registrada, mas as fotos não subiram (${(e as Error).message}). As fotos continuam no aparelho: toque em tentar de novo.`); falhas++;
              continue;
            }
          }
          await removerPendente(p.id); enviados++;
          await apagarFotos(p.id);
          continue;
        }
        if (p.tipo === 'dds') await criarDds(p.empresaId, { ...(p.dados as Parameters<typeof criarDds>[1]), idEnvio: p.id });
        else await criarApr(p.empresaId, { ...(p.dados as Parameters<typeof criarApr>[1]), idEnvio: p.id });
        await removerPendente(p.id); enviados++;
      } catch (e) {
        if (e instanceof TypeError) break; // sem conexão: para e tenta depois
        await marcarErro(p.id, (e as Error).message); falhas++;
      }
    }
  } finally { enviando = false; }
  return { enviados, falhas };
}

export const tirarErro = (id: string) => fila.mudar(id, (x) => ({ ...x, erro: undefined }));
