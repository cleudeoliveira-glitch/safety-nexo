import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { DadosImplantacao, passosImplantacao, passosResolvidos } from '../src/empresas/implantacao';

const vazio = (): DadosImplantacao => ({
  empresa: { cnae: null, grauRisco: null, numFuncionarios: 0, endereco: null, responsavelTecnicoNome: null, responsavelTecnicoRegistro: null, medicoPcmsoNome: null, medicoPcmsoCrm: null },
  ghes: [], colaboradoresAtivos: 0, colaboradoresSemGhe: 0, acoes: 0, pgrEmitido: false, naoSeAplica: [],
});
const situacao = (d: DadosImplantacao) => Object.fromEntries(passosImplantacao(d).map((p) => [p.id, p.situacao]));

test('empresa recém-criada: 10 passos, todos pendentes, nenhum resolvido', () => {
  const p = passosImplantacao(vazio());
  assert.equal(p.length, 10);
  assert.deepEqual(p.map((x) => x.numero), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.ok(p.every((x) => x.situacao === 'PENDENTE'));
  assert.equal(passosResolvidos(p), 0);
  assert.ok(p.every((x) => x.norma.startsWith('NR-')));
});

test('dados pela metade ficam em andamento e dizem o que falta', () => {
  const d = vazio();
  d.empresa.cnae = '10.91-1-01'; d.empresa.grauRisco = 3;
  const dados = passosImplantacao(d)[0];
  assert.equal(dados.situacao, 'ANDAMENTO');
  assert.match(dados.falta ?? '', /número de funcionários, endereço/);
});

test('quantidade digitada por função dispensa o cadastro de colaboradores', () => {
  const d = vazio();
  d.ghes = [{ setor: 'Produção', funcoes: [{ nome: 'Padeiro', quantidade: 4 }], riscos: [{ medidasControle: null, medidasEpc: null, medidasEpi: 'Luva' }], exames: 2 }];
  const s = situacao(d);
  assert.equal(s.colaboradores, 'NAO_SE_APLICA');
  assert.equal(s['setores-funcoes'], 'CONCLUIDO');
  assert.equal(s.riscos, 'CONCLUIDO');
  assert.equal(s.medidas, 'CONCLUIDO');
  assert.equal(s.exames, 'CONCLUIDO');
});

test('GHE parcial: um com risco e outro sem fica em andamento', () => {
  const d = vazio();
  d.ghes = [
    { setor: 'ADM', funcoes: [{ nome: 'Auxiliar' }], riscos: [{ medidasControle: null, medidasEpc: null, medidasEpi: null }], exames: 0 },
    { setor: null, funcoes: [], riscos: [], exames: 0 },
  ];
  const s = situacao(d);
  assert.equal(s.ghe, 'CONCLUIDO');
  assert.equal(s.riscos, 'ANDAMENTO');
  assert.equal(s['setores-funcoes'], 'ANDAMENTO');
  assert.equal(s.medidas, 'PENDENTE');
});

test('"Não se aplica" só vale onde é permitido e nunca esconde passo concluído', () => {
  const d = vazio();
  d.acoes = 3;
  d.naoSeAplica = ['responsaveis', 'ghe', 'plano-acao'];
  const s = situacao(d);
  assert.equal(s.responsaveis, 'NAO_SE_APLICA');
  assert.equal(s.ghe, 'PENDENTE'); // GHE não pode ser dispensado
  assert.equal(s['plano-acao'], 'CONCLUIDO');
  assert.equal(passosResolvidos(passosImplantacao(d)), 2);
});

test('colaborador sem GHE deixa o passo em andamento', () => {
  const d = vazio();
  d.colaboradoresAtivos = 5; d.colaboradoresSemGhe = 2;
  const c = passosImplantacao(d)[2];
  assert.equal(c.situacao, 'ANDAMENTO');
  assert.equal(c.falta, '2 sem GHE.');
});
