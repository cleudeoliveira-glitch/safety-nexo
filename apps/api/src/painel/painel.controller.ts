import { Controller, Get, Param } from '@nestjs/common';
import { ConsultoriaId } from '../common/consultoria.decorator';
import { PainelService } from './painel.service';
import { PermiteEmpresa } from '../auth/permite-empresa.decorator';
import { Sessao, SessaoUsuario } from '../common/sessao.decorator';

@PermiteEmpresa()
@Controller('empresas/:empresaId/painel')
export class PainelController {
  constructor(private readonly painel: PainelService) {}

  @Get()
  montar(@ConsultoriaId() consultoriaId: string, @Param('empresaId') empresaId: string, @Sessao() sessao: SessaoUsuario) {
    return this.painel.montar(consultoriaId, empresaId, new Date(), sessao?.papel !== 'EMPRESA');
  }

  @Get('emissoes')
  emissoes(@ConsultoriaId() consultoriaId: string, @Param('empresaId') empresaId: string) {
    return this.painel.emissoes(consultoriaId, empresaId);
  }
}
