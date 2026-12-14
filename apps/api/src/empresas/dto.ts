import { Type } from 'class-transformer';
import { EhCnpj, EhCpf } from '../common/documentos-br';
import { ArrayMinSize, IsArray, IsDateString, IsBoolean, IsIn, IsInt, IsOptional, IsString, Length, Matches, Max, Min, ValidateNested } from 'class-validator';

export class CreateEmpresaDto {
  @IsString()
  @Length(2, 200)
  razaoSocial!: string;

  @IsString()
  @Length(14, 18, { message: 'O CNPJ tem 14 números.' })
  @EhCnpj()
  cnpj!: string;

  @IsOptional()
  @IsString()
  cnae?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(4)
  grauRisco?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  numFuncionarios?: number;

  @IsOptional()
  @IsString()
  @Length(2, 120)
  responsavelTecnicoNome?: string;

  @IsOptional()
  @IsString()
  @Length(2, 60)
  responsavelTecnicoRegistro?: string;

  @IsOptional()
  @IsString()
  @Length(2, 120)
  responsavelTecnicoFormacao?: string;

  @IsOptional()
  @IsString()
  @Length(2, 60)
  responsavelTecnicoArt?: string;

  @IsOptional()
  @IsString()
  @Length(5, 300)
  endereco?: string;

  @IsOptional()
  @IsString()
  @Length(2, 120)
  representanteLegalNome?: string;

  @IsOptional()
  @IsString()
  @Length(0, 4000)
  descricaoProcessos?: string;
}

export class EpiComplDto {
  @IsBoolean() medProtecao!: boolean;
  @IsBoolean() condFuncto!: boolean;
  @IsBoolean() usoInint!: boolean;
  @IsBoolean() przValid!: boolean;
  @IsBoolean() periodicTroca!: boolean;
  @IsBoolean() higienizacao!: boolean;
}

// Dados do agente para o S-2240 (Tabela 24, unidade de medida, EPC/EPI).
export class EsocialRiscoDto {
  @IsOptional() @Matches(/^\d{2}\.\d{2}\.\d{3}$/, { message: 'O código da Tabela 24 tem o formato 00.00.000.' }) codAgNoc?: string;
  @IsOptional() @IsInt() @Min(1) @Max(30) unMed?: number;
  @IsOptional() @IsIn([0, 1, 2]) utilizEPC?: number;
  @IsOptional() @IsIn([0, 1, 2]) utilizEPI?: number;
  @IsOptional() @ValidateNested() @Type(() => EpiComplDto) epiCompl?: EpiComplDto;
}

export class AvaliacaoRiscoDto {
  @IsIn(['QUALITATIVA', 'QUANTITATIVA'])
  tipoAvaliacao!: string;

  @IsOptional() @IsString() @Length(0, 60) intensidade?: string;
  @IsOptional() @IsString() @Length(0, 60) limiteTolerancia?: string;
  @IsOptional() @IsString() @Length(0, 200) tecnicaMedicao?: string;
  @IsOptional() @IsBoolean() epcEficaz?: boolean;
  @IsOptional() @IsBoolean() epiEficaz?: boolean;
  @IsOptional() @IsString() @Length(0, 60) epiCa?: string;
  @IsOptional() @IsString() @Length(0, 20) codigoAnexoIv?: string;
  @IsBoolean() aposentadoriaEspecial!: boolean;
  @IsOptional() @IsString() @Length(0, 10) anexoNr15?: string | null;
  @IsOptional() @IsIn(['NAO', 'MINIMO', 'MEDIO', 'MAXIMO']) grauInsalubridade?: string | null;
  @IsOptional() @ValidateNested() @Type(() => EsocialRiscoDto) esocial?: EsocialRiscoDto;
}

export class PericulosidadeDto {
  @IsIn(['NENHUM', 'EXPLOSIVOS', 'INFLAMAVEIS', 'SEGURANCA', 'ELETRICIDADE', 'MOTOCICLETA', 'RADIACOES'], { message: 'Escolha o anexo da NR-16 ou "não perigoso".' })
  anexo!: string;
  @IsOptional() @IsString() @Length(0, 2000) justificativa?: string;
}

// Categorias da CNH. C, D e E pedem exame toxicológico (S-2221).
export const CATEGORIAS_CNH = ['A', 'B', 'C', 'D', 'E', 'AB', 'AC', 'AD', 'AE'];

export class CreateColaboradorDto {
  @IsString()
  @Length(2, 200)
  nome!: string;

  @IsOptional()
  @IsString()
  @EhCpf()
  cpf?: string;

  @IsString()
  cargo!: string;

  @IsOptional()
  @IsString()
  cbo?: string;

  @IsOptional()
  @IsDateString({}, { message: 'Data de admissão inválida.' })
  dataAdmissao?: string;

  @IsOptional()
  @IsString()
  gheId?: string;

