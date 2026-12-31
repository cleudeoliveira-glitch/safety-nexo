// Carteirinha digital: situação de cada capacitação (verde, amarelo, vermelho, cinza) a partir das turmas.
import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { situacaoCapacitacoes } from '../src/colaboradores/carteirinha';

const hoje = new Date('2026-12-31T12:00:00Z');
const d = (s: string) => new Date(`${s}T00:00:00Z`);

test('vigente, vencendo, vencido e sem validade', () => {
  const r = situacaoCapacitacoes([
    { nome: 'NR-35 Trabalho em altura', norma: 'NR-35', fim: d('2025-06-01'), validadeMeses: 24 }, // vence 2027-06
    { nome: 'NR-10 Básico', norma: 'NR-10', fim: d('2025-01-15'), validadeMeses: 24 }, // vence 2027-01-15 (15 dias)
    { nome: 'NR-06 EPI', norma: 'NR-06', fim: d('2024-01-10'), validadeMeses: 12 }, // vencido
    { nome: 'Integração', norma: null, fim: d('2026-03-01'), validadeMeses: null },
  ], hoje);
  const por = Object.fromEntries(r.map((x) => [x.norma ?? x.nome, x.situacao]));
  assert.equal(por['NR-35'], 'VIGENTE');
  assert.equal(por['NR-10'], 'VENCENDO');
  assert.equal(por['NR-06'], 'VENCIDO');
  assert.equal(por['Integração'], 'SEM_VALIDADE');
  assert.equal(r[0].situacao, 'VENCIDO'); // o que pede atenção vem primeiro
});

test('fica só a turma mais recente da mesma norma e ignora turma que ainda não terminou', () => {
  const r = situacaoCapacitacoes([
    { nome: 'NR-35 inicial', norma: 'NR-35', fim: d('2022-01-01'), validadeMeses: 24 },
    { nome: 'NR-35 reciclagem', norma: 'NR-35', fim: d('2026-02-01'), validadeMeses: 24 },
    { nome: 'NR-33', norma: 'NR-33', fim: d('2027-02-01'), validadeMeses: 12 },
  ], hoje);
  assert.equal(r.length, 1);
  assert.equal(r[0].nome, 'NR-35 reciclagem');
  assert.equal(r[0].situacao, 'VIGENTE');
});
