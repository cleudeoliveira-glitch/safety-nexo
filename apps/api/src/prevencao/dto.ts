import { Type } from 'class-transformer';
import { HIERARQUIA } from './hierarquia';
import { ArrayMaxSize, IsArray, IsDateString, IsIn, IsOptional, IsString, Length, Matches, MaxLength, ValidateNested, IsBoolean } from 'class-validator';

// DENUNCIA: canal de denúncia de assédio e abuso (Lei 14.457/2022 e NR-01). É sempre anônima e só a consultoria vê.
export const TIPOS_RELATO = ['QUASE_ACIDENTE', 'CONDICAO_INSEGURA', 'ATO_INSEGURO', 'SUGESTAO', 'DENUNCIA'] as const;
export const CATEGORIAS_CAUSA = ['METODO', 'MAQUINA', 'MATERIAL', 'PESSOAS', 'AMBIENTE', 'GESTAO'] as const;

export class RelatoPublicoDto {
  @IsIn(TIPOS_RELATO, { message: 'Escolha o tipo do relato.' }) tipo!: string;
  @IsString() @Length(5, 3000, { message: 'Conte o que você viu (pelo menos algumas palavras).' }) descricao!: string;
  @IsOptional() @IsString() @MaxLength(200) local?: string;
  @IsOptional() @IsString() @MaxLength(120) nome?: string;
}

export class TratarRelatoDto {
  @IsIn(['NOVO', 'EM_ANALISE', 'EM_TRATAMENTO', 'AGUARDANDO', 'ENCERRADO', 'ARQUIVADO'], { message: 'Escolha a situação do relato.' }) status!: string;
  @IsOptional() @IsString() @MaxLength(3000) resposta?: string;
  @IsOptional() @IsString() @MaxLength(120) responsavel?: string | null;
  @IsOptional() @IsDateString({}, { message: 'Prazo inválido.' }) prazo?: string | null;
  @IsOptional() @IsIn(['BAIXA', 'MEDIA', 'ALTA', '']) classificacao?: string | null;
}

export class TratativaDto {
  @IsString() @Length(2, 3000, { message: 'Escreva o que foi feito ou a mensagem.' }) texto!: string;
  @IsOptional() @IsBoolean() paraAutor?: boolean;
}

export class AcaoDto {
  @IsString() @Length(3, 2000, { message: 'Descreva a ação.' }) descricao!: string;
  @IsOptional() @IsString() @MaxLength(200) local?: string;
  @IsOptional() @IsString() @MaxLength(120) responsavel?: string;
  @IsOptional() @IsString() @MaxLength(200) @Matches(/^$|^[^@\s]+@[^@\s]+\.[^@\s]+$/, { message: 'O e-mail do responsável não parece certo.' }) responsavelEmail?: string;
  @IsOptional() @IsDateString() prazo?: string;
  @IsOptional() @IsIn(['ALTA', 'MEDIA', 'BAIXA']) prioridade?: string;
  @IsOptional() @IsIn(['RAPIDO', 'MEDIO', 'DEMORADO']) esforco?: string;
  @IsOptional() @IsIn(['MANUAL', 'RELATO', 'INSPECAO', 'INVESTIGACAO', 'IA', 'RISCO']) origem?: string;
  @IsOptional() @IsString() @MaxLength(60) origemId?: string;
  @IsOptional() @IsString() @MaxLength(200) origemTexto?: string;
  @IsOptional() @IsIn(HIERARQUIA as unknown as string[]) hierarquia?: string;
  @IsOptional() @IsString() @MaxLength(60) riscoId?: string;
}

// Depois de feita: o risco é avaliado de novo para ver se a medida funcionou.
export class EficaciaDto {
  @IsIn(['1', '2', '3', '4', '5']) severidade!: string;
  @IsIn(['1', '2', '3', '4', '5']) probabilidade!: string;
  @IsOptional() @IsString() @MaxLength(2000) observacao?: string;
  // Levar a nova classificação para o inventário do GHE. Sem a marcação vem true (como antes).
  @IsOptional() @IsBoolean() atualizarRisco?: boolean;
  // Se a medida não baixou o risco, abrir uma nova ação para rever (NR-01, 1.5.5.2).
  @IsOptional() @IsBoolean() novaAcaoSeIneficaz?: boolean;
}

export class AtualizarAcaoDto {
  @IsOptional() @IsString() @Length(3, 2000) descricao?: string;
  @IsOptional() @IsString() @MaxLength(120) responsavel?: string;
  @IsOptional() @IsString() @MaxLength(200) @Matches(/^$|^[^@\s]+@[^@\s]+\.[^@\s]+$/, { message: 'O e-mail do responsável não parece certo.' }) responsavelEmail?: string;
  @IsOptional() @IsDateString() prazo?: string;
  @IsOptional() @IsIn(['ALTA', 'MEDIA', 'BAIXA']) prioridade?: string;
  @IsOptional() @IsIn(['RAPIDO', 'MEDIO', 'DEMORADO']) esforco?: string;
  @IsOptional() @IsIn(['ABERTA', 'ANDAMENTO', 'FEITA']) status?: string;
  @IsOptional() @IsString() @MaxLength(2000) observacao?: string;
  @IsOptional() @IsIn(HIERARQUIA as unknown as string[]) hierarquia?: string;
}

export class CausaDto {
  @IsIn(CATEGORIAS_CAUSA) categoria!: string;
  @IsString() @Length(2, 1000) texto!: string;
}

export class MedidaDto {
  @IsString() @Length(3, 2000) descricao!: string;
  @IsOptional() @IsString() @MaxLength(120) responsavel?: string;
  @IsOptional() @IsDateString() prazo?: string;
  @IsOptional() @IsIn(['ALTA', 'MEDIA', 'BAIXA']) prioridade?: string;
}

export class InvestigacaoDto {
  @IsOptional() @IsString() catId?: string;
  @IsOptional() @IsString() relatoId?: string;
  @IsString() @Length(3, 200, { message: 'Dê um título à investigação.' }) titulo!: string;
  @IsDateString() dataOcorrencia!: string;
  @IsString() @Length(2, 200) local!: string;
  @IsString() @Length(10, 5000, { message: 'Descreva o que aconteceu.' }) descricao!: string;
  @IsString() @Length(2, 500, { message: 'Diga quem participou da investigação.' }) equipe!: string;
  @IsArray() @ArrayMaxSize(7) @IsString({ each: true }) porques!: string[];
  @IsArray() @ArrayMaxSize(40) @ValidateNested({ each: true }) @Type(() => CausaDto) causas!: CausaDto[];
  @IsOptional() @IsString() @MaxLength(5000) conclusao?: string;
  @IsArray() @ArrayMaxSize(30) @ValidateNested({ each: true }) @Type(() => MedidaDto) medidas!: MedidaDto[];
}
