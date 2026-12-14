import { createHash, randomBytes } from 'node:crypto';
import type { LinhaPlanilha } from '../conectores/planilha';

// Chave da API aberta: "snx_" + 43 letras/números. Só o sha256 fica no banco.
export const PREFIXO_CHAVE = 'snx_';
export const LIMITE_CHAVES = 5;
export const LIMITE_LINHAS = 2000;

export const gerarChave = () => PREFIXO_CHAVE + randomBytes(32).toString('base64url');
export const resumoChave = (chave: string) => createHash('sha256').update(chave).digest('hex');
export const formatoValido = (chave: string) => /^snx_[A-Za-z0-9_-]{43}$/.test(chave);
// O que aparece na lista para a pessoa reconhecer a chave (nunca a chave inteira).
export const prefixoVisivel = (chave: string) => `${chave.slice(0, 10)}…`;

export function chaveDoCabecalho(autorizacao: unknown): string | null {
  const [tipo, valor] = String(autorizacao ?? '').trim().split(/\s+/);
  if (tipo?.toLowerCase() !== 'bearer' || !valor || !formatoValido(valor)) return null;
  return valor;
}

// Os campos que a folha manda, com os mesmos nomes da planilha de importação.
export const CAMPOS_COLABORADOR = ['nome', 'cpf', 'cargo', 'cbo', 'matricula', 'admissao', 'ghe'] as const;

// Converte o JSON da folha nas mesmas linhas da planilha: passa pela mesma conferência (CPF, data, GHE, repetidos).
export function linhasDoJson(colaboradores: unknown): LinhaPlanilha[] {
  if (!Array.isArray(colaboradores)) throw new Error('Mande "colaboradores" como uma lista.');
  if (!colaboradores.length) throw new Error('A lista "colaboradores" está vazia.');
  if (colaboradores.length > LIMITE_LINHAS) throw new Error(`Mande no máximo ${LIMITE_LINHAS} colaboradores por vez.`);
  return colaboradores.map((c, i) => {
    const valores: LinhaPlanilha['valores'] = {};
    if (c && typeof c === 'object') {
      for (const campo of CAMPOS_COLABORADOR) {
        const v = (c as Record<string, unknown>)[campo];
        if (v === null || v === undefined || v === '') continue;
        valores[campo] = typeof v === 'number' ? String(v) : typeof v === 'string' ? v.slice(0, 300) : null;
      }
    }
    return { linha: i + 1, valores };
  });
}

// Limite simples por chave: 120 pedidos por minuto, para um erro na folha não derrubar o motor.
export class Limitador {
  private janelas = new Map<string, { inicio: number; total: number }>();
  constructor(private readonly maximo = 120, private readonly janelaMs = 60_000) {}
  permite(id: string, agora = Date.now()) {
    const j = this.janelas.get(id);
    if (!j || agora - j.inicio >= this.janelaMs) { this.janelas.set(id, { inicio: agora, total: 1 }); return true; }
    j.total += 1;
    return j.total <= this.maximo;
  }
}
