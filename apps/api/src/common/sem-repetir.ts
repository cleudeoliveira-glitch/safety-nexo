import { applyDecorators } from '@nestjs/common';
import { IsOptional, IsString, Matches } from 'class-validator';

// Envio feito sem internet: o aparelho manda um código único junto (idEnvio).
// Se a internet cair depois que o servidor gravou, o aparelho manda de novo e recebe o mesmo registro,
// sem duplicar a inspeção, a APR, o DDS ou a entrega de EPI (e sem dar baixa duas vezes no almoxarifado).
export const IdEnvio = () =>
  applyDecorators(IsOptional(), IsString(), Matches(/^[A-Za-z0-9_-]{8,64}$/, { message: 'Código de envio inválido.' }));

export async function semRepetir<T>(idEnvio: string | undefined, achar: () => Promise<T | null>, criar: () => Promise<T>): Promise<T> {
  if (idEnvio) {
    const ja = await achar();
    if (ja) return ja;
  }
  try {
    return await criar();
  } catch (e) {
    // Dois envios iguais chegaram juntos: o segundo bate no índice único e devolve o que o primeiro gravou.
    if (idEnvio && (e as { code?: string }).code === 'P2002') {
      const ja = await achar();
      if (ja) return ja;
    }
    throw e;
  }
}
