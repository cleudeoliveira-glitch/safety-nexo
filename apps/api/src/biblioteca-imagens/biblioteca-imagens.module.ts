import { Module } from '@nestjs/common';
import { BibliotecaImagensController } from './biblioteca-imagens.controller';
import { BibliotecaImagensService } from './biblioteca-imagens.service';

@Module({
  controllers: [BibliotecaImagensController],
  providers: [BibliotecaImagensService],
})
export class BibliotecaImagensModule {}
