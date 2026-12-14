import { Controller, Get } from '@nestjs/common';
import { ConsultoriaId } from '../common/consultoria.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { PainelService } from './painel.service';

// Visão da consultoria: todas as empresas numa tela, da que mais precisa de atenção para a que menos precisa.
@Controller('painel-geral')
export class PainelGeralController {
  constructor(
    private readonly painel: PainelService,
    private readonly prisma: PrismaService,
  ) {}

  @Get()
  async montar(@ConsultoriaId() consultoriaId: string) {
    const empresas = await this.prisma.empresa.findMany({ where: { consultoriaId }, select: { id: true }, orderBy: { razaoSocial: 'asc' } });
    const paineis = await Promise.all(empresas.map((e) => this.painel.montar(consultoriaId, e.id)));
    const linhas = paineis
      .map((p) => ({
        empresa: p.empresa,
        percentual: p.percentual,
        vencidos: p.pendencias.filter((x) => x.nivel === 'vencido').length,
        pendentes: p.pendencias.filter((x) => x.nivel === 'pendente').length,
        principal: p.pendencias[0] ?? null,
        pendencias: p.pendencias.filter((x) => x.nivel !== 'em-dia').map((x) => ({ titulo: x.titulo, nivel: x.nivel, rota: x.rota })),
        proximoVencimento: p.vencimentos.find((v) => v.dias >= 0) ?? null,
      }))
      .sort((a, b) => b.vencidos - a.vencidos || a.percentual - b.percentual);
    const media = linhas.length ? Math.round(linhas.reduce((t, l) => t + l.percentual, 0) / linhas.length) : 0;
    // Comercial da consultoria: cobranças vencidas e contratos que terminam nos próximos 30 dias.
    const hoje = new Date();
    const em30 = new Date(hoje.getTime() + 30 * 86_400_000);
    const [cobrancas, contratos] = await Promise.all([
      this.prisma.cobranca.findMany({ where: { consultoriaId, status: 'ABERTA', vencimento: { lt: hoje } }, orderBy: { vencimento: 'asc' }, take: 50, select: { id: true, descricao: true, valorCentavos: true, vencimento: true, empresa: { select: { id: true, razaoSocial: true } } } }),
      this.prisma.contrato.findMany({ where: { consultoriaId, status: 'ATIVO', fim: { gte: hoje, lte: em30 } }, orderBy: { fim: 'asc' }, select: { id: true, numero: true, objeto: true, fim: true, empresa: { select: { id: true, razaoSocial: true } } } }),
    ]);
    return {
      totais: {
        empresas: linhas.length,
        saudeMedia: media,
        comVencidos: linhas.filter((l) => l.vencidos > 0).length,
        vencidos: linhas.reduce((t, l) => t + l.vencidos, 0),
        pendentes: linhas.reduce((t, l) => t + l.pendentes, 0),
      },
      empresas: linhas,
      comercial: { cobrancasVencidas: cobrancas, contratosARenovar: contratos },
    };
  }
}
