import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put, Query, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { SomenteAdmin } from '../admin/admin-plataforma';
import { Sessao, type SessaoUsuario } from '../common/sessao.decorator';
import { BibliotecaImagensService } from './biblioteca-imagens.service';

// Biblioteca de imagens dos treinamentos. Clientes só leem as aprovadas; importar e revisar é do ADM da plataforma.
@Controller('biblioteca-imagens')
export class BibliotecaImagensController {
  constructor(private readonly biblioteca: BibliotecaImagensService) {}

  @Get('aprovadas/:material')
  aprovadas(@Param('material') material: string) {
    return this.biblioteca.aprovadas(material);
  }

  @Get('revisao')
  @SomenteAdmin()
  revisao(@Query('material') material?: string) {
    return this.biblioteca.emRevisao(material || undefined);
  }

  @Get('resumo')
  @SomenteAdmin()
  resumo() {
    return this.biblioteca.resumo();
  }

  @Put(':material/:slide')
  @SomenteAdmin()
  @UseInterceptors(FileInterceptor('arquivo', { limits: { fileSize: 4 * 1024 * 1024 } }))
  importar(
    @Param('material') material: string,
    @Param('slide', ParseIntPipe) slide: number,
    @UploadedFile() arquivo?: Express.Multer.File,
    @Body('nome') nome?: string,
  ) {
    return this.biblioteca.importar(material, slide, arquivo, nome ?? '');
  }

  @Post(':id/aprovar')
  @SomenteAdmin()
  aprovar(@Sessao() sessao: SessaoUsuario, @Param('id') id: string, @Body('legenda') legenda?: string) {
    return this.biblioteca.aprovar(id, sessao.sub, legenda);
  }

  @Post(':id/recusar')
  @SomenteAdmin()
  recusar(@Sessao() sessao: SessaoUsuario, @Param('id') id: string) {
    return this.biblioteca.recusar(id, sessao.sub);
  }

  @Post(':id/slide')
  @SomenteAdmin()
  mudarSlide(@Param('id') id: string, @Body('material') material: string, @Body('slide') slide: number) {
    return this.biblioteca.mudarSlide(id, material, Number(slide));
  }

  @Delete(':id')
  @SomenteAdmin()
  excluir(@Param('id') id: string) {
    return this.biblioteca.excluir(id);
  }
}
