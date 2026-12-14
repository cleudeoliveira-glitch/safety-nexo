import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ConectoresService } from '../conectores/conectores.service';
import { PrismaService } from '../prisma/prisma.service';
import { gerarChave, LIMITE_CHAVES, linhasDoJson, prefixoVisivel, resumoChave } from './chave';

@Injectable()
export class ApiAbertaService {
  constructor(private readonly prisma: PrismaService, private readonly conectores: ConectoresService) {}

  // ---------- Chaves (tela da consultoria) ----------

  listarChaves(consultoriaId: string) {
    return this.prisma.chaveApi.findMany({ where: { consultoriaId }, orderBy: { createdAt: 'desc' }, select: { id: true, nome: true, prefixo: true, ultimoUso: true, createdAt: true } });
  }

  async criarChave(consultoriaId: string, nome: string) {
    if (await this.prisma.chaveApi.count({ where: { consultoriaId } }) >= LIMITE_CHAVES) {
      throw new BadRequestException(`Cada conta pode ter até ${LIMITE_CHAVES} chaves. Exclua uma que não usa mais.`);
    }
    const chave = gerarChave();
    const criada = await this.prisma.chaveApi.create({ data: { consultoriaId, nome: nome.trim(), prefixo: prefixoVisivel(chave), hash: resumoChave(chave) }, select: { id: true, nome: true, prefixo: true, createdAt: true } });
    // A chave inteira só sai aqui, uma vez.
    return { ...criada, chave };
  }

  async excluirChave(consultoriaId: string, id: string) {
    const r = await this.prisma.chaveApi.deleteMany({ where: { id, consultoriaId } });
    if (!r.count) throw new NotFoundException('Chave não encontrada.');
    return { ok: true };
  }

  // ---------- API aberta ----------

  empresas(consultoriaId: string) {
    return this.prisma.empresa.findMany({ where: { consultoriaId, exemplo: false }, orderBy: { razaoSocial: 'asc' }, select: { id: true, razaoSocial: true, cnpj: true } });
  }

  private async empresa(consultoriaId: string, empresaId: string) {
    const e = await this.prisma.empresa.findFirst({ where: { id: empresaId, consultoriaId }, select: { id: true, exemplo: true } });
    if (!e) throw new NotFoundException('Empresa não encontrada nesta conta.');
    if (e.exemplo) throw new ForbiddenException('A empresa de exemplo não recebe dados pela API.');
    return e;
  }

  async colaboradores(consultoriaId: string, empresaId: string, incluirDesligados: boolean) {
    await this.empresa(consultoriaId, empresaId);
    const lista = await this.prisma.colaborador.findMany({
      where: { empresaId, ...(incluirDesligados ? {} : { dataDesligamento: null }) }, orderBy: { nome: 'asc' },
      select: { id: true, nome: true, cpf: true, cargo: true, cbo: true, matricula: true, dataAdmissao: true, dataDesligamento: true, ghe: { select: { nome: true } } },
    });
    return lista.map(({ ghe, ...c }) => ({ ...c, ghe: ghe?.nome ?? null }));
  }

  // Recebe a lista da folha. Com simular=true só mostra o que aconteceria, sem gravar nada.
  async receberColaboradores(consultoriaId: string, empresaId: string, corpo: unknown, simular: boolean) {
    await this.empresa(consultoriaId, empresaId);
    let entrada;
    try { entrada = linhasDoJson((corpo as { colaboradores?: unknown } | null)?.colaboradores); }
    catch (e) { throw new BadRequestException((e as Error).message); }
    const linhas = await this.conectores.planejarLinhas(empresaId, entrada);
    const detalhe = linhas.map(({ dados: _d, colaboradorId: _c, ...l }) => l);
    if (simular) {
      return { simulacao: true, novos: linhas.filter((l) => l.acao === 'novo').length, atualizar: linhas.filter((l) => l.acao === 'atualizar').length, erros: linhas.filter((l) => l.acao === 'erro').length, linhas: detalhe };
    }
    const r = await this.conectores.gravarLinhas(empresaId, linhas);
    return { simulacao: false, ...r, linhas: detalhe };
  }

  // Último ASO de cada colaborador ativo: só o que o RH precisa (tipo, data, apto/inapto, próximo exame).
  async asos(consultoriaId: string, empresaId: string) {
    await this.empresa(consultoriaId, empresaId);
    const lista = await this.prisma.colaborador.findMany({
      where: { empresaId, dataDesligamento: null }, orderBy: { nome: 'asc' },
      select: { id: true, nome: true, cpf: true, matricula: true, asos: { orderBy: { dataExame: 'desc' }, take: 1, select: { tipo: true, dataExame: true, resultado: true, proximoExame: true } } },
    });
    const hoje = Date.now();
    return lista.map(({ asos, ...c }) => {
      const a = asos[0];
      const situacao = !a ? 'sem ASO' : a.proximoExame && a.proximoExame.getTime() < hoje ? 'vencido' : 'em dia';
      return { colaboradorId: c.id, nome: c.nome, cpf: c.cpf, matricula: c.matricula, ultimoAso: a ?? null, situacao };
    });
  }
}
