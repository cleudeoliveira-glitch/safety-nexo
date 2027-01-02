import { Controller, Delete, Get, Injectable, Module, NotFoundException, BadRequestException, Param, Post, Put, Res, Body } from '@nestjs/common';
import { IsBoolean } from 'class-validator';
import { randomBytes } from 'crypto';
import { Response } from 'express';
import * as QRCode from 'qrcode';
import { PermiteEmpresa } from '../auth/permite-empresa.decorator';
import { Publica } from '../auth/publica.decorator';
import { ConsultoriaId } from '../common/consultoria.decorator';
import { ContextoDocumentoService } from '../documentos/contexto.service';
import { enviarPdf } from '../documentos/documentos.controller';
import { DocumentosModule } from '../documentos/documentos.module';
import { escape } from '../documentos/layout';
import { PdfService } from '../documentos/pdf.service';
import { PrismaService } from '../prisma/prisma.service';
import { validadeDaTurma } from '../treinamentos/treinamentos.service';

// Carteirinha digital do colaborador (pedido de 15/12, item 14).
// Junta o cadastro do colaborador e os treinamentos que ele fez. Não tem cadastro novo: tudo vem do que já existe.
// O QR leva a uma página pública que mostra SÓ: nome, função, matrícula, empresa, foto (se autorizada) e a situação
// das capacitações. Nunca CPF, endereço, ASO, exame, prontuário ou rosto. Cancelar troca o código e o QR antigo para de abrir.
// A carteirinha ajuda a conferir registros; não substitui a autorização formal (ex.: NR-10, NR-35) nem os documentos obrigatórios.

export type SituacaoCapacitacao = 'VIGENTE' | 'VENCENDO' | 'VENCIDO' | 'SEM_VALIDADE';
export type Capacitacao = { nome: string; norma: string | null; realizadoEm: Date; validade: Date | null; situacao: SituacaoCapacitacao };

export const DIAS_AVISO = 30; // amarelo: vence nos próximos 30 dias

const WEB = () => (process.env.WEB_ORIGIN ?? 'http://localhost:3000').split(',')[0].trim().replace(/\/$/, '');
export const linkCarteirinha = (token: string) => `${WEB()}/carteirinha/${token}`;

// Situação de cada capacitação, uma linha por treinamento (o mais recente de cada norma ou nome).
// Turma ainda não terminada não entra. Sem validade fixa = cinza (sem informação de vencimento).
export function situacaoCapacitacoes(turmas: { nome: string; norma: string | null; fim: Date; validadeMeses: number | null }[], hoje = new Date()): Capacitacao[] {
  const maisRecente = new Map<string, (typeof turmas)[number]>();
  for (const t of turmas) {
    if (t.fim > hoje) continue;
    const chave = (t.norma || t.nome).trim().toUpperCase();
    const atual = maisRecente.get(chave);
    if (!atual || t.fim > atual.fim) maisRecente.set(chave, t);
  }
  const limite = new Date(hoje.getTime() + DIAS_AVISO * 86400000);
  return [...maisRecente.values()]
    .map((t) => {
      const validade = validadeDaTurma(t);
      const situacao: SituacaoCapacitacao = !validade ? 'SEM_VALIDADE' : validade < hoje ? 'VENCIDO' : validade <= limite ? 'VENCENDO' : 'VIGENTE';
      return { nome: t.nome, norma: t.norma, realizadoEm: t.fim, validade, situacao };
    })
    .sort((a, b) => ORDEM[a.situacao] - ORDEM[b.situacao] || a.nome.localeCompare(b.nome, 'pt-BR'));
}
const ORDEM: Record<SituacaoCapacitacao, number> = { VENCIDO: 0, VENCENDO: 1, VIGENTE: 2, SEM_VALIDADE: 3 };

const ROTULO: Record<SituacaoCapacitacao, string> = { VIGENTE: 'Em dia', VENCENDO: 'Vence em breve', VENCIDO: 'Vencido', SEM_VALIDADE: 'Sem validade informada' };
const COR: Record<SituacaoCapacitacao, string> = { VIGENTE: '#16a34a', VENCENDO: '#ca8a04', VENCIDO: '#dc2626', SEM_VALIDADE: '#9ca3af' };

const dataBr = (d: Date) => d.toLocaleDateString('pt-BR', { timeZone: 'UTC' });

