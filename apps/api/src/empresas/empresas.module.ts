import { Module } from '@nestjs/common';
import { CnaeModule } from '../cnae/cnae.module';
import { EmpresasController } from './empresas.controller';
import { EmpresasService } from './empresas.service';
import { EstabelecimentosController, EstabelecimentosService } from './estabelecimentos';

@Module({
  imports: [CnaeModule],
  controllers: [EmpresasController, EstabelecimentosController],
  providers: [EmpresasService, EstabelecimentosService],
})
export class EmpresasModule {}
