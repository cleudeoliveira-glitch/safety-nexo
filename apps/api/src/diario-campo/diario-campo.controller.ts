import { Body, Controller, Delete, Get, Module, Param, ParseIntPipe, Post, Put, Query, Res, UploadedFiles, UseInterceptors } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsDateString, IsIn, IsInt, IsObject, IsOptional, IsString, Length, MaxLength, Min, ValidateNested } from 'class-validator';
import { Response } from 'express';
import { PermiteEmpresa } from '../auth/permite-empresa.decorator';
import { ConsultoriaId } from '../common/consultoria.decorator';
import { Sessao, SessaoUsuario } from '../common/sessao.decorator';
import { enviarPdf } from '../documentos/documentos.controller';
import { DocumentosModule } from '../documentos/documentos.module';
import { PrismaService } from '../prisma/prisma.service';
import { PARTES } from './diario-campo';
import { DiarioCampoService, MAX_FOTOS_DIARIO } from './diario-campo.service';

class FotoEscolhidaDto {
  @IsIn(['INSPECAO', 'DIARIO']) origem!: 'INSPECAO' | 'DIARIO';
  @IsOptional() @IsString() inspecaoId!: string;
  @IsInt() @Min(0) n!: number;
  @IsOptional() @IsString() @MaxLength(200) legenda?: string;
}

class DiarioDto {
  @IsDateString({}, { message: 'Informe a data do diário.' }) data!: string;
  @IsOptional() @IsDateString({}, { message: 'Data final inválida.' }) dataFim?: string | null;
  @IsOptional() @IsString() @MaxLength(200) local?: string | null;
  @IsString() @Length(2, 160, { message: 'Informe o profissional responsável.' }) responsavel!: string;
  @IsOptional() @IsBoolean() soDoResponsavel?: boolean;
  @IsOptional() @IsArray() @IsIn([...PARTES], { each: true }) incluir?: string[];
  @IsOptional() @IsObject() complementos?: Record<string, unknown>;
  @IsOptional() @IsArray() @ArrayMaxSize(40) @ValidateNested({ each: true }) @Type(() => FotoEscolhidaDto) fotos?: FotoEscolhidaDto[];
}

// Diário de Campo SST. A empresa cliente também usa (o técnico dela no campo).
@PermiteEmpresa()
@Controller('empresas/:empresaId/diario-campo')
export class DiarioCampoController {
  constructor(private readonly diario: DiarioCampoService, private readonly prisma: PrismaService) {}

  @Get() listar(@ConsultoriaId() c: string, @Param('empresaId') e: string, @Query('de') de?: string, @Query('ate') ate?: string, @Query('responsavel') responsavel?: string) {
    return this.diario.listar(c, e, { de, ate, responsavel });
  }

  // Precisa vir antes das rotas com ":id".
  @Get('coletar') coletar(@ConsultoriaId() c: string, @Param('empresaId') e: string, @Query('data') data: string, @Query('dataFim') dataFim?: string, @Query('local') local?: string, @Query('responsavel') responsavel?: string, @Query('so') so?: string) {
    return this.diario.coletar(c, e, { data: data || new Date().toISOString().slice(0, 10), dataFim: dataFim || null, local, responsavel, soDoResponsavel: so === '1' });
  }

  @Post() async criar(@ConsultoriaId() c: string, @Sessao() s: SessaoUsuario, @Param('empresaId') e: string, @Body() dto: DiarioDto) {
    const autor = s?.sub ? (await this.prisma.usuario.findUnique({ where: { id: s.sub }, select: { nome: true } }))?.nome : undefined;
    return this.diario.criar(c, e, dto as never, autor);
  }

  @Get(':id') ver(@ConsultoriaId() c: string, @Param('empresaId') e: string, @Param('id') id: string) { return this.diario.ver(c, e, id); }
  @Put(':id') atualizar(@ConsultoriaId() c: string, @Param('empresaId') e: string, @Param('id') id: string, @Body() dto: DiarioDto) { return this.diario.atualizar(c, e, id, dto as never); }
  @Delete(':id') excluir(@ConsultoriaId() c: string, @Param('empresaId') e: string, @Param('id') id: string) { return this.diario.excluir(c, e, id); }

  @Post(':id/fotos')
  @UseInterceptors(FilesInterceptor('fotos', MAX_FOTOS_DIARIO, { limits: { fileSize: 5_000_000 } }))
  fotos(@ConsultoriaId() c: string, @Param('empresaId') e: string, @Param('id') id: string, @UploadedFiles() arquivos: Express.Multer.File[]) {
    return this.diario.enviarFotos(c, e, id, arquivos);
  }

  @Get(':id/fotos/:n')
  async foto(@ConsultoriaId() c: string, @Param('empresaId') e: string, @Param('id') id: string, @Param('n', ParseIntPipe) n: number, @Res() res: Response) {
    const f = await this.diario.foto(c, e, id, n);
    res.setHeader('Content-Type', f.tipo);
    res.setHeader('Cache-Control', 'private, max-age=3600');
    res.send(f.dados);
  }

  @Delete(':id/fotos/:n') removerFoto(@ConsultoriaId() c: string, @Param('empresaId') e: string, @Param('id') id: string, @Param('n', ParseIntPipe) n: number) {
    return this.diario.removerFoto(c, e, id, n);
  }

  // ?pendentes=N: registros feitos sem internet que ainda estão no aparelho (saem como aviso no PDF).
  @Post(':id/pdf')
  async pdf(@ConsultoriaId() c: string, @Param('empresaId') e: string, @Param('id') id: string, @Query('pendentes') pendentes: string | undefined, @Res() res: Response) {
    const { pdf, nome } = await this.diario.gerarPdf(c, e, id, Number(pendentes) || 0);
    enviarPdf(res, pdf, nome);
  }
}

@Module({ imports: [DocumentosModule], controllers: [DiarioCampoController], providers: [DiarioCampoService] })
export class DiarioCampoModule {}
