import { Module } from '@nestjs/common';
import { MaterialFotosController } from './material-fotos.controller';
import { MaterialFotosService } from './material-fotos.service';

@Module({
  controllers: [MaterialFotosController],
  providers: [MaterialFotosService],
})
export class MaterialFotosModule {}
