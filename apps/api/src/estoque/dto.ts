import { IsBoolean, IsDateString, IsIn, IsInt, IsOptional, IsString, Length, Max, MaxLength, Min } from 'class-validator';

export class CriarItemDto {
  @IsString() @Length(2, 200) epi!: string;
  @IsString() @Length(1, 20) ca!: string;
  @IsOptional() @IsDateString() validadeCa?: string;
  @IsOptional() @IsString() @MaxLength(20) tamanho?: string;
  @IsOptional() @IsString() @MaxLength(120) fabricante?: string;
  @IsInt() @Min(0) @Max(1_000_000) quantidade!: number;
  @IsOptional() @IsInt() @Min(0) @Max(1_000_000) minimo?: number;
  @IsOptional() @IsInt() @Min(0) @Max(3650) vidaUtilDias?: number;
  @IsOptional() @IsString() @MaxLength(60) lote?: string;
  @IsOptional() @IsDateString() fabricacao?: string;
  @IsOptional() @IsDateString() aquisicao?: string;
}

export class EditarItemDto {
  @IsOptional() @IsString() @MaxLength(60) lote?: string;
  @IsOptional() @IsDateString() fabricacao?: string;
  @IsOptional() @IsDateString() aquisicao?: string;
  @IsOptional() @IsString() @MaxLength(120) fabricante?: string;
  @IsOptional() @IsDateString() validadeCa?: string;
  @IsOptional() @IsInt() @Min(0) @Max(1_000_000) minimo?: number;
  @IsOptional() @IsInt() @Min(0) @Max(3650) vidaUtilDias?: number;
  @IsOptional() @IsBoolean() ativo?: boolean;
}

// Saída do almoxarifado que não é entrega: descarte, extravio ou item vencido.
export const MOTIVOS_BAIXA = ['DESCARTE', 'EXTRAVIO', 'VENCIDO'] as const;
export class BaixaDto {
  @IsInt() @Min(1) @Max(1_000_000) quantidade!: number;
  @IsIn(MOTIVOS_BAIXA) motivo!: (typeof MOTIVOS_BAIXA)[number];
  @IsOptional() @IsString() @MaxLength(300) observacao?: string;
}

export class MovimentoDto {
  @IsInt() @Min(0) @Max(1_000_000) quantidade!: number; // entrada: quanto chegou · ajuste: saldo contado
  @IsOptional() @IsString() @MaxLength(300) observacao?: string;
}
