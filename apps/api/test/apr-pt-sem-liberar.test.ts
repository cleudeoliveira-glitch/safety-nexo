// A APR e a PT não podem dizer sozinhas que a atividade é segura ou está liberada:
// a liberação é de quem assina, depois de conferir no local (NR-01, 1.4.1; NR-33; NR-35).
import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { aprHtml, permissaoHtml } from '../src/operacao/templates';

const m = { titulo: 'Teste', logoEmpresa: null, consultoria: { nome: 'Consultoria Teste', logo: null }, infos: [], aviso: '' } as never;

test('APR não conclui sozinha que a atividade é segura', () => {
  const html = aprHtml(m, { atividade: 'Troca de telha', local: 'Galpão', data: new Date(), responsavel: 'Fulano', etapas: [] }, []);
  assert.doesNotMatch(html, /pode\s+ser feita com segurança/);
  assert.match(html, /não libera o serviço sozinha/);
});

test('PT com tudo marcado não se declara liberada sem assinatura', () => {
  const pt = { tipo: 'ALTURA', tipoNome: 'Trabalho em altura', norma: 'NR-35', atividade: 'Troca de telha', local: 'Galpão', inicio: new Date(), fim: new Date(), emitente: 'Fulano', aprNumero: null, encerradaEm: null };
  const html = permissaoHtml(m, pt, [{ item: 'Cinto inspecionado', ok: true }], []);
  assert.doesNotMatch(html, /O serviço está liberado/);
  assert.match(html, /só fica liberado com a assinatura do emitente/);
});
