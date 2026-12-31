import { BadRequestException, HttpException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'crypto';
import { join } from 'path';
import * as QRCode from 'qrcode';
import { Guarda } from '../common/guarda';
import { ContextoDocumentoService } from '../documentos/contexto.service';
import { PdfService } from '../documentos/pdf.service';
import { analisarFoto } from '../ia/ia';
import { grau5, nivelRisco, pontosRisco } from '../documentos/nivel-risco';
import { PRAZO_POR_NIVEL, SUGESTAO_POR_TIPO } from './hierarquia';
import { PrismaService } from '../prisma/prisma.service';
import { AcaoDto, AtualizarAcaoDto, EficaciaDto, InvestigacaoDto, RelatoPublicoDto, TratarRelatoDto, TratativaDto } from './dto';
import { limparProtocolo, NOME_SITUACAO, novoProtocolo, semMetadados, SituacaoRelato, situacaoFechada } from './relato-protocolo';
import { cartazHtml, investigacaoHtml, planoAcaoHtml } from './templates';

const guarda = new Guarda('prevencao', process.env.PREVENCAO_DIR ?? join(__dirname, '..', '..', 'storage', 'prevencao'));
const WEB = () => (process.env.WEB_ORIGIN ?? 'http://localhost:3000').split(',')[0].trim().replace(/\/$/, '');
const FOTOS = ['image/jpeg', 'image/png', 'image/webp'];
const ext = (mime: string) => (mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg');
export const linkRelato = (token: string) => `${WEB()}/relato/${token}`;

// Limite simples contra abuso da página pública: 20 relatos por hora por endereço.
const envios = new Map<string, number[]>();
function limitar(ip: string) {
  const agora = Date.now();
  const lista = (envios.get(ip) ?? []).filter((t) => agora - t < 3600_000);
  if (lista.length >= 20) throw new HttpException('Muitos relatos seguidos deste aparelho. Tente de novo mais tarde.', HttpStatus.TOO_MANY_REQUESTS);
  lista.push(agora);
  envios.set(ip, lista);
}

// Consulta de protocolo: 30 por hora por endereço (o protocolo é aleatório, isso só evita tentativa em massa).
const consultas = new Map<string, number[]>();
function limitarConsulta(ip: string) {
  const agora = Date.now();
  const lista = (consultas.get(ip) ?? []).filter((t) => agora - t < 3600_000);
  if (lista.length >= 30) throw new HttpException('Muitas consultas seguidas deste aparelho. Tente de novo mais tarde.', HttpStatus.TOO_MANY_REQUESTS);
  lista.push(agora);
  consultas.set(ip, lista);
  if (consultas.size > 10_000) consultas.clear();
}

type Foto = Express.Multer.File | undefined;
function conferirFoto(f: Foto) {
  if (f && !FOTOS.includes(f.mimetype)) throw new BadRequestException('A foto precisa ser JPG, PNG ou WEBP.');
}

@Injectable()
export class PrevencaoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly contexto: ContextoDocumentoService,
    private readonly pdf: PdfService,
  ) {}

  private async empresa(consultoriaId: string, empresaId: string) {
    const e = await this.prisma.empresa.findFirst({ where: { id: empresaId, consultoriaId } });
    if (!e) throw new NotFoundException('Empresa não encontrada');
    return e;
  }

  // ---------- Relatos pelo QR code ----------

  async qr(consultoriaId: string, empresaId: string, novo = false) {
    const e = await this.empresa(consultoriaId, empresaId);
    let token = e.relatoToken;
    if (!token || novo) {
      token = randomBytes(12).toString('base64url');
      await this.prisma.empresa.update({ where: { id: empresaId }, data: { relatoToken: token } });
    }
    const link = linkRelato(token);
    return { link, qr: await QRCode.toDataURL(link, { margin: 1, width: 600 }) };
  }

  async cartaz(consultoriaId: string, empresaId: string) {
    const { link, qr } = await this.qr(consultoriaId, empresaId);
    const { empresa, logoEmpresa, consultoria } = await this.contexto.carregar(consultoriaId, empresaId, 'CARTAZ_RELATO');
    return this.pdf.render(cartazHtml({ empresa: empresa.razaoSocial, logoEmpresa, consultoria, link, qr }));
  }

  private async porToken(token: string) {
    const e = await this.prisma.empresa.findUnique({ where: { relatoToken: token }, select: { id: true, razaoSocial: true, consultoria: { select: { nome: true, bloqueada: true } } } });
    if (!e || e.consultoria.bloqueada) throw new NotFoundException('Este QR code não está mais ativo. Avise a segurança do trabalho.');
    return e;
  }

  async publico(token: string) {
    const e = await this.porToken(token);
    const setores = await this.prisma.ghe.findMany({ where: { empresaId: e.id }, select: { nome: true }, orderBy: { nome: 'asc' } });
    return { empresa: e.razaoSocial, consultoria: e.consultoria.nome, setores: setores.map((s) => s.nome) };
  }

  async relatar(token: string, ip: string, d: RelatoPublicoDto, foto: Foto) {
    limitar(ip);
    conferirFoto(foto);
    const e = await this.porToken(token);
    const relato = await this.prisma.$transaction(async (tx) => {
      const ultimo = await tx.relato.findFirst({ where: { empresaId: e.id }, orderBy: { numero: 'desc' }, select: { numero: true } });
      return tx.relato.create({ data: { empresaId: e.id, numero: (ultimo?.numero ?? 0) + 1, tipo: d.tipo, descricao: d.descricao.trim(), local: d.local?.trim() || null, nome: d.tipo === 'DENUNCIA' ? null : d.nome?.trim() || null, protocolo: novoProtocolo() } });
    });
    if (foto) {
      const caminho = `relatos/${e.id}/${relato.id}.${ext(foto.mimetype)}`;
      // Sem localização, modelo do celular e outros dados escondidos na foto: protege quem relatou.
      await guarda.gravar(caminho, semMetadados(foto.buffer, foto.mimetype), foto.mimetype);
      await this.prisma.relato.update({ where: { id: relato.id }, data: { fotoPath: caminho } });
    }
    return { ok: true, numero: relato.numero, protocolo: relato.protocolo };
  }

  // Quem relatou acompanha pelo protocolo: só a situação, as datas e as mensagens escritas para ele.
  // Não volta o texto do relato, a foto, o nome nem nada do tratamento interno.
  async acompanhar(protocolo: string, ip: string) {
    limitarConsulta(ip);
    const r = await this.prisma.relato.findUnique({
      where: { protocolo: limparProtocolo(protocolo) },
      select: { protocolo: true, tipo: true, status: true, criadoEm: true, atualizadoEm: true, concluidoEm: true, prazo: true, resposta: true,
        empresa: { select: { razaoSocial: true, consultoria: { select: { bloqueada: true } } } },
        tratativas: { where: { paraAutor: true }, orderBy: { criadoEm: 'asc' }, select: { texto: true, criadoEm: true } } },
    });
    if (!r || r.empresa.consultoria.bloqueada) throw new NotFoundException('Protocolo não encontrado. Confira se digitou igual ao comprovante.');
    const situacao = (r.status in NOME_SITUACAO ? r.status : 'NOVO') as SituacaoRelato;
    return {
      protocolo: r.protocolo, empresa: r.empresa.razaoSocial, tipo: r.tipo, situacao, nomeSituacao: NOME_SITUACAO[situacao],
      recebidoEm: r.criadoEm, atualizadoEm: r.atualizadoEm ?? r.criadoEm, concluidoEm: r.concluidoEm, prazo: r.prazo,
      mensagens: r.tratativas.map((t) => ({ texto: t.texto, em: t.criadoEm })),
    };
  }

  // A empresa cliente não vê as denúncias: elas podem envolver a própria chefia.
  async relatos(consultoriaId: string, empresaId: string, ehEmpresa = false) {
    await this.empresa(consultoriaId, empresaId);
    const lista = await this.prisma.relato.findMany({ where: { empresaId, ...(ehEmpresa ? { tipo: { not: 'DENUNCIA' } } : {}) }, orderBy: { numero: 'desc' }, include: { tratativas: { orderBy: { criadoEm: 'asc' } } } });
    const acoes = await this.prisma.acaoCorretiva.findMany({ where: { empresaId, origem: 'RELATO' }, select: { origemId: true } });
    const comAcao = new Set(acoes.map((a) => a.origemId));
    return lista.map(({ fotoPath, ...r }) => ({ ...r, temFoto: !!fotoPath, acoes: comAcao.has(r.id) }));
  }

  // Relato apagado (engano, repetido, brincadeira): sai com a foto. As ações do plano que nasceram dele ficam, sem o vínculo.
  async removerRelato(consultoriaId: string, empresaId: string, id: string) {
    await this.empresa(consultoriaId, empresaId);
    const r = await this.prisma.relato.findFirst({ where: { id, empresaId }, select: { fotoPath: true } });
    if (!r) throw new NotFoundException('Relato não encontrado');
    await this.prisma.relato.delete({ where: { id } });
    if (r.fotoPath) await guarda.apagar(r.fotoPath).catch(() => undefined);
    return { ok: true };
  }

  private async relato(consultoriaId: string, empresaId: string, id: string, ehEmpresa = false) {
    await this.empresa(consultoriaId, empresaId);
    const r = await this.prisma.relato.findFirst({ where: { id, empresaId, ...(ehEmpresa ? { tipo: { not: 'DENUNCIA' } } : {}) } });
    if (!r) throw new NotFoundException('Relato não encontrado');
    return r;
  }

  async fotoRelato(consultoriaId: string, empresaId: string, id: string, ehEmpresa = false) {
    const r = await this.relato(consultoriaId, empresaId, id, ehEmpresa);
    if (!r.fotoPath) throw new NotFoundException('Este relato não tem foto');
    return { dados: await guarda.ler(r.fotoPath), tipo: r.fotoPath.endsWith('.png') ? 'image/png' : r.fotoPath.endsWith('.webp') ? 'image/webp' : 'image/jpeg' };
  }

  async tratar(consultoriaId: string, empresaId: string, id: string, d: TratarRelatoDto, ehEmpresa = false, quem = '—') {
    const r = await this.relato(consultoriaId, empresaId, id, ehEmpresa);
    const fechou = situacaoFechada(d.status);
    const atualizado = await this.prisma.relato.update({
      where: { id },
      data: {
        status: d.status, resposta: d.resposta === undefined ? r.resposta : d.resposta?.trim() || null,
        ...(d.responsavel !== undefined ? { responsavel: d.responsavel?.trim() || null } : {}),
        ...(d.prazo !== undefined ? { prazo: d.prazo ? new Date(d.prazo) : null } : {}),
        ...(d.classificacao !== undefined ? { classificacao: d.classificacao || null } : {}),
        concluidoEm: fechou ? (r.concluidoEm ?? new Date()) : null, atualizadoEm: new Date(),
      },
    });
    // Mudança de situação fica no histórico do relato (interno: quem relatou vê só a situação nova).
    if (r.status !== d.status) {
      await this.prisma.relatoTratativa.create({ data: { relatoId: id, texto: `Situação: ${NOME_SITUACAO[d.status as SituacaoRelato] ?? d.status}.`, status: d.status, autorNome: quem } });
    }
    return atualizado;
  }

  async novaTratativa(consultoriaId: string, empresaId: string, id: string, d: TratativaDto, ehEmpresa = false, quem = '—') {
    const r = await this.relato(consultoriaId, empresaId, id, ehEmpresa);
    if (d.paraAutor && !r.protocolo) throw new BadRequestException('Este relato chegou antes do protocolo: quem relatou não tem como ler mensagens. Registre como anotação interna.');
    const t = await this.prisma.relatoTratativa.create({ data: { relatoId: id, texto: d.texto.trim(), paraAutor: !!d.paraAutor, status: r.status, autorNome: quem } });
    await this.prisma.relato.update({ where: { id }, data: { atualizadoEm: new Date() } });
    return t;
  }

  async removerTratativa(consultoriaId: string, empresaId: string, id: string, tratativaId: string) {
    await this.relato(consultoriaId, empresaId, id);
    const t = await this.prisma.relatoTratativa.findFirst({ where: { id: tratativaId, relatoId: id }, select: { id: true } });
    if (!t) throw new NotFoundException('Registro não encontrado');
    await this.prisma.relatoTratativa.delete({ where: { id: t.id } });
    return { ok: true };
  }

  async analisarRelato(consultoriaId: string, empresaId: string, id: string) {
    const r = await this.relato(consultoriaId, empresaId, id);
    if (!r.fotoPath) throw new BadRequestException('A análise da IA usa a foto, e este relato não tem foto.');
    const foto = await this.fotoRelato(consultoriaId, empresaId, id);
    const analise = await analisarFoto(foto, `${r.tipo.replace('_', ' ').toLowerCase()}: ${r.descricao}${r.local ? ` (local: ${r.local})` : ''}`);
    await this.prisma.relato.update({ where: { id }, data: { analiseIa: analise, status: r.status === 'NOVO' ? 'EM_ANALISE' : r.status } });
    return analise;
  }

  // ---------- Plano de ação ----------

  // Plano de ação único da empresa: relatos, inspeções, investigações, psicossocial, AET e riscos do PGR.
  async acoes(consultoriaId: string, empresaId: string) {
    await this.empresa(consultoriaId, empresaId);
    const lista = await this.prisma.acaoCorretiva.findMany({
      where: { empresaId }, orderBy: [{ status: 'asc' }, { prazo: 'asc' }, { criadoEm: 'desc' }],
      include: { risco: { select: { agente: true, severidade: true, probabilidade: true, ghe: { select: { nome: true } } } } },
    });
    return lista.map(({ evidenciaPath, risco, ...a }) => ({
      ...a, temEvidencia: !!evidenciaPath, somenteLeitura: false,
      risco: risco ? { agente: risco.agente, ghe: risco.ghe.nome, severidade: grau5(risco.severidade), probabilidade: grau5(risco.probabilidade) } : null,
    }));
  }

  private async riscoDaEmpresa(empresaId: string, riscoId: string) {
    const r = await this.prisma.gheRisco.findFirst({ where: { id: riscoId, ghe: { empresaId } }, include: { ghe: { select: { nome: true } } } });
    if (!r) throw new BadRequestException('Risco não encontrado nesta empresa.');
    return r;
  }

  async criarAcao(consultoriaId: string, empresaId: string, d: AcaoDto) {
    await this.empresa(consultoriaId, empresaId);
    const risco = d.riscoId ? await this.riscoDaEmpresa(empresaId, d.riscoId) : null;
    // Ação que nasce de denúncia vai para o plano da empresa (que a empresa vê e sai no PGR): a origem fica genérica,
    // sem o número do relato, para não ajudar ninguém a ligar a ação a quem denunciou.
    let origemTexto = d.origemTexto?.trim() || null;
    if (d.origem === 'RELATO' && d.origemId) {
      const r = await this.prisma.relato.findFirst({ where: { id: d.origemId, empresaId }, select: { tipo: true } });
      if (r?.tipo === 'DENUNCIA') origemTexto = 'Canal de denúncia (sigiloso)';
    }
    return this.prisma.acaoCorretiva.create({
      data: {
        hierarquia: d.hierarquia ?? null, riscoId: risco?.id ?? null,
        nivelAntes: risco ? `${grau5(risco.severidade)}x${grau5(risco.probabilidade)}` : null,
        empresaId, descricao: d.descricao.trim(), local: d.local?.trim() || null, responsavel: d.responsavel?.trim() || null,
        responsavelEmail: d.responsavelEmail?.trim().toLowerCase() || null,
        prazo: d.prazo ? new Date(d.prazo) : null, prioridade: d.prioridade ?? 'MEDIA', esforco: d.esforco ?? 'MEDIO',
        origem: d.origem ?? 'MANUAL', origemId: d.origemId ?? null, origemTexto,
      },
    });
  }

  private async acao(consultoriaId: string, empresaId: string, id: string) {
    await this.empresa(consultoriaId, empresaId);
    const a = await this.prisma.acaoCorretiva.findFirst({ where: { id, empresaId } });
    if (!a) throw new NotFoundException('Ação não encontrada');
    return a;
  }

  async atualizarAcao(consultoriaId: string, empresaId: string, id: string, quem: string, d: AtualizarAcaoDto) {
    const a = await this.acao(consultoriaId, empresaId, id);
    const fechando = d.status === 'FEITA' && a.status !== 'FEITA';
    const reabrindo = !!d.status && d.status !== 'FEITA' && a.status === 'FEITA';
    return this.prisma.acaoCorretiva.update({
      where: { id },
      data: {
        ...(d.descricao !== undefined ? { descricao: d.descricao.trim() } : {}),
        ...(d.responsavel !== undefined ? { responsavel: d.responsavel.trim() || null } : {}),
        // E-mail ou prazo novo: o lembrete volta a valer do zero.
        ...(d.responsavelEmail !== undefined ? { responsavelEmail: d.responsavelEmail.trim().toLowerCase() || null, responsavelAvisadoEm: null } : {}),
        ...(d.prazo !== undefined ? { prazo: d.prazo ? new Date(d.prazo) : null, responsavelAvisadoEm: null } : {}),
        ...(d.prioridade ? { prioridade: d.prioridade } : {}),
        ...(d.esforco ? { esforco: d.esforco } : {}),
        ...(d.hierarquia ? { hierarquia: d.hierarquia } : {}),
        ...(d.observacao !== undefined ? { observacao: d.observacao.trim() || null } : {}),
        ...(d.status ? { status: d.status } : {}),
        ...(fechando ? { feitaEm: new Date(), feitaPor: quem } : {}),
        ...(reabrindo ? { feitaEm: null, feitaPor: null } : {}),
      },
    });
  }

  // Reavaliação depois da ação feita (NR-01, 1.5.5.2): nível antes e depois, e o inventário é atualizado.
  async eficacia(consultoriaId: string, empresaId: string, id: string, quem: string, d: EficaciaDto) {
    const a = await this.acao(consultoriaId, empresaId, id);
    if (a.status !== 'FEITA') throw new BadRequestException('Primeiro conclua a ação. Depois avalie se ela funcionou.');
    const depois = `${d.severidade}x${d.probabilidade}`;
    let antes = a.nivelAntes;
    if (a.riscoId) {
      const r = await this.prisma.gheRisco.findUnique({ where: { id: a.riscoId } });
      if (r) {
        antes = antes ?? `${grau5(r.severidade)}x${grau5(r.probabilidade)}`;
        // O inventário só muda quando a pessoa marca (a tela pergunta antes).
        if (d.atualizarRisco !== false) await this.prisma.gheRisco.update({ where: { id: r.id }, data: { severidade: d.severidade, probabilidade: d.probabilidade } });
      }
    }
    const [sa, pa] = (antes ?? '').split('x');
    const eficaz = antes ? pontosRisco(d.severidade, d.probabilidade) < pontosRisco(sa, pa) : nivelRisco(d.severidade, d.probabilidade) === 'BAIXO';
    const nota = d.observacao?.trim() ? `Eficácia (${quem}): ${d.observacao.trim()}` : null;
    const avaliada = await this.prisma.acaoCorretiva.update({
      where: { id },
      data: { nivelAntes: antes, nivelDepois: depois, eficaz, verificadaEm: new Date(), ...(nota ? { observacao: [a.observacao, nota].filter(Boolean).join('\n') } : {}) },
    });
    // Medida que não funcionou: a ação fica no histórico como "não eficaz" e uma nova entra no plano para rever (NR-01, 1.5.5.2).
    if (!eficaz && d.novaAcaoSeIneficaz) {
      const prazo = new Date(); prazo.setUTCHours(12, 0, 0, 0); prazo.setUTCDate(prazo.getUTCDate() + 30);
      await this.prisma.acaoCorretiva.create({
        data: {
          empresaId, origem: 'MANUAL', origemId: a.id, origemTexto: 'Reavaliação: a medida anterior não baixou o risco',
          descricao: `Rever a medida: "${a.descricao}" não baixou o risco (nível ${antes ?? '?'} → ${depois}).`.slice(0, 2000),
          local: a.local, responsavel: a.responsavel, responsavelEmail: a.responsavelEmail, prazo, prioridade: 'ALTA', riscoId: a.riscoId, nivelAntes: depois,
        },
      });
    }
    return avaliada;
  }

  // Cria uma ação para cada risco moderado ou acima do inventário que ainda não tem ação aberta.
  async acoesDosRiscos(consultoriaId: string, empresaId: string) {
    await this.empresa(consultoriaId, empresaId);
    const riscos = await this.prisma.gheRisco.findMany({ where: { ghe: { empresaId } }, include: { ghe: { select: { nome: true } }, acoes: { where: { status: { not: 'FEITA' } }, select: { id: true } } } });
    const hoje = new Date(); hoje.setUTCHours(12, 0, 0, 0);
    const novas = riscos.flatMap((r) => {
      const nivel = nivelRisco(r.severidade, r.probabilidade);
      if (nivel === 'BAIXO' || r.acoes.length) return [];
      const sug = SUGESTAO_POR_TIPO[r.tipo] ?? SUGESTAO_POR_TIPO.ACIDENTE;
      const prazo = new Date(hoje.getTime() + PRAZO_POR_NIVEL[nivel] * 86_400_000);
      return [{
        empresaId, origem: 'RISCO', origemId: r.id, origemTexto: `Inventário de riscos · ${r.ghe.nome}`, riscoId: r.id,
        descricao: `Controlar ${r.agente} (${r.fonteGeradora}): ${sug.texto}.`, local: r.ghe.nome, hierarquia: sug.hierarquia,
        prioridade: nivel === 'MODERADO' ? 'MEDIA' : 'ALTA', prazo, nivelAntes: `${grau5(r.severidade)}x${grau5(r.probabilidade)}`,
      }];
    });
    if (novas.length) await this.prisma.acaoCorretiva.createMany({ data: novas });
    return { criadas: novas.length };
  }

  async removerAcao(consultoriaId: string, empresaId: string, id: string) {
    const a = await this.acao(consultoriaId, empresaId, id);
    if (a.evidenciaPath) await guarda.apagar(a.evidenciaPath).catch(() => undefined);
    await this.prisma.acaoCorretiva.delete({ where: { id } });
    return { ok: true };
  }

  async evidencia(consultoriaId: string, empresaId: string, id: string, foto: Foto) {
    if (!foto) throw new BadRequestException('Envie a foto de como ficou.');
    conferirFoto(foto);
    const a = await this.acao(consultoriaId, empresaId, id);
    const caminho = `acoes/${empresaId}/${a.id}.${ext(foto.mimetype)}`;
    if (a.evidenciaPath && a.evidenciaPath !== caminho) await guarda.apagar(a.evidenciaPath).catch(() => undefined);
    await guarda.gravar(caminho, foto.buffer, foto.mimetype);
    await this.prisma.acaoCorretiva.update({ where: { id }, data: { evidenciaPath: caminho } });
    return { ok: true };
  }

  async fotoEvidencia(consultoriaId: string, empresaId: string, id: string) {
    const a = await this.acao(consultoriaId, empresaId, id);
    if (!a.evidenciaPath) throw new NotFoundException('Esta ação não tem foto');
    return { dados: await guarda.ler(a.evidenciaPath), tipo: a.evidenciaPath.endsWith('.png') ? 'image/png' : a.evidenciaPath.endsWith('.webp') ? 'image/webp' : 'image/jpeg' };
  }

  // Cada item "não conforme" de uma inspeção vira uma ação (sem repetir as que já existem).
  async acoesDaInspecao(consultoriaId: string, empresaId: string, inspecaoId: string) {
    await this.empresa(consultoriaId, empresaId);
    const i = await this.prisma.inspecao.findFirst({ where: { id: inspecaoId, empresaId } });
    if (!i) throw new NotFoundException('Inspeção não encontrada');
    const ncs = (i.itens as { texto: string; resposta: string; observacao?: string }[]).filter((x) => x.resposta === 'NC');
    if (!ncs.length) throw new BadRequestException('Esta inspeção não tem itens não conformes.');
    const existentes = new Set((await this.prisma.acaoCorretiva.findMany({ where: { empresaId, origem: 'INSPECAO', origemId: inspecaoId }, select: { descricao: true } })).map((a) => a.descricao));
    const origemTexto = `${i.modelo === 'LIVRE' ? i.titulo : `Inspeção ${i.modelo}`} de ${i.data.toLocaleDateString('pt-BR', { timeZone: 'UTC' })}`;
    const novas = ncs.map((n) => `Corrigir: ${n.texto}${n.observacao ? ` (${n.observacao})` : ''}`).filter((t) => !existentes.has(t));
    await this.prisma.acaoCorretiva.createMany({ data: novas.map((descricao) => ({ empresaId, descricao, local: i.local, origem: 'INSPECAO', origemId: inspecaoId, origemTexto, prioridade: 'ALTA' })) });
    return { criadas: novas.length };
  }

  async pdfPlano(consultoriaId: string, empresaId: string) {
    const acoes = await this.acoes(consultoriaId, empresaId);
    const { empresa, logoEmpresa, consultoria } = await this.contexto.carregar(consultoriaId, empresaId, 'PLANO_ACAO');
    return this.pdf.render(planoAcaoHtml({ titulo: 'Plano de Ação', logoEmpresa, consultoria, infos: [['Empresa', empresa.razaoSocial], ['CNPJ', empresa.cnpj], ['Emitido em', new Date().toLocaleDateString('pt-BR')]] }, acoes));
  }

  // ---------- Investigação de acidente ----------

  async investigacoes(consultoriaId: string, empresaId: string) {
    await this.empresa(consultoriaId, empresaId);
    return this.prisma.investigacao.findMany({ where: { empresaId }, orderBy: { dataOcorrencia: 'desc' } });
  }

  async criarInvestigacao(consultoriaId: string, empresaId: string, d: InvestigacaoDto) {
    await this.empresa(consultoriaId, empresaId);
    if (d.catId && !(await this.prisma.cat.findFirst({ where: { id: d.catId, empresaId }, select: { id: true } }))) throw new BadRequestException('CAT não encontrada');
    if (d.relatoId && !(await this.prisma.relato.findFirst({ where: { id: d.relatoId, empresaId }, select: { id: true } }))) throw new BadRequestException('Relato não encontrado');
    return this.prisma.$transaction(async (tx) => {
      const inv = await tx.investigacao.create({
        data: {
          empresaId, catId: d.catId || null, relatoId: d.relatoId || null, titulo: d.titulo.trim(), dataOcorrencia: new Date(d.dataOcorrencia),
          local: d.local.trim(), descricao: d.descricao.trim(), equipe: d.equipe.trim(),
          porques: d.porques.map((p) => p.trim()).filter(Boolean), causas: d.causas.map((c) => ({ categoria: c.categoria, texto: c.texto.trim() })),
          conclusao: d.conclusao?.trim() || null,
        },
      });
      if (d.medidas.length) {
        await tx.acaoCorretiva.createMany({
          data: d.medidas.map((m) => ({
            empresaId, descricao: m.descricao.trim(), responsavel: m.responsavel?.trim() || null, prazo: m.prazo ? new Date(m.prazo) : null,
            prioridade: m.prioridade ?? 'ALTA', origem: 'INVESTIGACAO', origemId: inv.id, origemTexto: `Investigação: ${inv.titulo}`, local: inv.local,
          })),
        });
      }
      if (d.relatoId) await tx.relato.update({ where: { id: d.relatoId }, data: { status: 'EM_ANALISE' } });
      return inv;
    });
  }

  async removerInvestigacao(consultoriaId: string, empresaId: string, id: string) {
    await this.empresa(consultoriaId, empresaId);
    const inv = await this.prisma.investigacao.findFirst({ where: { id, empresaId } });
    if (!inv) throw new NotFoundException('Investigação não encontrada');
    await this.prisma.investigacao.delete({ where: { id } });
    return { ok: true };
  }

  async pdfInvestigacao(consultoriaId: string, empresaId: string, id: string) {
    await this.empresa(consultoriaId, empresaId);
    const inv = await this.prisma.investigacao.findFirst({ where: { id, empresaId } });
    if (!inv) throw new NotFoundException('Investigação não encontrada');
    const medidas = await this.prisma.acaoCorretiva.findMany({ where: { empresaId, origem: 'INVESTIGACAO', origemId: id }, orderBy: { criadoEm: 'asc' } });
    const cat = inv.catId ? await this.prisma.cat.findFirst({ where: { id: inv.catId }, include: { colaborador: { select: { nome: true } } } }) : null;
    const { empresa, logoEmpresa, consultoria } = await this.contexto.carregar(consultoriaId, empresaId, 'INVESTIGACAO');
    return this.pdf.render(investigacaoHtml(
      { titulo: 'Relatório de Investigação de Acidente', logoEmpresa, consultoria, infos: [['Empresa', empresa.razaoSocial], ['CNPJ', empresa.cnpj]], aviso: 'Esta investigação serve para entender as causas e evitar que aconteça de novo, não para procurar culpados.' },
      { ...inv, causas: inv.causas as { categoria: string; texto: string }[], vitima: cat?.colaborador.nome ?? null },
      medidas,
    ));
  }
}
