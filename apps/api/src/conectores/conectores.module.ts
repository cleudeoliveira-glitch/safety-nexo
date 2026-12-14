import { Module } from '@nestjs/common';
import { ConectoresController } from './conectores.controller';
import { ConectoresService } from './conectores.service';

@Module({ controllers: [ConectoresController], providers: [ConectoresService], exports: [ConectoresService] })
export class ConectoresModule {}
