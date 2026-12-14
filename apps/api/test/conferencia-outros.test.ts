// Conferência antes de gerar ASO, OS, APR, PT e certificado: aponta o que a norma pede e falta.
import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { conferirApr, conferirAso, conferirOs, conferirPt, conferirTurma } from '../src/documentos/conferencia-outros';

const tipos = (l: { tipo: string }[]) => l.map((a) => a.tipo);

test('ASO completo não tem aviso; sem CPF, exames e riscos acusa (NR-07 7.5.19.1)', () => {
  const ok = conferirAso({ riscos: ['Ruído'], exames: ['Audiometria'], medicoExaminadorNome: 'Dra. Ana', medicoExaminadorCrm: '123' }, { cpf: '123', cargo: 'Soldador' }, { medicoPcmsoNome: 'Dr. B' }, '/x');
  assert.equal(ok.length, 0);
  const ruim = conferirAso({ riscos: [], exames: [], medicoExaminadorNome: 'Dra. Ana', medicoExaminadorCrm: '' }, { cpf: null, cargo: 'Soldador' }, { medicoPcmsoNome: null }, '/empresas/e/colaboradores/c');
  assert.deepEqual(tipos(ruim).sort(), ['ATENCAO', 'FALTA', 'FALTA', 'FALTA', 'INFO']);
  assert.equal(ruim.find((a) => a.tipo === 'INFO')?.link, '/empresas/e#medico');
});

test('OS: sem GHE é falta; risco sem medida é atenção', () => {
  assert.equal(conferirOs({ ghe: null }, '/e', '/e/c')[0].tipo, 'FALTA');
  const l = conferirOs({ ghe: { nome: 'Solda', riscos: [{ agente: 'Fumos', medidasControle: null, medidasEpc: ' ', medidasEpi: null }] } }, '/e', '/e/c');
  assert.deepEqual(tipos(l), ['ATENCAO']);
});

test('APR: etapa sem risco ou sem medida é falta', () => {
  const l = conferirApr({ etapas: [{ etapa: 'Subir', riscos: 'Queda', medidas: '' }], equipe: ['a'], gheId: 'g', responsavel: 'Ana' }, '/o');
  assert.deepEqual(tipos(l), ['FALTA']);
});

test('PT de espaço confinado sem vigia e sem supervisor', () => {
  const l = conferirPt({ tipo: 'ESPACO_CONFINADO', executantes: ['a'], checklist: [{ item: 'Ventilação', ok: true }], supervisorEntrada: null, vigia: '', aprId: 'x', emitente: 'Ana' }, '/o');
  assert.deepEqual(tipos(l), ['FALTA', 'FALTA']);
});

test('Certificado sem instrutor qualificado e sem conteúdo (NR-01 1.7.1.1)', () => {
  const l = conferirTurma({ conteudo: [''], cargaHoraria: 8, local: 'Sala', instrutor: 'João', qualificacao: '', responsavelTecnico: 'Ana', participantes: 3 }, '/t');
  assert.equal(l.length, 2);
  assert.ok(l.every((a) => a.tipo === 'FALTA' && a.link === '/t'));
});

test('Turma de NR-35 lembra do presencial; NR-38 sem prática no conteúdo avisa', () => {
  const base = { cargaHoraria: 8, local: 'Sala', instrutor: 'João', qualificacao: 'Téc. Segurança', responsavelTecnico: 'Ana', participantes: 3 };
  const altura = conferirTurma({ ...base, norma: 'NR 35', conteudo: ['Análise de risco'] }, '/t');
  assert.deepEqual(tipos(altura), ['ATENCAO']);
  assert.match(altura[0].texto, /35\.4\.5/);
  assert.equal(conferirTurma({ ...base, norma: 'NR-38', conteudo: ['Teoria'] }, '/t').length, 1);
  assert.equal(conferirTurma({ ...base, norma: 'NR-38', conteudo: ['Teoria', 'Parte prática: 4 h'] }, '/t').length, 0);
  assert.equal(conferirTurma({ ...base, norma: 'NR-06', conteudo: ['Uso do EPI'] }, '/t').length, 0);
});
