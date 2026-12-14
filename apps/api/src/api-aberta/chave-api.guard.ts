import { CanActivate, ExecutionContext, ForbiddenException, HttpException, HttpStatus, Injectable, UnauthorizedException } from '@nestjs/common';
import { ehAdminPlataforma } from '../admin/admin-plataforma';
import { empresasAtivas, MENSAGEM_FORA_DO_PLANO } from '../common/empresas-ativas';
import { caixaPlano, mensagemConsulta, planoEfetivo } from '../common/plano';
import { PrismaService } from '../prisma/prisma.service';
import { chaveDoCabecalho, Limitador, resumoChave } from './chave';

export type PedidoComChave = { chaveApi?: { id: string; consultoriaId: string } };

const limitador = new Limitador();

// Porta da API aberta: entra só quem manda "Authorization: Bearer snx_...". Não usa o login das pessoas.
@Injectable()
export class ChaveApiGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const chave = chaveDoCabecalho(req.headers.authorization);
    if (!chave) throw new UnauthorizedException('Mande a chave da API no cabeçalho: Authorization: Bearer snx_...');
    const registro = await this.prisma.chaveApi.findUnique({
      where: { hash: resumoChave(chave) },
      include: { consultoria: { select: { id: true, limiteEmpresas: true, empresasAtivas: true, bloqueada: true, plano: true, testeAte: true, planoPagoAte: true, assinaturaStatus: true, usuarios: { where: { papel: 'CONSULTORIA' }, select: { email: true } } } } },
    });
    if (!registro) throw new UnauthorizedException('Chave da API não encontrada. Ela pode ter sido excluída.');
    if (!limitador.permite(registro.id)) throw new HttpException('Muitos pedidos em um minuto. Espere um pouco e tente de novo.', HttpStatus.TOO_MANY_REQUESTS);
    const c = registro.consultoria;
    if (c.bloqueada) throw new ForbiddenException('Este acesso está suspenso. Fale com o suporte do Safety Nexo.');
    const plano = planoEfetivo(c, c.usuarios.some((u) => ehAdminPlataforma(u.email)));
    const caixa = caixaPlano.getStore();
    if (caixa) caixa.plano = plano;
    // Plano vencido: a API só consulta, como o sistema.
    if (plano.situacao === 'CONSULTA' && req.method !== 'GET') throw new ForbiddenException(mensagemConsulta(plano, false));
    // Empresa que ficou fora do plano menor: só consulta, como no sistema.
    const empresaAlvo: string | undefined = req.params?.empresaId;
    if (empresaAlvo && req.method !== 'GET' && !plano.dono) {
      const ativas = await empresasAtivas(this.prisma, c);
      if (ativas && !ativas.has(empresaAlvo)) throw new ForbiddenException(MENSAGEM_FORA_DO_PLANO(false));
    }
    (req as PedidoComChave).chaveApi = { id: registro.id, consultoriaId: registro.consultoriaId };
    // Último uso, gravado no máximo a cada 10 minutos.
    if (!registro.ultimoUso || Date.now() - registro.ultimoUso.getTime() > 600_000) {
      this.prisma.chaveApi.update({ where: { id: registro.id }, data: { ultimoUso: new Date() } }).catch(() => undefined);
    }
    return true;
  }
}
