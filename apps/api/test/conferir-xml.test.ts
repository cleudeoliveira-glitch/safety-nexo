import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { conferirXml, lerXml } from '../src/esocial/conferir-xml';
import { montarS2220, montarS2221, montarS3000 } from '../src/esocial/eventos';
import { gerarIdEvento } from '../src/esocial/configuracao';

/* eslint-disable @typescript-eslint/no-explicit-any */
const id = { idEvento: gerarIdEvento(1, '12345678', new Date('2026-12-10T12:00:00Z'), 1), tpAmb: 2 as const };
const empresa: any = { cnpj: '12.345.678/0001-90', medicoPcmsoNome: 'Dra. Ana', medicoPcmsoCrm: '12345/SP', medicoPcmsoUf: 'SP', medicoPcmsoCpf: null };
const col: any = { nome: 'João', cpf: '529.982.247-25', matricula: '001', codCateg: null };
const aso: any = { tipo: 'PERIODICO', dataExame: new Date('2026-12-01T00:00:00Z'), resultado: 'APTO', exames: ['Audiometria'], medicoExaminadorNome: 'Dr. Bruno', medicoExaminadorCrm: 'CRM 54321/SP', medicoExaminadorUf: null };
const exames: any = [{ nome: 'Audiometria', codigoEsocial: '0281' }];

test('S-2220 montado pelo sistema passa na conferência, também assinado', () => {
  const { xml } = montarS2220(id, empresa, col, aso, exames);
  assert.deepEqual(conferirXml('S-2220', xml, new Date('2026-12-14T12:00:00Z')), []);
  const assinado = xml.replace('</eSocial>', '<Signature xmlns="http://www.w3.org/2000/09/xmldsig#"><SignedInfo><SignatureMethod Algorithm="x"/></SignedInfo></Signature></eSocial>');
  assert.deepEqual(conferirXml('S-2220', assinado, new Date('2026-12-14T12:00:00Z')), []);
});

test('S-2221 e S-3000 montados passam', () => {
  const t = montarS2221(id, empresa, col, { dataExame: new Date('2026-12-01T00:00:00Z'), cnpjLaboratorio: '11.222.333/0001-81', codigoExame: 'AB123456789', medicoNome: 'Dr. C', medicoCrm: '1234/GO', medicoUf: null });
  assert.deepEqual(conferirXml('S-2221', t.xml, new Date('2026-12-14T12:00:00Z')), []);
  const ex = montarS3000(id, empresa, 'S-2220', '1.2.0000000000000000001', col.cpf);
  assert.deepEqual(conferirXml('S-3000', ex.xml), []);
});

test('Acusa data inválida, futura, UF errada, campo vazio e tipo trocado', () => {
  const { xml } = montarS2220(id, empresa, col, aso, exames);
  const hoje = new Date('2026-12-14T12:00:00Z');
  assert.match(conferirXml('S-2220', xml.replace(/<dtAso>[^<]*/, '<dtAso>2026-02-30'), hoje).join(), /dtAso.*não é válida/);
  assert.match(conferirXml('S-2220', xml.replace(/<dtAso>[^<]*/, '<dtAso>2027-01-10'), hoje).join(), /no futuro/);
  assert.match(conferirXml('S-2220', xml.replace(/<ufCRM>SP/, '<ufCRM>XX'), hoje).join(), /ufCRM.*UF/);
  assert.match(conferirXml('S-2220', xml.replace(/<nmMed>[^<]*/, '<nmMed>'), hoje).join(), /nmMed está vazio/);
  assert.deepEqual(conferirXml('S-2240', xml, hoje), ['o XML não é de um S-2240']);
  assert.deepEqual(conferirXml('S-2220', xml.replace('</exMedOcup>', ''), hoje), ['o XML está mal formado (alguma marca não fecha)']);
});

test('Leitor entende atributos, texto com entidade e marca que se fecha sozinha', () => {
  const r = lerXml('<?xml version="1.0"?><a x="1"><b>P&amp;D</b><c/></a>');
  assert.equal(r?.attrs.x, '1');
  assert.equal(r?.filhos[0].texto, 'P&amp;D');
  assert.equal(r?.filhos.length, 2);
});

test('S-2240, S-2230 e S-2210 montados pelo sistema passam (sem falso erro)', async () => {
  const { montarS2240, montarS2230, montarS2210 } = await import('../src/esocial/eventos');
  const hoje = new Date('2026-12-14T12:00:00Z');
  const emp: any = { ...empresa, responsavelTecnicoCpf: '529.982.247-25', responsavelTecnicoConselho: 'CREA', responsavelTecnicoRegistro: '123456', responsavelTecnicoUf: 'SP' };
  const semAgente: any = { ...col, cargo: 'Auxiliar', ghe: { nome: 'Administrativo', descricao: 'Escritório', riscos: [] } };
  const s2240 = montarS2240(id, emp, semAgente, new Date('2026-12-01T12:00:00Z'));
  assert.deepEqual(conferirXml('S-2240', s2240.xml, hoje), []);
  const af: any = { id: 'a1', motivo: '01', inicio: new Date('2026-12-01T00:00:00Z'), fim: new Date('2026-12-05T00:00:00Z'), mesmoMotivo: null, acidenteTransito: null, observacao: null };
  assert.deepEqual(conferirXml('S-2230', montarS2230(id, emp, col, af, 'inicio', []).xml, hoje), []);
  const cat: any = {
    tipoAcidente: 'TIPICO', tipoCat: 'INICIAL', dataHora: new Date('2026-12-02T13:30:00Z'), atendimentoData: new Date('2026-12-02T15:00:00Z'),
    horasTrabalhadas: '0300', registroPolicial: false, houveObito: false, houveAfastamento: true, descricao: 'Corte na mão', local: 'Produção',
    medicoNome: 'Dr. D', medicoCrm: '9876/SP', cid: 'S61.0', diasTratamento: 5, naturezaLesao: 'Corte',
    esocial: { codSitGeradora: '200004300', codParteAting: '753030000', codAgntCausador: '302010300', codLesao: '702000000', logradouro: 'Rua A', numero: '10', cep: '01001000', codMunic: '3550308', uf: 'SP', ultDiaTrab: '2026-12-02' },
  };
  const s2210 = montarS2210(id, emp, col, cat);
  assert.deepEqual(conferirXml('S-2210', s2210.xml, hoje), []);
});
