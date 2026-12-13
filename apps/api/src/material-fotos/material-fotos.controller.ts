import { Body, Controller, Delete, Get, Param, ParseIntPipe, Put, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ConsultoriaId } from '../common/consultoria.decorator';
import { SoConsultoria } from '../common/exclusao';
import { MaterialFotosService } from './material-fotos.service';

// Foto própria da consultoria num slide do material de treinamento.
@Controller('material-fotos')
export class MaterialFotosController {
  constructor(private readonly fotos: MaterialFotosService) {}

  @Get(':material')
  listar(@ConsultoriaId() consultoriaId: string, @Param('material') material: string) {
    return this.fotos.listar(consultoriaId, material);
  }

  @Put(':material/:slide')
  @SoConsultoria()
  @UseInterceptors(FileInterceptor('arquivo', { limits: { fileSize: 3 * 1024 * 1024 } }))
  salvar(
    @ConsultoriaId() consultoriaId: string,
    @Param('material') material: string,
    @Param('slide', ParseIntPipe) slide: number,
    @UploadedFile() arquivo?: Express.Multer.File,
    @Body('legenda') legenda?: string,
  ) {
    return this.fotos.salvar(consultoriaId, material, slide, arquivo, legenda);
  }

  @Delete(':material/:slide')
  @SoConsultoria()
  excluir(@ConsultoriaId() consultoriaId: string, @Param('material') material: string, @Param('slide', ParseIntPipe) slide: number) {
    return this.fotos.excluir(consultoriaId, material, slide);
  }
}
