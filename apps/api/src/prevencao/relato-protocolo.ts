// Acompanhamento dos relatos: protocolo, situações e limpeza dos dados escondidos nas fotos.
import { randomBytes } from 'crypto';

// Situações do relato. Os códigos antigos (NOVO, EM_ANALISE, ENCERRADO) continuam valendo.
export const SITUACOES_RELATO = ['NOVO', 'EM_ANALISE', 'EM_TRATAMENTO', 'AGUARDANDO', 'ENCERRADO', 'ARQUIVADO'] as const;
export type SituacaoRelato = (typeof SITUACOES_RELATO)[number];
export const NOME_SITUACAO: Record<SituacaoRelato, string> = {
  NOVO: 'Recebido', EM_ANALISE: 'Em análise', EM_TRATAMENTO: 'Em tratamento', AGUARDANDO: 'Aguardando informações', ENCERRADO: 'Concluído', ARQUIVADO: 'Arquivado',
};
export const situacaoFechada = (s: string) => s === 'ENCERRADO' || s === 'ARQUIVADO';

// Protocolo: aleatório (não dá para adivinhar o de outra pessoa pelo número do relato), sem letras que confundem.
const ALFABETO = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
export function novoProtocolo(): string {
  const s = Array.from(randomBytes(12), (x) => ALFABETO[x % ALFABETO.length]).join('');
  return `RL-${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8, 12)}`;
}
export const limparProtocolo = (p: string) => p.trim().toUpperCase().replace(/\s+/g, '').replace(/^RL(?!-)/, 'RL-');

// Tira da foto os dados escondidos que podem identificar quem mandou: localização (GPS), modelo do celular,
// data e comentários (EXIF/XMP/IPTC). A imagem em si não muda.
export function semMetadados(dados: Buffer, mime: string): Buffer {
  try {
    if (mime === 'image/jpeg') return jpegSemMetadados(dados);
    if (mime === 'image/png') return pngSemMetadados(dados);
    if (mime === 'image/webp') return webpSemMetadados(dados);
  } catch { /* arquivo fora do padrão: guarda como veio */ }
  return dados;
}

function jpegSemMetadados(b: Buffer): Buffer {
  if (b[0] !== 0xff || b[1] !== 0xd8) return b;
  const partes: Buffer[] = [b.subarray(0, 2)];
  let i = 2;
  while (i + 4 <= b.length) {
    if (b[i] !== 0xff) return b; // estrutura inesperada: não mexe
    const marca = b[i + 1];
    if (marca === 0xda) { partes.push(b.subarray(i)); return Buffer.concat(partes); } // início da imagem: o resto fica
    const tamanho = b.readUInt16BE(i + 2);
    const fim = i + 2 + tamanho;
    if (fim > b.length) return b;
    // APP1 (EXIF/XMP), APP13 (IPTC/Photoshop) e COM (comentário) saem. APP0 (JFIF), APP2 (cor) e APP14 ficam.
    const tirar = marca === 0xe1 || marca === 0xed || marca === 0xfe;
    if (!tirar) partes.push(b.subarray(i, fim));
    i = fim;
  }
  return b;
}

function pngSemMetadados(b: Buffer): Buffer {
  const ASSINATURA = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (!b.subarray(0, 8).equals(ASSINATURA)) return b;
  const partes: Buffer[] = [ASSINATURA];
  let i = 8;
  while (i + 12 <= b.length) {
    const tamanho = b.readUInt32BE(i);
    const tipo = b.subarray(i + 4, i + 8).toString('latin1');
    const fim = i + 12 + tamanho;
    if (fim > b.length) return b;
    if (!['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME'].includes(tipo)) partes.push(b.subarray(i, fim));
    i = fim;
    if (tipo === 'IEND') break;
  }
  return Buffer.concat(partes);
}

function webpSemMetadados(b: Buffer): Buffer {
  if (b.subarray(0, 4).toString('latin1') !== 'RIFF' || b.subarray(8, 12).toString('latin1') !== 'WEBP') return b;
  const partes: Buffer[] = [];
  let i = 12;
  while (i + 8 <= b.length) {
    const tipo = b.subarray(i, i + 4).toString('latin1');
    const tamanho = b.readUInt32LE(i + 4);
    const fim = i + 8 + tamanho + (tamanho % 2);
    if (fim > b.length + 1) return b;
    if (tipo !== 'EXIF' && tipo !== 'XMP ') {
      const pedaco = Buffer.from(b.subarray(i, Math.min(fim, b.length)));
      if (tipo === 'VP8X') pedaco[8] &= ~(0x08 | 0x04); // avisa que não há mais EXIF nem XMP
      partes.push(pedaco);
    }
    i = fim;
  }
  const corpo = Buffer.concat(partes);
  const cab = Buffer.alloc(12);
  cab.write('RIFF', 0, 'latin1'); cab.writeUInt32LE(corpo.length + 4, 4); cab.write('WEBP', 8, 'latin1');
  return Buffer.concat([cab, corpo]);
}
