import { RiscoParaDds, sugerirTemasDds } from '../operacao/sugestoes-dds';

// Programação da SIPAT sugerida pelos riscos dos GHEs (mesma lógica dos temas de DDS).
// Um tema por dia, do risco mais pesado para o mais leve. É sugestão: a pessoa inclui, troca ou ignora.
// A CIPA promove a SIPAT todo ano (NR-05, item 5.3.1, alínea i).
export type SugestaoSipat = { data: string; titulo: string; motivo: string; conteudo: string };

export function sugerirSipat(
  riscos: RiscoParaDds[],
  extras: { espacosConfinados: number; titulosExistentes: string[] },
  inicio: Date, fim: Date,
): SugestaoSipat[] {
  const dias: string[] = [];
  for (let d = new Date(inicio); d <= fim && dias.length < 5; d = new Date(d.getTime() + 86_400_000)) dias.push(d.toISOString().slice(0, 10));
  if (!dias.length) return [];
  const ja = new Set(extras.titulosExistentes.map((t) => t.trim().toLowerCase()));
  const temas = sugerirTemasDds(riscos, { espacosConfinados: extras.espacosConfinados, tiposPt: [], temasRecentes: [] }, dias.length + ja.size)
    .filter((t) => !ja.has(`palestra: ${t.tema}`.toLowerCase()))
    .slice(0, dias.length);
  return temas.map((t, i) => ({ data: dias[i], titulo: `Palestra: ${t.tema}`, motivo: t.motivo, conteudo: t.conteudo }));
}
