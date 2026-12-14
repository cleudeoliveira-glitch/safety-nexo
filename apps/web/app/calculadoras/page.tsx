'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { buscarEmpresa } from '@/lib/api';
import { lerFoco } from '@/lib/empresaFoco';
import { Icone, NomeIcone } from '@/components/Icone';
import { Campo, CardNumero, Selecao } from '@/components/ui';
import { dimensionarCipa } from '@/lib/calculos/cipa';
import { dimensionarBrigada, TABELA_A1, CARGA_HORARIA } from '@/lib/calculos/brigada';
import { dimensionarSesmt } from '@/lib/calculos/sesmt';
import { avaliarCalor, QUADRO2 } from '@/lib/calculos/calor';
import { ListaCalculosSalvos, ProvedorCalculos, SalvarCalculo } from '@/components/CalculosSalvos';

// Calculadoras de SST: tudo é feito no próprio aparelho, então funciona até sem internet depois de aberto uma vez.
type Calc = 'cipa' | 'sesmt' | 'brigada' | 'ruido' | 'calor' | 'taxas';
const CALCS: { id: Calc; nome: string; norma: string; icone: NomeIcone }[] = [
  { id: 'cipa', nome: 'CIPA', norma: 'NR-05', icone: 'votar' },
  { id: 'sesmt', nome: 'SESMT', norma: 'NR-04', icone: 'pessoas' },
  { id: 'brigada', nome: 'Brigada de incêndio', norma: 'IT-17', icone: 'fogo' },
  { id: 'ruido', nome: 'Dose de ruído', norma: 'NR-15 e NHO-01', icone: 'sinal' },
  { id: 'calor', nome: 'Calor (IBUTG)', norma: 'NR-15 e NHO-06', icone: 'alerta' },
  { id: 'taxas', nome: 'Taxas de acidente', norma: 'NBR 14280', icone: 'grafico' },
];

const num = (v: string) => { const n = Number(v.replace(',', '.')); return Number.isFinite(n) ? n : NaN; };
const fmt = (n: number, casas = 2) => n.toLocaleString('pt-BR', { maximumFractionDigits: casas, minimumFractionDigits: 0 });

// Dados da empresa em foco que já servem de ponto de partida para as contas.
type Base = { nome: string; grau: string | null; empregados: number | null };

export default function Calculadoras() {
  const [aba, setAba] = useState<Calc>('cipa');
  const [base, setBase] = useState<Base | null>(null);
  useEffect(() => {
    const id = lerFoco();
    if (!id) return;
    buscarEmpresa(id).then((e) => setBase({ nome: e.razaoSocial, grau: e.grauRisco ? String(e.grauRisco) : null, empregados: e.numFuncionarios || null })).catch(() => setBase(null));
  }, []);
  const atual = CALCS.find((c) => c.id === aba)!;
  return (
    <ProvedorCalculos>
    <main className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6">
      <div>
        <Link href="/" className="inline-flex min-h-[44px] items-center text-sm font-semibold text-primary">← Voltar</Link>
        <h1 className="mt-2 text-2xl font-semibold text-primary">Calculadoras de SST</h1>
        <p className="text-sm text-text/60">Contas rápidas do dia a dia. Funcionam no celular e, depois de abrir uma vez, até sem internet. O resultado pode ser salvo na empresa, com a memória de cálculo em PDF.</p>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6" role="tablist">
        {CALCS.map((c) => (
          <button key={c.id} role="tab" aria-selected={aba === c.id} onClick={() => setAba(c.id)}
            className={`flex flex-col items-start gap-2 rounded-2xl p-4 text-left shadow-sm transition ${aba === c.id ? 'bg-primary text-white' : 'border border-border bg-white hover:border-primary/40'}`}>
            <Icone nome={c.icone} className="h-6 w-6" />
            <span className="font-semibold leading-tight">{c.nome}</span>
            <span className={`text-xs ${aba === c.id ? 'text-white/70' : 'text-text/50'}`}>{c.norma}</span>
          </button>
        ))}
      </div>
      <section className="rounded-card border border-border bg-white p-5 shadow-sm sm:p-6">
        <h2 className="mb-4 text-lg font-semibold text-primary">{atual.nome} <span className="text-sm font-normal text-text/50">· {atual.norma}</span></h2>
        {base && ['cipa', 'sesmt', 'taxas'].includes(aba) && (
          <p className="mb-4 rounded-card bg-background px-3 py-2 text-xs text-text/70">Já preenchido com os dados de <strong>{base.nome}</strong>. Pode mudar à vontade para simular outra situação.</p>
        )}
        {aba === 'cipa' && <CalcCipa key={`c${base?.nome}`} base={base} />}
        {aba === 'sesmt' && <CalcSesmt key={`s${base?.nome}`} base={base} />}
        {aba === 'brigada' && <CalcBrigada />}
        {aba === 'ruido' && <CalcRuido />}
        {aba === 'calor' && <CalcCalor />}
        {aba === 'taxas' && <CalcTaxas key={`t${base?.nome}`} base={base} />}
      </section>
      <p className="text-xs text-text/50">As contas seguem as normas citadas em cada calculadora. Confira sempre com o texto da norma em vigor antes de usar num documento.</p>
      <ListaCalculosSalvos />
    </main>
    </ProvedorCalculos>
  );
}

