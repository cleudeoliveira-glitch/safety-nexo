// Biblioteca de imagens dos treinamentos do Safety Nexo.
// As imagens entram pelo ZIP que o ADM importa (Slides para aplicar > Prévia de imagens novas),
// ficam "em revisão" e só aparecem para os clientes depois de aprovadas. A foto própria da consultoria vale na frente.
// Nome do arquivo = treinamento + slide, como no arquivo de pedidos (docs/pedidos-imagens-treinamentos.md):
//   nr01-s03.png  ·  nr13-caldeira-s07.jpg  ·  nr07-ps-s02 (2).webp

import { MATERIAIS } from './materiais';

export type Vinculo = { material: string; slide: number };

const SO_NOME = (caminho: string) => caminho.split(/[\\/]/).pop() ?? caminho;

// Acha o treinamento e o slide pelo nome do arquivo. Tolera maiúsculas, espaço, "_" e número de cópia no fim.
export function lerNomeArquivo(caminho: string): Vinculo | null {
  const nome = SO_NOME(caminho).toLowerCase().replace(/\.(png|jpe?g|webp)$/, '').replace(/[_ ]+/g, '-');
  const achou = nome.match(/^(.+?)-s(?:lide)?-?0*(\d{1,2})(?:$|[^0-9])/);
  if (!achou) return null;
  const [, codigo, numero] = achou;
  const material = MATERIAIS.find((m) => m.codigo === codigo);
  const slide = Number(numero);
  if (!material || slide < 1 || slide > material.slides.length) return null;
  return { material: material.codigo, slide };
}

export const ehImagem = (caminho: string) => /\.(png|jpe?g|webp)$/i.test(caminho) && !/(^|\/)(__MACOSX|\.)/.test(caminho);

// Deixa a imagem leve antes de subir: no máximo 1600 px de largura, em WebP (fica nítida na TV e abre rápido).
export async function otimizarImagem(arquivo: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(arquivo);
  const escala = Math.min(1, 1600 / bitmap.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * escala);
  canvas.height = Math.round(bitmap.height * escala);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const webp = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/webp', 0.82));
  if (webp && webp.type === 'image/webp') return webp;
  return new Promise<Blob>((ok, erro) => canvas.toBlob((b) => (b ? ok(b) : erro(new Error('Não deu para ler a imagem.'))), 'image/jpeg', 0.85));
}