@Injectable()
export class CarteirinhaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly contexto: ContextoDocumentoService,
    private readonly pdf: PdfService,
  ) {}

  private async colaborador(consultoriaId: string, empresaId: string, colaboradorId: string) {
    const c = await this.prisma.colaborador.findFirst({
      where: { id: colaboradorId, empresaId, empresa: { consultoriaId } },
      select: {
        id: true, nome: true, cargo: true, matricula: true, dataDesligamento: true,
        carteirinhaToken: true, carteirinhaEmitidaEm: true, carteirinhaFoto: true,
        foto: { select: { imagem: true } },
        treinamentos: { select: { turma: { select: { nome: true, norma: true, fim: true, validadeMeses: true } } } },
        empresa: { select: { razaoSocial: true } },
      },
    });
    if (!c) throw new NotFoundException('Colaborador não encontrado');
    return c;
  }

  private montar(c: Awaited<ReturnType<CarteirinhaService['colaborador']>>) {
    return {
      ativa: !!c.carteirinhaToken,
      link: c.carteirinhaToken ? linkCarteirinha(c.carteirinhaToken) : null,
      emitidaEm: c.carteirinhaEmitidaEm,
      mostrarFoto: c.carteirinhaFoto,
      temFoto: !!c.foto,
      desligado: !!c.dataDesligamento,
      nome: c.nome, cargo: c.cargo, matricula: c.matricula, empresa: c.empresa.razaoSocial,
      capacitacoes: situacaoCapacitacoes(c.treinamentos.map((t) => t.turma)),
    };
  }

  async ver(consultoriaId: string, empresaId: string, colaboradorId: string) {
    return this.montar(await this.colaborador(consultoriaId, empresaId, colaboradorId));
  }

  // Emite (ou reemite) a carteirinha. Se já existe, mantém o mesmo QR e só atualiza a data de emissão.
  async emitir(consultoriaId: string, empresaId: string, colaboradorId: string) {
    const c = await this.colaborador(consultoriaId, empresaId, colaboradorId);
    if (c.dataDesligamento) throw new NotFoundException('Este colaborador saiu da empresa. Não dá para emitir carteirinha.');
    await this.prisma.colaborador.update({
      where: { id: c.id },
      data: { carteirinhaToken: c.carteirinhaToken ?? randomBytes(18).toString('base64url'), carteirinhaEmitidaEm: new Date() },
    });
    return this.ver(consultoriaId, empresaId, colaboradorId);
  }

  // Cancela: o QR antigo para de abrir na hora. Emitir de novo gera outro QR.
  async cancelar(consultoriaId: string, empresaId: string, colaboradorId: string) {
    const c = await this.colaborador(consultoriaId, empresaId, colaboradorId);
    await this.prisma.colaborador.update({ where: { id: c.id }, data: { carteirinhaToken: null, carteirinhaEmitidaEm: null } });
    return this.ver(consultoriaId, empresaId, colaboradorId);
  }

  async mostrarFoto(consultoriaId: string, empresaId: string, colaboradorId: string, mostrar: boolean) {
    const c = await this.colaborador(consultoriaId, empresaId, colaboradorId);
    if (mostrar && !c.foto) throw new BadRequestException('Coloque primeiro a foto em "Foto para a lista de assinatura".');
    await this.prisma.colaborador.update({ where: { id: c.id }, data: { carteirinhaFoto: mostrar } });
    return this.ver(consultoriaId, empresaId, colaboradorId);
  }

  // PDF em folha A4 com a frente e o verso no tamanho de cartão (85,6 x 54 mm), com marcas para recortar.
  async gerarPdf(consultoriaId: string, empresaId: string, colaboradorId: string) {
    const c = await this.colaborador(consultoriaId, empresaId, colaboradorId);
    if (!c.carteirinhaToken) throw new NotFoundException('Emita a carteirinha antes de baixar o PDF.');
    const { logoEmpresa, consultoria } = await this.contexto.carregar(consultoriaId, empresaId, 'CARTEIRINHA');
    const dados = this.montar(c);
    const qr = await QRCode.toDataURL(dados.link!, { margin: 0, width: 300, color: { dark: '#082F3A', light: '#ffffff' } });
    return this.pdf.render(htmlCarteirinha({ ...dados, foto: c.carteirinhaFoto ? c.foto?.imagem ?? null : null, logoEmpresa, consultoria: consultoria.nome, qr }));
  }

  // Página pública do QR. Só o que pode ser mostrado a quem confere na portaria ou na frente de serviço.
  async consultar(token: string) {
    const c = await this.prisma.colaborador.findUnique({
      where: { carteirinhaToken: token },
      select: {
        nome: true, cargo: true, matricula: true, dataDesligamento: true, carteirinhaEmitidaEm: true, carteirinhaFoto: true,
        foto: { select: { imagem: true } },
        treinamentos: { select: { turma: { select: { nome: true, norma: true, fim: true, validadeMeses: true } } } },
        empresa: { select: { razaoSocial: true, exemplo: true, consultoria: { select: { bloqueada: true } } } },
      },
    });
    if (!c || c.empresa.consultoria.bloqueada) throw new NotFoundException('Carteirinha não encontrada ou cancelada.');
    return {
      nome: c.nome, cargo: c.cargo, matricula: c.matricula, empresa: c.empresa.razaoSocial, exemplo: c.empresa.exemplo,
      desligado: !!c.dataDesligamento, emitidaEm: c.carteirinhaEmitidaEm, consultadoEm: new Date(),
      foto: c.carteirinhaFoto ? c.foto?.imagem ?? null : null,
      capacitacoes: c.dataDesligamento ? [] : situacaoCapacitacoes(c.treinamentos.map((t) => t.turma)),
    };
  }
}

