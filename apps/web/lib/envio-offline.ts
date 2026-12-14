// Peças comuns dos envios feitos sem internet (Modo Campo e rosto).

// Código único do envio: vai junto para o servidor e impede registro duplicado se o envio se repetir.
export const novoIdEnvio = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`);

// Só uma aba (ou janela) do aparelho envia por vez. Mesmo assim, o código de envio impede duplicar no servidor.
export async function umaAbaPorVez<T>(nome: string, fazer: () => Promise<T>, vazio: T): Promise<T> {
  const travas = typeof navigator !== 'undefined' ? (navigator as Navigator & { locks?: LockManager }).locks : undefined;
  if (!travas) return fazer();
  return travas.request(nome, { ifAvailable: true }, async (trava) => (trava ? fazer() : vazio));
}

