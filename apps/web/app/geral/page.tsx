'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CalendarioMes } from '@/components/CalendarioMes';
import { Aviso, Botao, Campo, Selecao } from '@/components/ui';
import { baixarPlanilhaPendencias, carregarPainelGeral, PainelGeral } from '@/lib/api';
import { lerToken } from '@/lib/sessao';

const data = (iso: string) => new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
const corSaude = (p: number) => (p >= 80 ? 'text-success' : p >= 50 ? 'text-warning' : 'text-danger');

// Visão da consultoria: todas as empresas clientes numa tela, as que mais precisam de atenção primeiro.
export default function VisaoGeralPage() {
  const [painel, setPainel] = useState<PainelGeral | null>(null);
  const [erro, setErro] = useState('');
  const [baixando, setBaixando] = useState(false);
  const [erroPlanilha, setErroPlanilha] = useState('');
  const [prioridade, setPrioridade] = useState<'todas' | 'vencido'>('todas');
  const [busca, setBusca] = useState('');

  useEffect(() => {
    if (!lerToken()) {
      window.location.href = '/entrar';
      return;
    }
    carregarPainelGeral().then(setPainel).catch((e: Error) => setErro(e.message));
  }, []);

  if (erro) return <main className="p-10"><Aviso tipo="erro">{erro}</Aviso></main>;
  if (!painel) return <main className="p-10">Carregando…</main>;
  const t = painel.totais;
  const termo = busca.trim().toLowerCase();
  // Filtros: só o que está vencido, e busca no nome da empresa ou no texto da pendência.
  const linhas = painel.empresas
    .map((l) => {
      const pend = (l.pendencias ?? []).filter((p) => prioridade === 'todas' || p.nivel === 'vencido');
      return { ...l, filtradas: termo && !l.empresa.razaoSocial.toLowerCase().includes(termo) ? pend.filter((p) => p.titulo.toLowerCase().includes(termo)) : pend };
    })
    .filter((l) => (prioridade === 'todas' || l.filtradas.length > 0) && (!termo || l.empresa.razaoSocial.toLowerCase().includes(termo) || l.filtradas.length > 0));
  const reais = (c: number) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const com = painel.comercial;

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-6 md:p-10">
      <div>
        <Link href="/" className="inline-flex min-h-[44px] items-center text-sm font-semibold text-primary">← Voltar</Link>
        <h1 className="mt-4 text-3xl font-semibold text-primary">Todas as empresas</h1>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <p className="text-text/60">Todas as suas empresas clientes. As que precisam de atenção aparecem primeiro.</p>
          <Botao type="button" variante="secundario" disabled={baixando} onClick={async () => {
            setBaixando(true); setErroPlanilha('');
            try { await baixarPlanilhaPendencias(); } catch (e) { setErroPlanilha((e as Error).message); }
            setBaixando(false);
          }}>{baixando ? 'Montando a planilha…' : 'Baixar planilha de pendências'}</Botao>
        </div>
        {erroPlanilha && <div className="mt-2"><Aviso tipo="erro">{erroPlanilha}</Aviso></div>}
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ['Empresas', String(t.empresas), 'text-primary'],
          ['Saúde média', `${t.saudeMedia}%`, corSaude(t.saudeMedia)],
          ['Itens vencidos', String(t.vencidos), t.vencidos ? 'text-danger' : 'text-success'],
          ['Tarefas pendentes', String(t.pendentes), t.pendentes ? 'text-warning' : 'text-success'],
        ].map(([rotulo, valor, cor]) => (
          <div key={rotulo} className="rounded-card border border-border bg-white p-5 shadow-sm">
            <p className="text-sm text-text/60">{rotulo}</p>
            <p className={`mt-1 text-3xl font-semibold ${cor}`}>{valor}</p>
          </div>
        ))}
      </section>

      {com && (com.cobrancasVencidas.length > 0 || com.contratosARenovar.length > 0) && (
        <section className="rounded-card border border-border bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-primary">Comercial</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {com.cobrancasVencidas.map((c) => (
              <li key={c.id}><span className="font-semibold text-danger">Cobrança vencida</span> · {c.empresa.razaoSocial} · {c.descricao} · {reais(c.valorCentavos)} · venceu em {data(c.vencimento)}</li>
            ))}
            {com.contratosARenovar.map((c) => (
              <li key={c.id}><span className="font-semibold text-warning">Contrato a renovar</span> · {c.empresa.razaoSocial} · nº {c.numero} · termina em {data(c.fim)}</li>
            ))}
          </ul>
          <Link href="/comercial" className="mt-2 inline-block text-sm font-semibold text-primary underline">Abrir o Comercial</Link>
        </section>
      )}

      <section className="flex flex-wrap items-end gap-3">
        <Selecao id="geral-prioridade" rotulo="Prioridade" value={prioridade} onChange={(e) => setPrioridade(e.target.value as 'todas' | 'vencido')}>
          <option value="todas">Tudo</option>
          <option value="vencido">Só o que está vencido</option>
        </Selecao>
        <Campo id="geral-busca" rotulo="Buscar empresa ou pendência" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Ex.: ASO, eSocial, Padaria" />
      </section>

      <section className="overflow-x-auto rounded-card border border-border bg-white shadow-sm">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-text/60">
              <th className="px-4 py-3">Empresa</th>
              <th className="px-4 py-3">Saúde</th>
              <th className="px-4 py-3">Vencidos</th>
              <th className="px-4 py-3">Pendentes</th>
              <th className="px-4 py-3">O que fazer primeiro</th>
              <th className="px-4 py-3">Próximo vencimento</th>
            </tr>
          </thead>
          <tbody>
            {linhas.map((l) => (
              <tr key={l.empresa.id} className="border-b border-border last:border-0 hover:bg-background">
                <td className="px-4 py-3">
                  <Link href={`/?empresa=${l.empresa.id}`} className="font-semibold text-primary hover:underline">{l.empresa.razaoSocial}</Link>
                  <span className="block text-xs text-text/50">CNPJ {l.empresa.cnpj}</span>
                </td>
                <td className={`px-4 py-3 font-semibold ${corSaude(l.percentual)}`}>{l.percentual}%</td>
                <td className={`px-4 py-3 ${l.vencidos ? 'font-semibold text-danger' : 'text-text/50'}`}>{l.vencidos}</td>
                <td className={`px-4 py-3 ${l.pendentes ? 'text-warning' : 'text-text/50'}`}>{l.pendentes}</td>
                <td className="px-4 py-3">
                  {(termo || prioridade !== 'todas') && l.filtradas.length
                    ? <ul className="space-y-0.5">{l.filtradas.slice(0, 5).map((p) => <li key={p.titulo} className={p.nivel === 'vencido' ? 'text-danger' : ''}>{p.titulo}</li>)}{l.filtradas.length > 5 && <li className="text-text/50">e mais {l.filtradas.length - 5}</li>}</ul>
                    : l.principal ? l.principal.titulo : <span className="text-success">Tudo em dia</span>}
                </td>
                <td className="px-4 py-3 text-text/70">{l.proximoVencimento ? `${l.proximoVencimento.tipo} · ${data(l.proximoVencimento.vencimento)}` : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {painel.empresas.length === 0 && <p className="p-6 text-sm text-text/60">Nenhuma empresa cadastrada ainda.</p>}
        {painel.empresas.length > 0 && linhas.length === 0 && <p className="p-6 text-sm text-text/60">Nada encontrado com esse filtro.</p>}
      </section>
      <CalendarioMes />
      <p className="text-xs text-text/50">A planilha abre no Excel ou no Google Planilhas: tem as pendências de hoje de cada empresa e o que vence nos próximos 12 meses.</p>
    </main>
  );
}
