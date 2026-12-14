// Fluxo completo por segmento, sem banco e sem transmitir nada: empresa → GHE e riscos → trabalhadores →
// CIPA → exames do PCMSO → eventos do eSocial conferidos. Usa as mesmas funções das telas e dos documentos.
import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { conclusaoCipa, dimensionarCipa } from '../src/cipa/dimensionamento';
import { aplicarTrabalhadoresDigitados, contarTrabalhadores } from '../src/documentos/trabalhadores';
import { avisoDivergencia } from '../src/documentos/antes-de-gerar';
import { examesPelosRiscos } from '../src/empresas/exames-por-risco';
import { montarS2220, montarS2240 } from '../src/esocial/eventos';
import { conferirXml } from '../src/esocial/conferir-xml';
import { gerarIdEvento } from '../src/esocial/configuracao';

/* eslint-disable @typescript-eslint/no-explicit-any */
const hoje = new Date('2026-12-14T12:00:00Z');
const id = { idEvento: gerarIdEvento(1, '12345678', new Date('2026-12-10T12:00:00Z'), 1), tpAmb: 2 as const };
const nomes = (riscos: { tipo: string; agente: string }[]) => examesPelosRiscos(riscos).map((e) => e.nome);
const base = { cnpj: '12.345.678/0001-90', medicoPcmsoNome: 'Dra. Ana', medicoPcmsoCrm: '12345/SP', medicoPcmsoUf: 'SP', medicoPcmsoCpf: null,
  responsavelTecnicoCpf: '529.982.247-25', responsavelTecnicoConselho: 'CREA', responsavelTecnicoRegistro: '123456', responsavelTecnicoUf: 'SP' };
const col = { nome: 'Maria', cpf: '529.982.247-25', matricula: '001', codCateg: null, cargo: 'Auxiliar' };

test('Escritório pequeno (grau 1, 12 pessoas digitadas no GHE, sem cadastro)', () => {
  const empresa = { numFuncionarios: 12, ghes: [{ funcoes: [{ nome: 'Assistente administrativo', quantidade: 10 }, { nome: 'Recepcionista', quantidade: 2 }], _count: { colaboradores: 0 } }] };
  aplicarTrabalhadoresDigitados(empresa);
  const c = contarTrabalhadores(empresa, []);
  assert.equal(c.total, 12);
  assert.equal(c.origem, 'DIGITADO');
  assert.equal(avisoDivergencia(c), null);
  assert.equal(conclusaoCipa(dimensionarCipa(1, 12), 12, { atendidaSesmt: false, mei: false }), 'REPRESENTANTE');
  assert.ok(!nomes([{ tipo: 'ERGONOMICO', agente: 'Postura sentada' }]).includes('Audiometria tonal'));
  const s2240 = montarS2240(id, base as any, { ...col, ghe: { nome: 'Administrativo', descricao: 'Escritório', riscos: [] } } as any, new Date('2026-12-01T12:00:00Z'));
  assert.deepEqual(s2240.pendencias, []);
  assert.deepEqual(conferirXml('S-2240', s2240.xml, hoje), []);
});

test('Padaria (grau 3, 60 cadastrados): CIPA 2+1, audiometria pelo ruído, S-2220 conferido', () => {
  const empresa = { numFuncionarios: 60, ghes: [{ funcoes: [{ nome: 'Padeiro' }], _count: { colaboradores: 60 } }] };
  aplicarTrabalhadoresDigitados(empresa);
  const ativos = Array.from({ length: 60 }, () => ({ gheId: 'g1' }));
  const c = contarTrabalhadores(empresa, ativos);
  assert.equal(c.origem, 'CADASTRO');
  assert.equal(c.total, 60);
  assert.deepEqual(dimensionarCipa(3, c.declarados), { situacao: 'CIPA', efetivos: 2, suplentes: 1 });
  assert.ok(nomes([{ tipo: 'FISICO', agente: 'Ruído contínuo da masseira' }]).includes('Audiometria tonal'));
  const aso: any = { tipo: 'PERIODICO', dataExame: new Date('2026-12-01T00:00:00Z'), resultado: 'APTO', exames: ['Audiometria tonal'], medicoExaminadorNome: 'Dr. Bruno', medicoExaminadorCrm: 'CRM 54321/SP', medicoExaminadorUf: null };
  const s2220 = montarS2220(id, base as any, col as any, aso, [{ nome: 'Audiometria tonal', codigoEsocial: '0281' }] as any);
  assert.deepEqual(conferirXml('S-2220', s2220.xml, hoje), []);
});

test('Obra (grau 4, cadastro + digitado e declarado diferente): aviso de divergência e exames de poeira mineral', () => {
  const empresa = { numFuncionarios: 100, ghes: [
    { funcoes: [{ nome: 'Pedreiro' }], _count: { colaboradores: 80 } },
    { funcoes: [{ nome: 'Servente (terceirizado)', quantidade: 40 }], _count: { colaboradores: 0 } },
  ] };
  aplicarTrabalhadoresDigitados(empresa);
  const c = contarTrabalhadores(empresa, Array.from({ length: 80 }, () => ({ gheId: 'g1' })));
  assert.equal(c.origem, 'MISTO');
  assert.equal(c.total, 120);
  assert.ok(c.divergente);
  assert.ok(avisoDivergencia(c));
  // CIPA segue o número declarado da empresa (NR-05), não a soma dos documentos.
  assert.equal(dimensionarCipa(4, c.declarados).situacao, 'CIPA');
  assert.ok(nomes([{ tipo: 'QUIMICO', agente: 'Poeira de sílica no corte de bloco' }]).includes('Espirometria'));
});
