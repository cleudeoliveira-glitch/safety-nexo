import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { conferirCat, conferirCipa, conferirEmergencia, conferirFichaEpi, prazoCat } from '../src/documentos/conferencia-outros';

const d = (s: string) => new Date(s);
const catBase = {
  tipoAcidente: 'TIPICO', dataHora: d('2026-12-11T10:00:00Z'), horasTrabalhadas: '03:00', local: 'Produção', parteAtingida: 'Mão direita', agenteCausador: 'Cilindro', naturezaLesao: 'Corte',
  descricao: 'Prendeu a mão no cilindro.', houveObito: false, testemunhas: 'João', atendimentoData: d('2026-12-11T12:00:00Z'), medicoNome: 'Dra. Ana', medicoCrm: '123', cid: 'S61', enviadaEm: null,
};

test('prazo da CAT: acidente na sexta vence na segunda', () => {
  assert.equal(prazoCat(d('2026-12-11T10:00:00Z')).toISOString().slice(0, 10), '2026-12-14');
  assert.equal(prazoCat(d('2026-12-09T10:00:00Z')).toISOString().slice(0, 10), '2026-12-10');
});

test('CAT completa dentro do prazo só lembra a data', () => {
  const r = conferirCat(catBase, { cpf: '12345678909' }, '/x', d('2026-12-14T09:00:00Z'));
  assert.deepEqual(r.map((a) => a.tipo), ['INFO']);
  assert.match(r[0].texto, /14\/12\/2026/);
});

test('CAT atrasada, sem CPF e sem atendimento médico', () => {
  const r = conferirCat({ ...catBase, medicoCrm: null, horasTrabalhadas: null }, { cpf: null }, '/x', d('2026-12-16T09:00:00Z'));
  const textos = r.map((a) => `${a.tipo}:${a.texto}`).join('\n');
  assert.match(textos, /FALTA:.*CPF/);
  assert.match(textos, /ATENCAO:.*atendimento médico/);
  assert.match(textos, /ATENCAO:.*horas trabalhadas/);
  assert.match(textos, /ATENCAO:.*prazo da CAT era 14\/12\/2026/);
});

test('CAT com óbito pede comunicação imediata', () => {
  const r = conferirCat({ ...catBase, houveObito: true }, { cpf: '1' }, '/x');
  assert.ok(r.some((a) => /imediata/.test(a.texto)));
});

test('ficha de EPI: sem CA, CA vencido na entrega e sem treinamento NR-06', () => {
  const r = conferirFichaEpi([
    { epi: 'Luva', ca: '', validadeCa: null, dataEntrega: d('2026-12-01'), devolvidoEm: null },
    { epi: 'Óculos', ca: '12345', validadeCa: d('2026-01-01'), dataEntrega: d('2026-12-01'), devolvidoEm: null },
  ], { cpf: '1', cargo: 'Padeiro', treinadoNr06: false }, '/empresas/e/colaboradores/c');
  const t = r.map((a) => a.tipo);
  assert.deepEqual(t, ['FALTA', 'ATENCAO', 'INFO', 'INFO']);
  assert.ok(r[0].texto.includes('6.4.1'));
  assert.equal(r[3].link, '/empresas/e/treinamentos');
  assert.deepEqual(conferirFichaEpi([], { cpf: '1', cargo: 'x', treinadoNr06: true }, '/x').map((a) => a.tipo), ['FALTA']);
});

test('CIPA: representante sem nome e mandato vencido', () => {
  const base = { grauRisco: 3, numFuncionarios: 12, atendidaSesmt: false, mei: false, cipaRepresentante: null, conclusao: 'REPRESENTANTE' };
  const r = conferirCipa({ ...base, cipaInicioMandato: d('2025-01-10') }, '/empresas/e', d('2026-12-14'));
  assert.ok(r.some((a) => /5\.4\.13/.test(a.texto)));
  assert.ok(r.some((a) => /passou de 1 ano/.test(a.texto)));
  assert.deepEqual(conferirCipa({ ...base, conclusao: 'MEI', cipaInicioMandato: null }, '/e'), []);
  assert.equal(conferirCipa({ ...base, conclusao: 'SEM_GRAU', cipaInicioMandato: null }, '/e')[0].tipo, 'FALTA');
});

test('emergência: sem estado, poucos brigadistas e extintor vencido', () => {
  const r = conferirEmergencia({ config: { pontoEncontro: 'Praça', rotasFuga: 'Saída A', contatos: '193', coordenador: 'Ana' }, necessarios: 4, brigadistasValidos: 2, controlesVencidos: ['Extintor PQS 1'] }, '/x');
  assert.equal(r.length, 3);
  assert.ok(r.some((a) => /estado/.test(a.texto)));
  assert.ok(r.some((a) => /precisa de 4/.test(a.texto)));
  assert.equal(conferirEmergencia({ config: null, necessarios: null, brigadistasValidos: 0, controlesVencidos: [] }, '/x')[0].tipo, 'FALTA');
});