  @IsOptional() @IsString() @Length(1, 30) matricula?: string;
  @IsOptional() @Matches(/^\d{3}$/, { message: 'A categoria do eSocial tem 3 dígitos (ex.: 901 para estagiário).' }) codCateg?: string;
  @IsOptional() @IsIn(CATEGORIAS_CNH, { message: 'Categoria da CNH inválida (A, B, C, D, E, AB, AC, AD ou AE).' }) cnhCategoria?: string;
  @IsOptional() @IsDateString({}, { message: 'Validade da CNH inválida.' }) cnhValidade?: string;
}

export class EsocialColaboradorDto {
  @IsOptional() @IsString() @Length(0, 30) matricula?: string;
  @IsOptional() @Matches(/^(\d{3})?$/, { message: 'A categoria do eSocial tem 3 dígitos (ex.: 901 para estagiário).' }) codCateg?: string;
  @IsOptional() @EhCpf() cpf?: string;
}

export class CodigoExameDto {
  @Matches(/^(\d{4})?$/, { message: 'O código da Tabela 27 tem 4 dígitos.' }) codigoEsocial!: string;
}

export class FuncaoGheDto {
  @IsString() @Length(2, 120, { message: 'Escreva o nome da função (ex.: Soldador).' }) nome!: string;
  @IsOptional() @Matches(/^(\d{4}-?\d{2})?$/, { message: 'O CBO tem 6 números (ex.: 7243-15).' }) cbo?: string;
  @IsOptional() @IsString() @Length(0, 2000) atividades?: string;
  // Usada quando a empresa não tem cadastro de colaboradores: quantos trabalham nesta função.
  @IsOptional() @IsInt({ message: 'A quantidade de trabalhadores é um número inteiro.' }) @Min(0) @Max(100000) quantidade?: number;
}

export class AmbienteGheDto {
  @IsOptional() @IsString() @Length(0, 200) edificacao?: string;
  @IsOptional() @IsString() @Length(0, 120) piso?: string;
  @IsOptional() @IsString() @Length(0, 120) paredes?: string;
  @IsOptional() @IsString() @Length(0, 120) cobertura?: string;
  @IsOptional() @IsString() @Length(0, 40) peDireito?: string;
  @IsOptional() @IsIn(['', 'NATURAL', 'ARTIFICIAL', 'MISTA']) iluminacao?: string;
  @IsOptional() @IsIn(['', 'NATURAL', 'ARTIFICIAL', 'MISTA', 'CLIMATIZADA']) ventilacao?: string;
  @IsOptional() @IsBoolean() ceuAberto?: boolean;
  @IsOptional() @IsBoolean() confinado?: boolean;
  @IsOptional() @IsString() @Length(0, 500) maquinas?: string;
  @IsOptional() @IsString() @Length(0, 1000) produtos?: string;
  @IsOptional() @IsString() @Length(0, 200) ruidoFundo?: string;
  @IsOptional() @IsString() @Length(0, 2000) observacoes?: string;
}

// GHE é criado por setor e função (NR-01, 1.5.7.3.2), nunca por pessoa.
export class CreateGheDto {
  @IsOptional() @IsString() @Length(2, 200) nome?: string;
  @IsOptional() @IsString() @Length(0, 30) codigo?: string;
  @IsOptional() @IsString() @Length(0, 120) unidade?: string;
  @IsString() @Length(2, 120, { message: 'Informe o setor do GHE (ex.: Administrativo).' }) setor!: string;
  @IsArray() @ArrayMinSize(1, { message: 'Inclua pelo menos uma função no GHE. O GHE é formado por funções, não por pessoas.' })
  @ValidateNested({ each: true }) @Type(() => FuncaoGheDto) funcoes!: FuncaoGheDto[];
  @IsOptional() @ValidateNested() @Type(() => AmbienteGheDto) ambiente?: AmbienteGheDto;
  @IsOptional() @IsString() descricao?: string;
}

export class CreateGheRiscoDto {
  @IsIn(['FISICO', 'QUIMICO', 'BIOLOGICO', 'ERGONOMICO', 'ACIDENTE'])
  tipo!: string;

  @IsString()
  @Length(2, 200)
  agente!: string;

  @IsString()
  @Length(2, 300)
  fonteGeradora!: string;

  @IsOptional()
  @IsString()
  medidasControle?: string;

  @IsOptional() @IsString() @Length(0, 2000) medidasEpc?: string;
  @IsOptional() @IsString() @Length(0, 2000) medidasEpi?: string;

  // Matriz 5x5: de 1 a 5. BAIXA, MEDIA e ALTA (matriz antiga) ainda são aceitos e viram 2, 3 e 5.
  @IsOptional()
  @IsIn(['1', '2', '3', '4', '5', 'BAIXA', 'MEDIA', 'ALTA'], { message: 'A severidade vai de 1 a 5.' })
  severidade?: string;

  @IsOptional()
  @IsIn(['1', '2', '3', '4', '5', 'BAIXA', 'MEDIA', 'ALTA'], { message: 'A probabilidade vai de 1 a 5.' })
  probabilidade?: string;

  @IsOptional()
  @IsString()
  @Length(0, 500)
  possiveisLesoes?: string;
}