function Grau({ valor, mudar, id }: { valor: string; mudar: (v: string) => void; id: string }) {
  return (
    <Selecao id={id} rotulo="Grau de risco (NR-04, pelo CNAE)" value={valor} onChange={(e) => mudar(e.target.value)}>
      {[1, 2, 3, 4].map((g) => <option key={g} value={g}>Grau {g}</option>)}
    </Selecao>
  );
}

function Resultado({ children }: { children: React.ReactNode }) {
  return <div className="mt-5 space-y-3">{children}</div>;
}

function CalcCipa({ base }: { base: Base | null }) {
  const [grau, setGrau] = useState(base?.grau ?? '3');
  const [n, setN] = useState(base?.empregados ? String(base.empregados) : '');
  const empregados = Math.floor(num(n));
  const r = n && empregados >= 0 ? dimensionarCipa(Number(grau), empregados) : null;
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <Grau id="cipa-grau" valor={grau} mudar={setGrau} />
        <Campo id="cipa-n" rotulo="Número de empregados no estabelecimento" type="number" inputMode="numeric" min={0} value={n} onChange={(e) => setN(e.target.value)} placeholder="Ex.: 85" />
      </div>
      {r && (
        <Resultado>
          {r.situacao === 'CIPA' && (
            <div className="grid grid-cols-2 gap-3">
              <CardNumero tom="ok" rotulo="Efetivos" valor={r.efetivos} detalhe="eleitos pelos empregados" icone="pessoas" />
              <CardNumero tom="total" rotulo="Suplentes" valor={r.suplentes} detalhe="eleitos pelos empregados" icone="pessoas" />
            </div>
          )}
          {r.situacao === 'CIPA' && <p className="text-sm">A empresa indica o mesmo número de efetivos e suplentes (paridade). Total da CIPA: <strong>{(r.efetivos + r.suplentes) * 2} pessoas</strong>.</p>}
          {r.situacao === 'REPRESENTANTE' && <div className="card-pendente rounded-card p-4 text-sm">Não precisa montar CIPA. A empresa nomeia <strong>1 representante da NR-05</strong> (item 5.4.13). Não precisa do representante se for atendida por SESMT (item 5.4.13.1) ou se for MEI (item 5.4.13.2). A CIPA passa a ser obrigatória a partir de {r.minimoParaCipa} empregados neste grau.</div>}
          <SalvarCalculo tipo="CIPA" tituloSugerido="Dimensionamento da CIPA"
            entradas={[{ rotulo: 'Grau de risco', valor: `Grau ${grau}` }, { rotulo: 'Empregados no estabelecimento', valor: String(empregados) }]}
            resultado={r.situacao === 'CIPA'
              ? [{ rotulo: 'Efetivos (empregados)', valor: String(r.efetivos) }, { rotulo: 'Suplentes (empregados)', valor: String(r.suplentes) }, { rotulo: 'Indicados pela empresa', valor: `${r.efetivos} efetivos e ${r.suplentes} suplentes` }, { rotulo: 'Total da CIPA', valor: `${(r.efetivos + r.suplentes) * 2} pessoas` }]
              : [{ rotulo: 'Situação', valor: r.situacao === 'REPRESENTANTE' ? 'Não precisa de CIPA: 1 representante da NR-05' : 'Sem dimensionamento para este grau' }]}
            conclusao={r.situacao === 'REPRESENTANTE' ? `A CIPA passa a ser obrigatória a partir de ${r.minimoParaCipa} empregados neste grau de risco (NR-05, item 5.4.13).` : undefined} />
        </Resultado>
      )}
    </>
  );
}

