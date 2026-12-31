import { BadRequestException, Body, Controller, ForbiddenException, Get, NotFoundException, Param, ParseIntPipe, Post, Put, Res } from '@nestjs/common';
import { AntesDeGerarService, DOCUMENTOS_CONFERIDOS, DocConferido } from './antes-de-gerar';
import { PrismaService } from '../prisma/prisma.service';
import { emPrevia, mensagemUpgrade, planoAtual, Recurso, temRecurso } from '../common/plano';
import { Response } from 'express';
import { Sessao, SessaoUsuario } from '../common/sessao.decorator';
import { ConsultoriaId } from '../common/consultoria.decorator';
import { LtcatService } from './ltcat.service';
import { MapaRiscoService } from './mapa-risco.service';
import { PcmsoService } from './pcmso.service';
import { PgrService } from './pgr.service';

@Controller('empresas/:empresaId/documentos')
export class DocumentosController {
  constructor(
    private readonly pgr: PgrService,
    private readonly pcmso: PcmsoService,
    private readonly ltcat: LtcatService,
    private readonly mapaRisco: MapaRiscoService,
    private readonly prisma: PrismaService,
    private readonly antes: AntesDeGerarService,
  ) {}

  // O que falta conferir antes de gerar: aparece no alto da pré-visualização.
  @Get(':tipo/antes-de-gerar')
  antesDeGerar(@ConsultoriaId() consultoriaId: string, @Param('empresaId') empresaId: string, @Param('tipo') tipo: string) {
    if (!DOCUMENTOS_CONFERIDOS.includes(tipo as DocConferido)) throw new NotFoundException('Esse documento não tem conferência antes de gerar.');
    return this.antes.conferir(consultoriaId, empresaId, tipo as DocConferido);
  }

  // Quadro "Conferência de trabalhadores" da aba Dados da empresa.
  @Get('conferencia-trabalhadores')
  conferenciaTrabalhadores(@ConsultoriaId() consultoriaId: string, @Param('empresaId') empresaId: string) {
    return this.antes.conferenciaTrabalhadores(consultoriaId, empresaId);
  }

  // Botão "Manter efetivo declarado" (e "Voltar a usar o cadastro") do mesmo quadro.
  @Put('efetivo-mantido')
  async manterEfetivo(@ConsultoriaId() consultoriaId: string, @Param('empresaId') empresaId: string, @Body() body: { manter?: unknown }, @Sessao() s: SessaoUsuario) {
    const u = await this.prisma.usuario.findUnique({ where: { id: s.sub }, select: { nome: true } });
    return this.antes.manterEfetivo(consultoriaId, empresaId, body?.manter === true, u?.nome ?? null);
  }

  @Recurso('documentos', 'O LTCAT')
  @Post('ltcat')
  async gerarLtcat(@ConsultoriaId() consultoriaId: string, @Param('empresaId') empresaId: string, @Res() res: Response) {
    const { pdf, versao } = await this.ltcat.gerarPdf(consultoriaId, empresaId);
    enviarPdf(res, pdf, `LTCAT-v${versao}.pdf`);
  }

  @Post('pgr')
  async gerarPgr(@ConsultoriaId() consultoriaId: string, @Param('empresaId') empresaId: string, @Res() res: Response) {
    // Grátis: 1 PGR para testar (com marca d'água).
    if (!temRecurso(planoAtual(), 'documentos') && (await this.prisma.documento.count({ where: { empresaId, tipo: 'PGR' } })) >= 1) {
      throw new ForbiddenException(mensagemUpgrade('documentos', 'Gerar mais de um PGR'));
    }
    const { pdf, versao } = await this.pgr.gerarPdf(consultoriaId, empresaId);
    enviarPdf(res, pdf, `PGR-v${versao}.pdf`);
  }

  @Recurso('documentos', 'O PCMSO')
  @Post('pcmso')
  async gerarPcmso(@ConsultoriaId() consultoriaId: string, @Param('empresaId') empresaId: string, @Res() res: Response) {
    const { pdf, versao } = await this.pcmso.gerarPdf(consultoriaId, empresaId);
    enviarPdf(res, pdf, `PCMSO-v${versao}.pdf`);
  }

  // Mapa de risco para afixar em cada setor (CIPA), com os riscos dos GHEs.
  @Post('mapa-risco')
  async gerarMapaRisco(@ConsultoriaId() consultoriaId: string, @Param('empresaId') empresaId: string, @Res() res: Response) {
    const { pdf, versao } = await this.mapaRisco.gerarPdf(consultoriaId, empresaId);
    enviarPdf(res, pdf, `Mapa-de-risco-v${versao}.pdf`);
  }

  @Recurso('documentos', 'O relatório analítico do PCMSO')
  @Post('pcmso/relatorio/:ano')
  async relatorioPcmso(@ConsultoriaId() c: string, @Param('empresaId') e: string, @Param('ano', ParseIntPipe) ano: number, @Res() res: Response) {
    if (ano < 2000 || ano > new Date().getFullYear()) throw new BadRequestException('Ano inválido.');
    enviarPdf(res, await this.pcmso.relatorioAnalitico(c, e, ano), `Relatorio-analitico-PCMSO-${ano}.pdf`);
  }
}

export function enviarPdf(res: Response, pdf: Buffer, nome: string) {
  if (emPrevia()) {
    // Pré-visualização: volta a página em HTML e não entra no arquivo de documentos.
    res.set({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(pdf);
    return;
  }
  res.locals.arquivoPdf = { pdf, nome }; // o ArquivoInterceptor guarda uma cópia no arquivo da empresa
  res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${nome}"` });
  res.end(pdf);
}
