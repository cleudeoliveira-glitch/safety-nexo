import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { join } from 'path';
import { PrismaService } from '../prisma/prisma.service';
import { Guarda } from '../common/guarda';

const TIPOS_ACEITOS: Record<string, string> = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp' };
const TAMANHO_MAXIMO = 4 * 1024 * 1024;
const MATERIAL_VALIDO = /^[a-z0-9-]{2,40}$/;

// Biblioteca de imagens dos treinamentos (da plataforma, não de uma consultoria).
// Supabase Storage em produção, disco no uso local (ver common/guarda.ts).
const guarda = new Guarda('biblioteca-imagens', process.env.BIBLIOTECA_IMAGENS_DIR ?? join(__dirname, '..', '..', 'storage', 'biblioteca-imagens'));

type Registro = { id: string; material: string; slide: number; caminho: string; nomeOriginal: string; situacao: string; legenda: string | null; criadoEm: Date; revisadoEm: Date | null; revisadoPor: string | null };

@Injectable()
export class BibliotecaImagensService {
  constructor(private readonly prisma: PrismaService) {}

  // Para os slides: só as aprovadas do treinamento.
  async aprovadas(material: string) {
    this.conferirMaterial(material);
    const lista = await this.prisma.imagemBiblioteca.findMany({ where: { material, situacao: 'aprovada' }, orderBy: { slide: 'asc' } });
    return this.comImagem(lista);
  }

  // Para a prévia do ADM: tudo que está em revisão (de um treinamento ou de todos).
  async emRevisao(material?: string) {
    if (material) this.conferirMaterial(material);
    const lista = await this.prisma.imagemBiblioteca.findMany({ where: { situacao: 'em-revisao', ...(material ? { material } : {}) }, orderBy: [{ material: 'asc' }, { slide: 'asc' }, { criadoEm: 'desc' }] });
    return this.comImagem(lista);
  }

  // Resumo sem as imagens, para a lista geral da prévia.
  async resumo() {
    const grupos = await this.prisma.imagemBiblioteca.groupBy({ by: ['material', 'situacao'], _count: { _all: true } });
    return grupos.map((g) => ({ material: g.material, situacao: g.situacao, total: g._count._all }));
  }

  async importar(material: string, slide: number, arquivo: Express.Multer.File | undefined, nomeOriginal: string) {
    this.conferirMaterial(material);
    if (!Number.isInteger(slide) || slide < 1 || slide > 60) throw new BadRequestException('Slide inválido.');
    if (!arquivo) throw new BadRequestException('Escolha a imagem.');
    const extensao = TIPOS_ACEITOS[arquivo.mimetype];
    if (!extensao) throw new BadRequestException('A imagem precisa ser JPG, PNG ou WEBP.');
    if (arquivo.size > TAMANHO_MAXIMO) throw new BadRequestException('A imagem precisa ter no máximo 4 MB.');
    const caminho = `${material}/s${String(slide).padStart(2, '0')}-${Date.now()}${extensao}`;
    await guarda.gravar(caminho, arquivo.buffer, arquivo.mimetype);
    const img = await this.prisma.imagemBiblioteca.create({ data: { material, slide, caminho, nomeOriginal: nomeOriginal.slice(0, 200) || 'sem nome' } });
    return { id: img.id, material, slide };
  }

  // Aprovar: a aprovada anterior do mesmo slide sai (fica como recusada, para histórico).
  async aprovar(id: string, quem: string, legenda?: string) {
    const img = await this.achar(id);
    await this.prisma.$transaction([
      this.prisma.imagemBiblioteca.updateMany({ where: { material: img.material, slide: img.slide, situacao: 'aprovada', NOT: { id } }, data: { situacao: 'recusada', revisadoEm: new Date(), revisadoPor: quem } }),
      this.prisma.imagemBiblioteca.update({ where: { id }, data: { situacao: 'aprovada', revisadoEm: new Date(), revisadoPor: quem, legenda: legenda?.trim().slice(0, 160) || img.legenda } }),
    ]);
    return { ok: true };
  }

  async recusar(id: string, quem: string) {
    await this.achar(id);
    await this.prisma.imagemBiblioteca.update({ where: { id }, data: { situacao: 'recusada', revisadoEm: new Date(), revisadoPor: quem } });
    return { ok: true };
  }

  // Trocar o slide de uma imagem importada (quando o nome não bateu ou estava errado).
  async mudarSlide(id: string, material: string, slide: number) {
    this.conferirMaterial(material);
    if (!Number.isInteger(slide) || slide < 1 || slide > 60) throw new BadRequestException('Slide inválido.');
    await this.achar(id);
    await this.prisma.imagemBiblioteca.update({ where: { id }, data: { material, slide } });
    return { ok: true };
  }

  async excluir(id: string) {
    const img = await this.achar(id);
    await this.prisma.imagemBiblioteca.delete({ where: { id } });
    await guarda.apagarDeVez(img.caminho).catch(() => undefined);
    return { ok: true };
  }

  private async achar(id: string) {
    const img = await this.prisma.imagemBiblioteca.findUnique({ where: { id } });
    if (!img) throw new NotFoundException('Imagem não encontrada.');
    return img;
  }

  private async comImagem(lista: Registro[]) {
    const itens = await Promise.all(lista.map(async (i) => {
      try {
        const conteudo = await guarda.ler(i.caminho);
        const mime = i.caminho.endsWith('.png') ? 'image/png' : i.caminho.endsWith('.webp') ? 'image/webp' : 'image/jpeg';
        return { id: i.id, material: i.material, slide: i.slide, situacao: i.situacao, legenda: i.legenda, nomeOriginal: i.nomeOriginal, criadoEm: i.criadoEm, imagem: `data:${mime};base64,${conteudo.toString('base64')}` };
      } catch {
        return null; // arquivo sumiu da guarda: não quebra os slides
      }
    }));
    return itens.filter((i) => i !== null);
  }

  private conferirMaterial(material: string) {
    if (!MATERIAL_VALIDO.test(material)) throw new BadRequestException('Treinamento inválido.');
  }
}