type DadosPdf = ReturnType<CarteirinhaService['montar']> & { foto: string | null; logoEmpresa: string | null; consultoria: string; qr: string };

function htmlCarteirinha(d: DadosPdf) {
  const iniciais = d.nome.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
  const linhas = d.capacitacoes.slice(0, 7).map((x) =>
    `<tr><td><span class="ponto" style="background:${COR[x.situacao]}"></span>${escape(x.norma ? `${x.norma}` : x.nome)}</td><td>${x.validade ? dataBr(x.validade) : '—'}</td><td style="color:${COR[x.situacao]}">${ROTULO[x.situacao]}</td></tr>`).join('');
  const mais = d.capacitacoes.length > 7 ? `<p class="mais">+ ${d.capacitacoes.length - 7} no QR code</p>` : '';
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  @page { size: A4; margin: 15mm; }
  body { font-family: Inter, Arial, sans-serif; color: #1f2937; margin: 0; }
  h1 { font-size: 11pt; color: #082F3A; margin: 0 0 4mm; }
  .orienta { font-size: 8pt; color: #6b7280; margin: 0 0 8mm; }
  .linha { display: flex; gap: 10mm; }
  .cartao { width: 85.6mm; height: 54mm; border: 0.2mm dashed #9ca3af; border-radius: 3mm; overflow: hidden; box-sizing: border-box; position: relative; }
  .frente { display: flex; flex-direction: column; }
  .topo { background: linear-gradient(120deg,#0C4A5A,#14806F); color: #fff; padding: 2.2mm 3mm; display: flex; align-items: center; justify-content: space-between; height: 11mm; box-sizing: border-box; }
  .topo img { max-height: 7mm; max-width: 28mm; background: #fff; border-radius: 1mm; padding: 0.6mm; }
  .topo span { font-size: 6.5pt; letter-spacing: .08em; text-transform: uppercase; font-weight: 700; }
  .meio { display: flex; gap: 3mm; padding: 2.5mm 3mm; flex: 1; }
  .foto { width: 19mm; height: 24mm; border-radius: 1.5mm; background: #E6F2F1; display: flex; align-items: center; justify-content: center; font-size: 14pt; font-weight: 700; color: #0C4A5A; overflow: hidden; flex-shrink: 0; }
  .foto img { width: 100%; height: 100%; object-fit: cover; }
  .dados { font-size: 6.6pt; line-height: 1.35; flex: 1; min-width: 0; }
  .nome { font-size: 8.6pt; font-weight: 700; color: #082F3A; line-height: 1.15; margin-bottom: 1mm; }
  .rot { color: #6b7280; }
  .qr { width: 17mm; height: 17mm; align-self: flex-end; }
  .pe { font-size: 5.4pt; color: #6b7280; padding: 0 3mm 1.6mm; }
  .verso { padding: 2.6mm 3mm; font-size: 6.2pt; }
  .verso h2 { font-size: 7.2pt; margin: 0 0 1.4mm; color: #082F3A; }
  table { width: 100%; border-collapse: collapse; }
  td { padding: 0.55mm 0; border-bottom: 0.1mm solid #e5e7eb; }
  td:nth-child(2), td:nth-child(3) { white-space: nowrap; padding-left: 2mm; }
  .ponto { display: inline-block; width: 1.8mm; height: 1.8mm; border-radius: 50%; margin-right: 1.2mm; vertical-align: middle; }
  .mais { margin: 1mm 0 0; color: #6b7280; }
  .aviso { position: absolute; bottom: 1.8mm; left: 3mm; right: 3mm; font-size: 5pt; color: #6b7280; line-height: 1.3; }
  </style></head><body>
  <h1>Carteirinha digital · ${escape(d.nome)}</h1>
  <p class="orienta">Imprima em 100% (sem ajustar à página) e recorte na linha pontilhada. Frente e verso podem ser colados ou plastificados juntos. A situação mais atual está sempre no QR code.</p>
  <div class="linha">
    <div class="cartao frente">
      <div class="topo">${d.logoEmpresa ? `<img src="${d.logoEmpresa}" alt="">` : `<span>${escape(d.empresa)}</span>`}<span>Carteirinha de SST</span></div>
      <div class="meio">
        <div class="foto">${d.foto ? `<img src="${d.foto}" alt="">` : escape(iniciais)}</div>
        <div class="dados">
          <div class="nome">${escape(d.nome)}</div>
          <div><span class="rot">Função:</span> ${escape(d.cargo)}</div>
          ${d.matricula ? `<div><span class="rot">Matrícula:</span> ${escape(d.matricula)}</div>` : ''}
          <div><span class="rot">Empresa:</span> ${escape(d.empresa)}</div>
          <div><span class="rot">Emitida em:</span> ${d.emitidaEm ? dataBr(d.emitidaEm) : '—'}</div>
        </div>
        <img class="qr" src="${d.qr}" alt="QR code">
      </div>
      <div class="pe">Aponte a câmera para o QR code para ver a situação atual dos treinamentos.</div>
    </div>
    <div class="cartao verso">
      <h2>Capacitações</h2>
      ${linhas ? `<table>${linhas}</table>${mais}` : '<p>Nenhum treinamento registrado até a emissão.</p>'}
      <p class="aviso">Situação na data de emissão. Esta carteirinha ajuda a conferir os registros de treinamento e não substitui a autorização formal da empresa nem os documentos obrigatórios. Responsável técnico: ${escape(d.consultoria)}.</p>
    </div>
  </div>
  </body></html>`;
}

class FotoDto { @IsBoolean() mostrar!: boolean; }

@PermiteEmpresa()
@Controller('empresas/:empresaId/colaboradores/:colaboradorId/carteirinha')
export class CarteirinhaController {
  constructor(private readonly carteirinha: CarteirinhaService) {}

  @Get() ver(@ConsultoriaId() c: string, @Param('empresaId') e: string, @Param('colaboradorId') id: string) { return this.carteirinha.ver(c, e, id); }
  @Post() emitir(@ConsultoriaId() c: string, @Param('empresaId') e: string, @Param('colaboradorId') id: string) { return this.carteirinha.emitir(c, e, id); }
  @Delete() cancelar(@ConsultoriaId() c: string, @Param('empresaId') e: string, @Param('colaboradorId') id: string) { return this.carteirinha.cancelar(c, e, id); }
  @Put('foto') foto(@ConsultoriaId() c: string, @Param('empresaId') e: string, @Param('colaboradorId') id: string, @Body() dto: FotoDto) { return this.carteirinha.mostrarFoto(c, e, id, dto.mostrar); }
  @Post('pdf')
  async pdf(@ConsultoriaId() c: string, @Param('empresaId') e: string, @Param('colaboradorId') id: string, @Res() res: Response) {
    enviarPdf(res, await this.carteirinha.gerarPdf(c, e, id), 'Carteirinha.pdf');
  }
}

@Publica()
@Controller('carteirinha')
export class CarteirinhaPublicaController {
  constructor(private readonly carteirinha: CarteirinhaService) {}
  @Get(':token') consultar(@Param('token') t: string) { return this.carteirinha.consultar(t); }
}

@Module({ imports: [DocumentosModule], controllers: [CarteirinhaController, CarteirinhaPublicaController], providers: [CarteirinhaService] })
export class CarteirinhaModule {}