function CalcSesmt({ base }: { base: Base | null }) {
  const [grau, setGrau] = useState(base?.grau ?? '3');
  const [n, setN] = useState(base?.empregados ? String(base.empregados) : '');
  const empregados = Math.floor(num(n));
  const r = n && empregados >= 0 ? dimensionarSesmt(Number(grau), empregados) : null;
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <Grau id="sesmt-grau" valor={grau} mudar={setGrau} />
        <Campo id="sesmt-n" rotulo="Número de empregados" type="number" inputMode="numeric" min={0} value={n} onChange={(e) => setN(e.target.value)} placeholder="Ex.: 600" />
      </div>
      {r && (
        <Resultado>
          {r.situacao === 'SEM_SESMT' ? (
            <div className="card-ok rounded-card p-4 text-sm">Nesta faixa ({r.faixa} empregados) o SESMT próprio não é obrigatório. A empresa pode usar SESMT compartilhado ou contratar a consultoria.</div>
          ) : (
            <>
              <p className="text-sm text-text/60">Faixa: {r.faixa} empregados</p>
              <ul className="grid gap-3 sm:grid-cols-2">
                {r.equipe.map((p) => (
                  <li key={p.profissional} className="flex items-center justify-between rounded-card border border-border bg-background p-4">
                    <span className="text-sm font-semibold">{p.nome}{p.parcial && <span className="block text-xs font-normal text-text/60">tempo parcial (mín. 3 h por dia)</span>}</span>
                    <span className="text-2xl font-bold text-primary">{p.quantidade}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <p className="text-xs text-text/50">Base: NR-04, Anexo II. Confira o quadro da norma em vigor antes de usar num documento.</p>
          <SalvarCalculo tipo="SESMT" tituloSugerido="Dimensionamento do SESMT"
            entradas={[{ rotulo: 'Grau de risco', valor: `Grau ${grau}` }, { rotulo: 'Empregados', valor: String(empregados) }, { rotulo: 'Faixa do Anexo II', valor: `${r.faixa} empregados` }]}
            resultado={r.situacao === 'SEM_SESMT'
              ? [{ rotulo: 'Situação', valor: 'SESMT próprio não obrigatório nesta faixa' }]
              : r.equipe.map((p) => ({ rotulo: p.nome, valor: `${p.quantidade}${p.parcial ? ' (tempo parcial)' : ''}` }))} />
        </Resultado>
      )}
    </>
  );
}

function CalcBrigada() {
  const [linha, setLinha] = useState(String(TABELA_A1.findIndex((l) => l.divisao === 'I-2')));
  const [pavimentos, setPavimentos] = useState<string[]>(['']);
  const l = TABELA_A1[Number(linha)];
  const pops = pavimentos.map((p) => Math.max(0, Math.floor(num(p) || 0)));
  const r = l && pops.some((p) => p > 0) ? dimensionarBrigada(l.divisao, l.risco, pops) : null;
  const risco = { BAIXO: 'baixo', MEDIO: 'médio', ALTO: 'alto' };
  return (
    <>
      <Selecao id="brig-div" rotulo="Ocupação (divisão e risco)" value={linha} onChange={(e) => setLinha(e.target.value)}>
        {TABELA_A1.map((x, i) => <option key={i} value={i}>{x.divisao} · {x.descricao} (risco {risco[x.risco]})</option>)}
      </Selecao>
      <div className="mt-3 space-y-2">
        <p className="text-sm font-semibold">População fixa em cada pavimento</p>
        {pavimentos.map((p, i) => (
          <div key={i} className="flex items-end gap-2">
            <Campo id={`brig-p${i}`} rotulo={`Pavimento ${i + 1}`} type="number" inputMode="numeric" min={0} value={p} className="flex-1"
              onChange={(e) => setPavimentos((xs) => xs.map((x, k) => (k === i ? e.target.value : x)))} placeholder="Pessoas" />
            {pavimentos.length > 1 && <button onClick={() => setPavimentos((xs) => xs.filter((_, k) => k !== i))} className="mb-1 rounded-card border border-border px-3 py-3 text-sm">Tirar</button>}
          </div>
        ))}
        <button onClick={() => setPavimentos((xs) => [...xs, ''])} className="rounded-card border border-border bg-white px-4 py-2 text-sm font-semibold">+ Outro pavimento</button>
      </div>
      {r && (
        <Resultado>
          {r.total === null ? <div className="card-pendente rounded-card p-4 text-sm">{r.observacao}</div> : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <CardNumero tom="ok" rotulo="Brigadistas" valor={r.total} detalhe={r.porPavimento.length > 1 ? `por pavimento: ${r.porPavimento.join(' + ')}` : 'no pavimento'} icone="fogo" />
                <CardNumero tom="total" rotulo="Treinamento" valor={r.nivel in CARGA_HORARIA ? `${CARGA_HORARIA[r.nivel as keyof typeof CARGA_HORARIA]} h` : '—'} detalhe={r.nivelTexto} icone="formatura" />
              </div>
              {r.observacao && <p className="text-sm text-text/70">{r.observacao}</p>}
            </>
          )}
          <p className="text-xs text-text/50">Base: IT 17/2025 do Corpo de Bombeiros de SP. Outros estados têm instrução própria: confira com a norma local.</p>
          <SalvarCalculo tipo="BRIGADA" tituloSugerido="Dimensionamento da brigada"
            entradas={[{ rotulo: 'Ocupação', valor: `${l.divisao} · ${l.descricao} (risco ${risco[l.risco]})` }, ...pops.map((p, i) => ({ rotulo: `População fixa no pavimento ${i + 1}`, valor: `${p} pessoas` }))]}
            resultado={r.total === null
              ? [{ rotulo: 'Situação', valor: r.observacao ?? 'Sem dimensionamento pela tabela' }]
              : [{ rotulo: 'Brigadistas', valor: String(r.total) }, ...(r.porPavimento.length > 1 ? [{ rotulo: 'Por pavimento', valor: r.porPavimento.join(' + ') }] : []), { rotulo: 'Treinamento', valor: `${r.nivelTexto}${r.nivel in CARGA_HORARIA ? ` (${CARGA_HORARIA[r.nivel as keyof typeof CARGA_HORARIA]} h)` : ''}` }]}
            conclusao={r.total !== null && r.observacao ? r.observacao : undefined} />
        </Resultado>
      )}
    </>
  );
}

function CalcRuido() {
  const [q, setQ] = useState<'5' | '3'>('5');
  const [linhas, setLinhas] = useState<{ nivel: string; horas: string }[]>([{ nivel: '', horas: '' }]);
  const fator = Number(q);
  // Tempo máximo por dia para cada nível: 8 h a 85 dB(A), dividido por 2 a cada "q" dB a mais.
  const tMax = (db: number) => 8 / 2 ** ((db - 85) / fator);
  const validas = linhas.map((l) => ({ db: num(l.nivel), h: num(l.horas) })).filter((l) => l.db > 0 && l.h > 0);
  // Limiar de integração de 80 dB(A) (NHO-01 da Fundacentro e configuração usual do dosímetro para a NR-15):
  // nível abaixo dele não entra na dose, só no tempo total.
  const LIMIAR = 80;
  const abaixo = validas.filter((l) => l.db < LIMIAR);
  const dose = validas.filter((l) => l.db >= LIMIAR).reduce((s, l) => s + l.h / tMax(l.db), 0);
  const horas = validas.reduce((s, l) => s + l.h, 0);
  // Nível equivalente para a jornada de 8 h a partir da dose.
  const ne = dose > 0 ? 85 + (fator / Math.log10(2)) * Math.log10(dose) : null;
  const tom = dose > 1 ? 'nao' : dose >= 0.5 ? 'pendente' : 'ok';
  return (
    <>
      <Selecao id="ruido-q" rotulo="Critério" value={q} onChange={(e) => setQ(e.target.value as '5' | '3')}>
        <option value="5">NR-15, Anexo 1 (dobra a cada 5 dB): insalubridade</option>
        <option value="3">NHO-01 da Fundacentro (dobra a cada 3 dB): PGR e LTCAT</option>
      </Selecao>
      <div className="mt-3 space-y-2">
        {linhas.map((l, i) => (
          <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
            <Campo id={`ru-n${i}`} rotulo="Nível dB(A)" type="number" inputMode="decimal" value={l.nivel} placeholder="Ex.: 90"
              onChange={(e) => setLinhas((xs) => xs.map((x, k) => (k === i ? { ...x, nivel: e.target.value } : x)))} />
            <Campo id={`ru-h${i}`} rotulo="Horas no dia" type="number" inputMode="decimal" value={l.horas} placeholder="Ex.: 2"
              onChange={(e) => setLinhas((xs) => xs.map((x, k) => (k === i ? { ...x, horas: e.target.value } : x)))} />
            {linhas.length > 1 ? <button onClick={() => setLinhas((xs) => xs.filter((_, k) => k !== i))} className="mb-1 rounded-card border border-border px-3 py-3 text-sm">Tirar</button> : <span />}
          </div>
        ))}
        <button onClick={() => setLinhas((xs) => [...xs, { nivel: '', horas: '' }])} className="rounded-card border border-border bg-white px-4 py-2 text-sm font-semibold">+ Outro nível</button>
      </div>
      {validas.length > 0 && (
        <Resultado>
          <div className="grid grid-cols-2 gap-3">
            <CardNumero tom={tom} rotulo="Dose diária" valor={`${fmt(dose * 100, 0)}%`} detalhe={dose > 1 ? 'acima do limite' : dose >= 0.5 ? 'acima do nível de ação (50%)' : 'abaixo do nível de ação'} icone="sinal" />
            <CardNumero tom="total" rotulo="Nível equivalente (8 h)" valor={ne ? `${fmt(ne, 1)} dB(A)` : '—'} detalhe={`em ${fmt(horas, 1)} h de exposição`} icone="numero" />
          </div>
          <ul className="text-sm text-text/70">
            {validas.map((l, i) => <li key={i}>{l.db < LIMIAR ? `${fmt(l.db, 1)} dB(A): abaixo do limiar de ${LIMIAR} dB(A), não entra na dose` : `${fmt(l.db, 1)} dB(A): pode ficar até ${fmt(tMax(l.db), 2)} h por dia`}</li>)}
          </ul>
          {abaixo.length > 0 && <p className="text-xs text-text/60">Níveis abaixo de {LIMIAR} dB(A) não somam na dose (limiar de integração da NHO-01). Eles contam só no tempo total.</p>}
          {q === '5' && validas.some((l) => l.db > 115) && <p className="card-nao rounded-card p-3 text-sm">Acima de 115 dB(A) sem proteção é risco grave e iminente (NR-15, Anexo 1).</p>}
          <SalvarCalculo tipo="RUIDO" tituloSugerido="Dose de ruído"
            entradas={[{ rotulo: 'Critério', valor: q === '5' ? 'NR-15, Anexo 1 (q = 5)' : 'NHO-01 (q = 3)' }, ...validas.map((l) => ({ rotulo: `${fmt(l.db, 1)} dB(A)`, valor: l.db < LIMIAR ? `${fmt(l.h, 2)} h no dia (abaixo do limiar de ${LIMIAR} dB(A), fora da dose)` : `${fmt(l.h, 2)} h no dia (máximo permitido: ${fmt(tMax(l.db), 2)} h)` }))]}
            resultado={[{ rotulo: 'Dose diária', valor: `${fmt(dose * 100, 0)}%` }, { rotulo: 'Nível equivalente (8 h)', valor: ne ? `${fmt(ne, 1)} dB(A)` : '—' }, { rotulo: 'Tempo total de exposição', valor: `${fmt(horas, 1)} h` }]}
            conclusao={dose > 1 ? 'Dose acima de 100%: exposição acima do limite de tolerância.' : dose >= 0.5 ? 'Dose acima do nível de ação (50%): manter as medidas preventivas e o controle médico (NR-09).' : 'Dose abaixo do nível de ação (50%).'} />
        </Resultado>
      )}
    </>
  );
}

function CalcCalor() {
  const [sol, setSol] = useState<'nao' | 'sim'>('nao');
  const [tbn, setTbn] = useState('');
  const [tg, setTg] = useState('');
  const [tbs, setTbs] = useState('');
  const a = num(tbn), b = num(tg), c = num(tbs);
  const ibutg = sol === 'nao' ? (a > 0 && b > 0 ? 0.7 * a + 0.3 * b : null) : a > 0 && b > 0 && c > 0 ? 0.7 * a + 0.2 * b + 0.1 * c : null;
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <Selecao id="calor-sol" rotulo="Local" value={sol} onChange={(e) => setSol(e.target.value as 'nao' | 'sim')}>
          <option value="nao">Sem sol direto (interno ou à sombra)</option>
          <option value="sim">Com sol direto (externo)</option>
        </Selecao>
        <Campo id="calor-tbn" rotulo="Bulbo úmido natural (tbn) °C" type="number" inputMode="decimal" value={tbn} onChange={(e) => setTbn(e.target.value)} />
        <Campo id="calor-tg" rotulo="Globo (tg) °C" type="number" inputMode="decimal" value={tg} onChange={(e) => setTg(e.target.value)} />
        {sol === 'sim' && <Campo id="calor-tbs" rotulo="Bulbo seco (tbs) °C" type="number" inputMode="decimal" value={tbs} onChange={(e) => setTbs(e.target.value)} />}
      </div>
      {ibutg !== null && (
        <Resultado>
          <CardNumero tom="total" rotulo="IBUTG" valor={`${fmt(ibutg, 1)} °C`} detalhe={sol === 'nao' ? '0,7 × tbn + 0,3 × tg' : '0,7 × tbn + 0,2 × tg + 0,1 × tbs'} icone="alerta" />
          <p className="text-sm text-text/70">Compare com o limite do Anexo 3 da NR-15 para a taxa metabólica da atividade (quanto mais pesado o trabalho, menor o limite).</p>
          <SalvarCalculo tipo="CALOR" tituloSugerido="IBUTG"
            entradas={[{ rotulo: 'Local', valor: sol === 'nao' ? 'Sem sol direto (interno ou à sombra)' : 'Com sol direto (externo)' }, { rotulo: 'Bulbo úmido natural (tbn)', valor: `${fmt(a, 1)} °C` }, { rotulo: 'Globo (tg)', valor: `${fmt(b, 1)} °C` }, ...(sol === 'sim' ? [{ rotulo: 'Bulbo seco (tbs)', valor: `${fmt(c, 1)} °C` }] : [])]}
            resultado={[{ rotulo: 'IBUTG', valor: `${fmt(ibutg, 1)} °C` }, { rotulo: 'Fórmula', valor: sol === 'nao' ? '0,7 × tbn + 0,3 × tg' : '0,7 × tbn + 0,2 × tg + 0,1 × tbs' }]}
            conclusao="Comparar com o limite do Anexo 3 da NR-15 para a taxa metabólica da atividade." />
        </Resultado>
      )}
      <CalorSessenta ibutgAtual={ibutg} />
    </>
  );
}

// Anexo 3 da NR-15: IBUTG e taxa metabólica médios nos 60 minutos mais críticos, comparados com o Quadro 1.
function CalorSessenta({ ibutgAtual }: { ibutgAtual: number | null }) {
  type Linha = { minutos: string; ibutg: string; atividade: string };
  const nova = (): Linha => ({ minutos: '', ibutg: ibutgAtual ? String(Math.round(ibutgAtual * 10) / 10) : '', atividade: '' });
  const [linhas, setLinhas] = useState<Linha[]>([{ minutos: '60', ibutg: '', atividade: '' }]);
  const mudar = (i: number, campo: keyof Linha, v: string) => setLinhas(linhas.map((l, j) => (j === i ? { ...l, [campo]: v } : l)));
  const situacoes = linhas.map((l) => ({ minutos: num(l.minutos), ibutg: num(l.ibutg), m: l.atividade ? QUADRO2[Number(l.atividade)].w : 0 }));
  const r = avaliarCalor(situacoes);
  const grupos = [...new Set(QUADRO2.map((q) => q.grupo))];
  return (
    <div className="mt-6 border-t border-border pt-4">
      <h3 className="font-semibold text-primary">Avaliação de 60 minutos (NR-15, Anexo 3)</h3>
      <p className="mb-3 text-sm text-text/70">Divida os 60 minutos corridos mais críticos em situações: quanto tempo, o IBUTG medido e a atividade feita. O sistema calcula as médias ponderadas pelo tempo (NHO-06) e compara com o Quadro 1.</p>
      <div className="space-y-3">
        {linhas.map((l, i) => (
          <div key={i} className="grid gap-2 rounded-card border border-border p-3 sm:grid-cols-[6rem_7rem_1fr_auto]">
            <Campo id={`c60-min-${i}`} rotulo="Minutos" type="number" inputMode="decimal" value={l.minutos} onChange={(e) => mudar(i, 'minutos', e.target.value)} />
            <Campo id={`c60-ib-${i}`} rotulo="IBUTG °C" type="number" inputMode="decimal" value={l.ibutg} onChange={(e) => mudar(i, 'ibutg', e.target.value)} />
            <Selecao id={`c60-at-${i}`} rotulo="Atividade (Quadro 2)" value={l.atividade} onChange={(e) => mudar(i, 'atividade', e.target.value)}>
              <option value="">Escolha a atividade mais parecida</option>
              {grupos.map((g) => (
                <optgroup key={g} label={g}>
                  {QUADRO2.map((q, k) => q.grupo === g && <option key={k} value={k}>{q.atividade} ({q.w} W)</option>)}
                </optgroup>
              ))}
            </Selecao>
            {linhas.length > 1 && <button type="button" className="self-end pb-2 text-sm text-danger underline" onClick={() => setLinhas(linhas.filter((_, j) => j !== i))}>Tirar</button>}
          </div>
        ))}
      </div>
      <button type="button" className="mt-2 text-sm font-semibold text-primary underline" onClick={() => setLinhas([...linhas, nova()])}>+ Outra situação</button>
      {r && (
        <Resultado>
          <CardNumero tom="total" rotulo="IBUTG médio" valor={`${fmt(r.ibutgMedio, 1)} °C`} detalhe={`em ${fmt(r.minutos, 0)} min`} icone="alerta" />
          <CardNumero tom="ok" rotulo="Taxa metabólica média" valor={`${fmt(r.mMedio, 0)} W`} detalhe={r.limite !== null ? `limite do Quadro 1: ${fmt(r.limite, 1)} °C` : 'fora do Quadro 1'} icone="alerta" />
          {r.minutos !== 60 && <p className="text-sm text-warning">As situações somam {fmt(r.minutos, 0)} minutos. O Anexo 3 pede os 60 minutos corridos mais críticos (item 2.4).</p>}
          <p className={`text-sm font-semibold ${r.acima ? 'text-danger' : 'text-text'}`}>
            {r.acima === null ? 'Taxa metabólica média acima de 606 W: o Quadro 1 não cobre. Reveja as atividades.'
              : r.acima ? 'IBUTG médio acima do limite: exposição acima do limite de tolerância (insalubridade de grau médio, item 2.6).'
              : 'IBUTG médio dentro do limite do Quadro 1.'}
          </p>
          <p className="text-xs text-text/60">Taxa metabólica entre duas linhas do Quadro 1: usamos a linha imediatamente acima, que tem o limite menor. Base: NR-15, Anexo 3 (Portaria SEPRT 1.359/2019), itens 2.2 a 2.4, e NHO-06.</p>
          <SalvarCalculo tipo="CALOR" tituloSugerido="Calor: 60 minutos (Anexo 3)"
            entradas={situacoes.filter((s) => s.minutos > 0).map((s, i) => ({ rotulo: `Situação ${i + 1}`, valor: `${fmt(s.minutos, 0)} min · IBUTG ${fmt(s.ibutg, 1)} °C · ${s.m} W` }))}
            resultado={[{ rotulo: 'IBUTG médio', valor: `${fmt(r.ibutgMedio, 1)} °C` }, { rotulo: 'Taxa metabólica média', valor: `${fmt(r.mMedio, 0)} W` }, { rotulo: 'Limite (Quadro 1)', valor: r.limite !== null ? `${fmt(r.limite, 1)} °C` : 'fora do quadro' }]}
            conclusao={r.acima === null ? 'Taxa metabólica fora do Quadro 1.' : r.acima ? 'Acima do limite de tolerância do Anexo 3 da NR-15.' : 'Dentro do limite de tolerância do Anexo 3 da NR-15.'} />
        </Resultado>
      )}
    </div>
  );
}

function CalcTaxas({ base }: { base: Base | null }) {
  const [acid, setAcid] = useState('');
  const [dias, setDias] = useState('');
  const [hht, setHht] = useState('');
  const [func, setFunc] = useState(base?.empregados ? String(base.empregados) : '');
  const [horasMes, setHorasMes] = useState('176');
  const h = num(hht) > 0 ? num(hht) : num(func) > 0 && num(horasMes) > 0 ? num(func) * num(horasMes) : NaN;
  const tf = h > 0 && num(acid) >= 0 ? (num(acid) * 1_000_000) / h : null;
  const tg = h > 0 && num(dias) >= 0 ? (num(dias) * 1_000_000) / h : null;
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo id="tx-ac" rotulo="Acidentes com afastamento no período" type="number" inputMode="numeric" value={acid} onChange={(e) => setAcid(e.target.value)} />
        <Campo id="tx-dias" rotulo="Dias perdidos e debitados" type="number" inputMode="numeric" value={dias} onChange={(e) => setDias(e.target.value)} />
        <Campo id="tx-hht" rotulo="Horas-homem trabalhadas (se souber)" type="number" inputMode="numeric" value={hht} onChange={(e) => setHht(e.target.value)} />
        {!(num(hht) > 0) && <>
          <Campo id="tx-func" rotulo="Ou: número de funcionários" type="number" inputMode="numeric" value={func} onChange={(e) => setFunc(e.target.value)} />
          <Campo id="tx-hm" rotulo="Horas de cada um no período" type="number" inputMode="numeric" value={horasMes} onChange={(e) => setHorasMes(e.target.value)} dica="176 h é um mês comum" />
        </>}
      </div>
      {h > 0 && (
        <Resultado>
          <div className="grid grid-cols-2 gap-3">
            <CardNumero tom={tf ? 'nao' : 'ok'} rotulo="Taxa de frequência" valor={tf === null ? '—' : fmt(tf)} detalhe="acidentes por milhão de horas" icone="grafico" />
            <CardNumero tom={tg ? 'pendente' : 'ok'} rotulo="Taxa de gravidade" valor={tg === null ? '—' : fmt(tg, 0)} detalhe="dias por milhão de horas" icone="calendario" />
          </div>
          <p className="text-xs text-text/50">Horas-homem usadas: {fmt(h, 0)}. Base: NBR 14280.</p>
          <SalvarCalculo tipo="TAXAS" tituloSugerido="Taxas de acidente"
            entradas={[{ rotulo: 'Acidentes com afastamento', valor: acid || '0' }, { rotulo: 'Dias perdidos e debitados', valor: dias || '0' }, { rotulo: 'Horas-homem trabalhadas', valor: fmt(h, 0) }, ...(num(hht) > 0 ? [] : [{ rotulo: 'Cálculo das horas-homem', valor: `${func} funcionários × ${horasMes} h` }])]}
            resultado={[{ rotulo: 'Taxa de frequência', valor: tf === null ? '—' : `${fmt(tf)} acidentes por milhão de horas` }, { rotulo: 'Taxa de gravidade', valor: tg === null ? '—' : `${fmt(tg, 0)} dias por milhão de horas` }]} />
        </Resultado>
      )}
    </>
  );
}
