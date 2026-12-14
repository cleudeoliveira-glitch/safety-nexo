// Fotos tiradas no campo sem internet (não conformidades da inspeção): ficam no IndexedDB do aparelho,
// que aguenta muito mais que o localStorage, e sobem junto com a inspeção quando a internet volta.
import { LOJAS, usarLoja } from './banco-campo';

export type FotoGuardada = { foto: Blob; legenda: string };

export const guardarFotos = (pendenteId: string, fotos: FotoGuardada[]) => usarLoja(LOJAS.fotos, 'readwrite', (s) => s.put(fotos, pendenteId));
export const lerFotos = async (pendenteId: string) => ((await usarLoja(LOJAS.fotos, 'readonly', (s) => s.get(pendenteId))) as FotoGuardada[] | undefined) ?? [];
export const apagarFotos = (pendenteId: string) => usarLoja(LOJAS.fotos, 'readwrite', (s) => s.delete(pendenteId)).catch(() => undefined);
