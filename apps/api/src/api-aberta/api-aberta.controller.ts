import { Body, Controller, Delete, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { IsString, Length } from 'class-validator';
import { Publica } from '../auth/publica.decorator';
import { SoDono } from '../auth/so-dono.decorator';
import { ConsultoriaId } from '../common/consultoria.decorator';
import { ApiAbertaService } from './api-aberta.service';
import { ChaveApiGuard, PedidoComChave } from './chave-api.guard';

class NovaChaveDto {
  @IsString() @Length(2, 60, { message: 'Dê um nome para a chave (ex.: Folha TOTVS).' }) nome!: string;
}

// Tela "Integrações": só o dono da conta cria e exclui chaves.
@SoDono()
@Controller('conta/chaves-api')
export class ChavesApiController {
  constructor(private readonly api: ApiAbertaService) {}
  @Get() listar(@ConsultoriaId() c: string) { return this.api.listarChaves(c); }
  @Post() criar(@ConsultoriaId() c: string, @Body() d: NovaChaveDto) { return this.api.criarChave(c, d.nome); }
  @Delete(':id') excluir(@ConsultoriaId() c: string, @Param('id') id: string) { return this.api.excluirChave(c, id); }
}

const consultoria = (req: PedidoComChave) => req.chaveApi!.consultoriaId;
const sim = (v?: string) => v === '1' || v === 'true';

// API aberta para folha, ERP e RH. Entra pela chave, não pelo login.
@Publica()
@UseGuards(ChaveApiGuard)
@Controller('api/v1')
export class ApiAbertaController {
  constructor(private readonly api: ApiAbertaService) {}

  @Get('empresas') empresas(@Req() req: PedidoComChave) { return this.api.empresas(consultoria(req)); }

  @Get('empresas/:empresaId/colaboradores')
  colaboradores(@Req() req: PedidoComChave, @Param('empresaId') e: string, @Query('desligados') d?: string) {
    return this.api.colaboradores(consultoria(req), e, sim(d));
  }

  @Post('empresas/:empresaId/colaboradores')
  receber(@Req() req: PedidoComChave, @Param('empresaId') e: string, @Body() corpo: unknown, @Query('simular') s?: string) {
    return this.api.receberColaboradores(consultoria(req), e, corpo, sim(s));
  }

  @Get('empresas/:empresaId/asos')
  asos(@Req() req: PedidoComChave, @Param('empresaId') e: string) { return this.api.asos(consultoria(req), e); }
}
