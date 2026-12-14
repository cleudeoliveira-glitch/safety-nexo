import { Body, ConflictException, Controller, Delete, Get, Injectable, NotFoundException, Param, Post, Put } from '@nestjs/common';
import { IsInt, IsOptional, IsString, Length, Max, MaxLength, Min } from 'class-validator';
import { PermiteEmpresa } from '../auth/permite-empresa.decorator';
import { ConsultoriaId } from '../common/consultoria.decorator';
import { EhCnpj } from '../common/documentos-br';
import { PrismaService } from '../prisma/prisma.service';

// Estabelecimentos (locais) dentro da empresa: matriz, lojas, obras, filiais.
// É opcional: empresa sem estabelecimento funciona como sempre (um local só).
// A CIPA é dimensionada por estabelecimento (NR-05, 5.4.1) e o GHE se liga ao local pelo campo "unidade".

export class EstabelecimentoDto {
  @IsString() @Length(2, 120, { message: 'Dê um nome ao estabelecimento (ex.: Matriz, Loja Centro, Obra Rua A).' }) nome!: string;
  @IsOptional() @IsString() @MaxLength(18) @EhCnpj() cnpj?: string;
  @IsOptional() @IsString() @MaxLength(300) endereco?: string;
  @IsInt({ message: 'Informe o número de empregados deste local.' }) @Min(0) @Max(1_000_000) numFuncionarios!: number;
  @IsOptional() @IsInt() @Min(1) @Max(4) grauRisco?: number | null;
}

@Injectable()
export class EstabelecimentosService {
  constructor(private readonly prisma: PrismaService) {}

  private async empresa(consultoriaId: string, empresaId: string) {
    const e = await this.prisma.empresa.findFirst({ where: { id: empresaId, consultoriaId }, select: { id: true } });
    if (!e) throw new NotFoundException('Empresa não encontrada');
  }

  private dados(dto: EstabelecimentoDto) {
    return {
      nome: dto.nome.trim(),
      cnpj: dto.cnpj?.replace(/\D/g, '') || null,
      endereco: dto.endereco?.trim() || null,
      numFuncionarios: dto.numFuncionarios,
      grauRisco: dto.grauRisco ?? null,
    };
  }

  private async nomeLivre(empresaId: string, nome: string, menosId?: string) {
    const ja = await this.prisma.estabelecimento.findFirst({ where: { empresaId, nome: { equals: nome, mode: 'insensitive' }, ...(menosId ? { NOT: { id: menosId } } : {}) } });
    if (ja) throw new ConflictException(`Já existe um estabelecimento chamado "${nome}" nesta empresa.`);
  }

  async listar(consultoriaId: string, empresaId: string) {
    await this.empresa(consultoriaId, empresaId);
    return this.prisma.estabelecimento.findMany({ where: { empresaId }, orderBy: { nome: 'asc' } });
  }

  async criar(consultoriaId: string, empresaId: string, dto: EstabelecimentoDto) {
    await this.empresa(consultoriaId, empresaId);
    const dados = this.dados(dto);
    await this.nomeLivre(empresaId, dados.nome);
    return this.prisma.estabelecimento.create({ data: { ...dados, empresaId } });
  }

  // Trocar o nome leva junto os GHEs que usavam o nome antigo como unidade.
  async atualizar(consultoriaId: string, empresaId: string, id: string, dto: EstabelecimentoDto) {
    await this.empresa(consultoriaId, empresaId);
    const atual = await this.prisma.estabelecimento.findFirst({ where: { id, empresaId } });
    if (!atual) throw new NotFoundException('Estabelecimento não encontrado');
    const dados = this.dados(dto);
    await this.nomeLivre(empresaId, dados.nome, id);
    return this.prisma.$transaction(async (tx) => {
      if (dados.nome !== atual.nome) await tx.ghe.updateMany({ where: { empresaId, unidade: atual.nome }, data: { unidade: dados.nome } });
      return tx.estabelecimento.update({ where: { id }, data: dados });
    });
  }

  // Excluir o local não apaga GHE nem trabalhador: o GHE só fica com a unidade escrita como estava.
  async excluir(consultoriaId: string, empresaId: string, id: string) {
    await this.empresa(consultoriaId, empresaId);
    const { count } = await this.prisma.estabelecimento.deleteMany({ where: { id, empresaId } });
    if (!count) throw new NotFoundException('Estabelecimento não encontrado');
    return { ok: true };
  }
}

@Controller('empresas/:empresaId/estabelecimentos')
export class EstabelecimentosController {
  constructor(private readonly srv: EstabelecimentosService) {}

  @PermiteEmpresa()
  @Get() listar(@ConsultoriaId() c: string, @Param('empresaId') e: string) { return this.srv.listar(c, e); }
  @Post() criar(@ConsultoriaId() c: string, @Param('empresaId') e: string, @Body() dto: EstabelecimentoDto) { return this.srv.criar(c, e, dto); }
  @Put(':id') atualizar(@ConsultoriaId() c: string, @Param('empresaId') e: string, @Param('id') id: string, @Body() dto: EstabelecimentoDto) { return this.srv.atualizar(c, e, id, dto); }
  @Delete(':id') excluir(@ConsultoriaId() c: string, @Param('empresaId') e: string, @Param('id') id: string) { return this.srv.excluir(c, e, id); }
}