// Ajuste de um risco já cadastrado: classificação (NR-01, 1.5.4.4.2), lesões e medidas.
export class UpdateGheRiscoDto {
  @IsOptional() @IsIn(['1', '2', '3', '4', '5', 'BAIXA', 'MEDIA', 'ALTA'], { message: 'A severidade vai de 1 a 5.' }) severidade?: string;
  @IsOptional() @IsIn(['1', '2', '3', '4', '5', 'BAIXA', 'MEDIA', 'ALTA'], { message: 'A probabilidade vai de 1 a 5.' }) probabilidade?: string;
  @IsOptional() @IsString() @Length(0, 500) possiveisLesoes?: string;
  @IsOptional() @IsString() @Length(0, 2000) medidasControle?: string;
  @IsOptional() @IsString() @Length(0, 2000) medidasEpc?: string;
  @IsOptional() @IsString() @Length(0, 2000) medidasEpi?: string;
}

export class CreateExameGheDto {
  @IsString()
  @Length(2, 200)
  nome!: string;

  @IsIn(['CLINICO', 'COMPLEMENTAR'])
  tipo!: string;

  @IsOptional() @IsBoolean() admissional?: boolean;
  @IsOptional() @IsBoolean() periodico?: boolean;
  @IsOptional() @IsBoolean() retornoTrabalho?: boolean;
  @IsOptional() @IsBoolean() mudancaRisco?: boolean;
  @IsOptional() @IsBoolean() demissional?: boolean;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(60)
  periodicidadeMeses?: number;

  @IsOptional() @Matches(/^(\d{4})?$/, { message: 'O código da Tabela 27 tem 4 dígitos.' }) codigoEsocial?: string;
}

export class MedicoPcmsoDto {
  @IsString()
  @Length(2, 200)
  nome!: string;

  @IsString()
  @Length(4, 20)
  crm!: string;
}

const UFS = ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];

export class UpdateEmpresaDto {
  // eSocial
  @IsOptional() @EhCpf('CPF do médico do PCMSO inválido. Confira os números.') medicoPcmsoCpf?: string;
  @IsOptional() @IsIn(UFS, { message: 'UF do CRM do médico do PCMSO inválida.' }) medicoPcmsoUf?: string;
  @IsOptional() @EhCpf('CPF do responsável técnico inválido. Confira os números.') responsavelTecnicoCpf?: string;
  @IsOptional() @IsIn(['CRM', 'CREA', 'OUTRO']) responsavelTecnicoConselho?: string;
  @IsOptional() @IsIn(UFS, { message: 'UF do registro do responsável técnico inválida.' }) responsavelTecnicoUf?: string;
  @IsOptional() @IsIn(['PRODUCAO_RESTRITA', 'PRODUCAO']) esocialAmbiente?: string;

  @IsOptional()
  @IsString()
  @Length(2, 200)
  razaoSocial?: string;

  @IsOptional()
  @IsString()
  @Length(14, 18, { message: 'O CNPJ tem 14 números.' })
  @EhCnpj()
  cnpj?: string;

  @IsOptional()
  @IsString()
  cnae?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(4)
  grauRisco?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  numFuncionarios?: number;

  @IsOptional()
  @IsString()
  @Length(2, 120)
  responsavelTecnicoNome?: string;

  @IsOptional()
  @IsString()
  @Length(2, 60)
  responsavelTecnicoRegistro?: string;

  @IsOptional()
  @IsString()
  @Length(2, 120)
  responsavelTecnicoFormacao?: string;

  @IsOptional()
  @IsString()
  @Length(2, 60)
  responsavelTecnicoArt?: string;

  @IsOptional()
  @IsString()
  @Length(5, 300)
  endereco?: string;

  @IsOptional()
  @IsString()
  @Length(2, 120)
  representanteLegalNome?: string;

  // Antes ficava de fora aqui e a "visão geral" não era salva ao editar a empresa.
  @IsOptional()
  @IsString()
  @Length(0, 4000)
  descricaoProcessos?: string;

  @IsOptional()
  @IsString()
  @Length(0, 120)
  localPadrao?: string;

  // Trabalhadores por função: pelo cadastro de colaboradores (false) ou digitados no GHE (true).
  @IsOptional()
  @IsBoolean()
  trabalhadoresDigitados?: boolean;

  @IsOptional()
  @IsBoolean()
  mostrarNomesTrabalhadores?: boolean;

  // Só no PGR: esconder o quadro de trabalhadores por função e o médico do PCMSO.
  @IsOptional()
  @IsBoolean()
  ocultarTrabalhadoresPgr?: boolean;

  @IsOptional()
  @IsBoolean()
  ocultarMedicoPgr?: boolean;
}

export class CopiarDadosDto {
  @IsString() origemId!: string;
  // Vazio copia todos os GHEs da empresa de origem.
  @IsOptional() @IsArray() @IsString({ each: true }) gheIds?: string[];
  @IsOptional() @IsBoolean() responsaveis?: boolean;
}

export class ExcluirEmpresaDto {
  @IsString() @Length(1, 300) confirmacao!: string;
}

// Assistente de implantação: marca ou desmarca "Não se aplica" num passo.
export class NaoAplicaDto {
  @IsBoolean() naoAplica!: boolean;
}
