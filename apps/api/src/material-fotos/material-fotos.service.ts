import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { join } from 'path';
import { PrismaService } from '../prisma/prisma.service';
import { Guarda } from '../common/guarda';

const TIPOS_ACEITOS: Record<string, string> = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp' };
const TAMANHO_MAXIMO = 3 * 1024 * 1024;
const MATERIAL_VALIDO = /^[a-z0-9-]{2,40}$/;

// Fotos da consultoria nos slides: Supabase Storage em produção, disco no uso local (ver common/guarda.ts).
const guarda = new Guarda('fotos-material', process.env.FOTOS_MATERIAL_DIR ?? join(__dirname, '..', '..', 'storage', 'fotos-material'));

@Injectable()
export class MaterialFotosService {
  constructor(private readonly prisma: PrismaService) {}

  async listar(consultoriaId: string, material: string) {
    this.conferirMaterial(material);
    const fotos = await this.prisma.fotoMaterial.findMany({ where: { consultoriaId, material }, orderBy: { slide: 'asc' } });
    const comImagem = await Promise.all(fotos.map(async (f) => {
      try {
        const conteudo = await guarda.ler(f.caminho);
        const mime = f.caminho.endsWith('.png') ? 'image/png' : f.caminho.endsWith('.webp') ? 'image/webp' : 'image/jpeg';
        return { id: f.id, slide: f.slide, legenda: f.legenda, imagem: `data:${mime};base64,${conteudo.toString('base64')}` };
      } catch {
        return null; // arquivo sumiu da guarda: não quebra os slides
      }
    }));
    return comImagem.filter((f) => f !== null);
  }

  async salvar(consultoriaId: string, material: string, slide: number, arquivo?: Express.Multer.File, legenda?: string) {
    this.conferirMaterial(material);
    if (!Number.isInteger(slide) || slide < 0 || slide > 60) throw new BadRequestException('Slide inválido.');
    if (!arquivo) throw new BadRequestException('Escolha a foto.');
    const extensao = TIPOS_ACEITOS[arquivo.mimetype];
    if (!extensao) throw new BadRequestException('A foto precisa ser JPG, PNG ou WEBP.');
    if (arquivo.size > TAMANHO_MAXIMO) throw new BadRequestException('A foto precisa ter no máximo 3 MB.');

    const antiga = await this.prisma.fotoMaterial.findUnique({ where: { consultoriaId_material_slide: { consultoriaId, material, slide } } });
    const caminho = `${consultoriaId}/${material}-${slide}-${Date.now()}${extensao}`;
    await guarda.gravar(caminho, arquivo.buffer, arquivo.mimetype);
    const texto = legenda?.trim().slice(0, 140) || null;
    const foto = await this.prisma.fotoMaterial.upsert({
      where: { consultoriaId_material_slide: { consultoriaId, material, slide } },
      create: { consultoriaId, material, slide, caminho, legenda: texto },
      update: { caminho, legenda: texto },
    });
    if (antiga && antiga.caminho !== caminho) await guarda.apagarDeVez(antiga.caminho).catch(() => undefined);
    return { id: foto.id, slide: foto.slide, legenda: foto.legenda };
  }

  async excluir(consultoriaId: string, material: string, slide: number) {
    this.conferirMaterial(material);
    const foto = await this.prisma.fotoMaterial.findUnique({ where: { consultoriaId_material_slide: { consultoriaId, material, slide } } });
    if (!foto) throw new NotFoundException('Este slide não tem foto.');
    await this.prisma.fotoMaterial.delete({ where: { id: foto.id } });
    await guarda.apagarDeVez(foto.caminho).catch(() => undefined);
    return { ok: true };
  }

  private conferirMaterial(material: string) {
    if (!MATERIAL_VALIDO.test(material)) throw new BadRequestException('Material inválido.');
  }
}
