import { Body, Controller, Get, NotFoundException, Param, Post, Query } from '@nestjs/common';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { Publica } from '../auth/publica.decorator';
import { ConsultoriaId } from '../common/consultoria.decorator';
import { Sessao, SessaoUsuario } from '../common/sessao.decorator';
import { PrismaService } from '../prisma/prisma.service';

export type SituacaoDocumento = 'REGISTRADO' | 'SUBSTITUIDO' | 'REVOGADO';
export const situacaoDe = (d: { revogadoEm: Date | null; substituidoPor: string | null }): SituacaoDocumento =>
  d.revogadoEm ? 'REVOGADO' : d.substituidoPor ? 'SUBSTITUIDO' : 'REGISTRADO';

class RevogarDto {
  @IsOptional() @IsString() @MaxLength(300) motivo?: string;
}

// Página pública aberta pelo QR Code do rodapé dos documentos. Não precisa de login e mostra só o necessário
// para conferir se o PDF saiu do sistema: título, empresa, consultoria, responsável, data, páginas e situação.
// Nunca devolve o documento em si. O resumo (hash) permite conferir o arquivo no próprio navegador de quem consulta.
@Controller()
export class ValidacaoDocumentoController {
  constructor(private readonly prisma: PrismaService) {}

  @Publica()
  @Get('validar-documento/:codigo')
  async validar(@Param('codigo') codigo: string) {
    const doc = await this.prisma.documentoEmitido.findUnique({ where: { codigo: codigo.trim().toUpperCase() } });
    if (!doc) throw new NotFoundException('Documento não encontrado. Confira o código.');
    return {
      codigo: doc.codigo, titulo: doc.titulo, empresa: doc.empresa, consultoria: doc.consultoria, responsavel: doc.responsavel, paginas: doc.paginas, emitidoEm: doc.emitidoEm,
      hash: doc.hash, situacao: situacaoDe(doc), substituidoEm: doc.substituidoEm, substituidoPor: doc.substituidoPor, revogadoEm: doc.revogadoEm, motivoRevogacao: doc.motivoRevogacao,
    };
  }
}

// Consultoria: ver os códigos emitidos de uma empresa e revogar (ou desfazer) um documento que não vale mais.
// Revogar não apaga nada: o documento continua no Arquivo e a consulta pública passa a dizer "revogado".
@Controller('empresas/:empresaId/documentos-emitidos')
export class DocumentosEmitidosController {
  constructor(private readonly prisma: PrismaService) {}

  private async achar(consultoriaId: string, empresaId: string, codigo: string) {
    const e = await this.prisma.empresa.findFirst({ where: { id: empresaId, consultoriaId }, select: { id: true } });
    if (!e) throw new NotFoundException('Empresa não encontrada');
    const d = await this.prisma.documentoEmitido.findFirst({ where: { codigo: codigo.trim().toUpperCase(), consultoriaId, empresaId } });
    if (!d) throw new NotFoundException('Documento não encontrado nesta empresa.');
    return d;
  }

  @Get()
  async listar(@ConsultoriaId() c: string, @Param('empresaId') e: string, @Query('limite') limite?: string) {
    const emp = await this.prisma.empresa.findFirst({ where: { id: e, consultoriaId: c }, select: { id: true } });
    if (!emp) throw new NotFoundException('Empresa não encontrada');
    const lista = await this.prisma.documentoEmitido.findMany({ where: { consultoriaId: c, empresaId: e }, orderBy: { emitidoEm: 'desc' }, take: Math.min(500, Number(limite) || 200) });
    return lista.map((d) => ({ codigo: d.codigo, titulo: d.titulo, emitidoEm: d.emitidoEm, paginas: d.paginas, temHash: !!d.hash, situacao: situacaoDe(d), substituidoPor: d.substituidoPor, revogadoEm: d.revogadoEm, motivoRevogacao: d.motivoRevogacao }));
  }

  @Post(':codigo/revogar')
  async revogar(@ConsultoriaId() c: string, @Sessao() s: SessaoUsuario, @Param('empresaId') e: string, @Param('codigo') codigo: string, @Body() dto: RevogarDto) {
    const d = await this.achar(c, e, codigo);
    const quem = (await this.prisma.usuario.findUnique({ where: { id: s.sub }, select: { nome: true } }))?.nome ?? null;
    const r = await this.prisma.documentoEmitido.update({ where: { codigo: d.codigo }, data: { revogadoEm: new Date(), revogadoPor: quem, motivoRevogacao: dto.motivo?.trim() || null } });
    return { codigo: r.codigo, situacao: situacaoDe(r) };
  }

  @Post(':codigo/desfazer-revogacao')
  async desfazer(@ConsultoriaId() c: string, @Param('empresaId') e: string, @Param('codigo') codigo: string) {
    const d = await this.achar(c, e, codigo);
    const r = await this.prisma.documentoEmitido.update({ where: { codigo: d.codigo }, data: { revogadoEm: null, revogadoPor: null, motivoRevogacao: null } });
    return { codigo: r.codigo, situacao: situacaoDe(r) };
  }
}
