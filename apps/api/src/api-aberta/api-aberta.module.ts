import { Module } from '@nestjs/common';
import { ConectoresModule } from '../conectores/conectores.module';
import { ApiAbertaController, ChavesApiController } from './api-aberta.controller';
import { ApiAbertaService } from './api-aberta.service';
import { ChaveApiGuard } from './chave-api.guard';

@Module({ imports: [ConectoresModule], controllers: [ChavesApiController, ApiAbertaController], providers: [ApiAbertaService, ChaveApiGuard] })
export class ApiAbertaModule {}
