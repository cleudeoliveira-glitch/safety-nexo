'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { IconeSlide, SeloTema, Trabalhador } from '@/components/SlideArte';
import type { IconeSlide as NomeIconeSlide } from '@/components/SlideArte';
import { FiguraTecnica } from '@/components/FigurasTreinamento';
import { MATERIAIS, Material } from '@/lib/materiais';
import { PUBLICOS, publicosDo, semAcento, type Publico } from '@/lib/materiaisFiltros';
import { libera, planoMinimo, usePlano } from '@/lib/plano';
import { fotosMaterial, type FotoMaterial } from '@/lib/api';
import { ehAdminPlataforma, lerToken } from '@/lib/sessao';
import { bibliotecaImagens, type ImagemBiblioteca } from '@/lib/api';
import { ImportarImagensZip } from '@/components/ImportarImagensZip';

type Aba = 'slides' | 'ficha' | 'roteiro' | 'prova';

// Material pronto dos treinamentos: slides para mostrar no celular ou na TV, roteiro do instrutor e prova com gabarito.
// Tudo fica no próprio site: depois de abrir uma vez com internet, abre sem sinal (o endereço muda só depois do #).
export default function PaginaMaterial() {
  const [codigo, setCodigo] = useState<string | null>(null);
  const [aba, setAba] = useState<Aba>('slides');
  const [n, setN] = useState(0);
  const [gabarito, setGabarito] = useState(false);
  const [cheia, setCheia] = useState(false);
  const plano = usePlano();
  const liberado = libera(plano, 'slides');
  const [fotos, setFotos] = useState<FotoMaterial[]>([]);
  const [logado, setLogado] = useState(false);

  useEffect(() => {
    // Só recomeça do slide 1 quando o treinamento muda (o "voltar" que fecha a tela cheia não pode zerar o slide).
    let atual: string | null | undefined;
    const ler = () => {
      const novo = window.location.hash.slice(1) || null;
      if (novo === atual) return;
      atual = novo;
      setCodigo(novo); setN(0); setAba('slides'); setCheia(false);
    };
    ler();
    window.addEventListener('hashchange', ler);
    window.addEventListener('popstate', ler);
    return () => { window.removeEventListener('hashchange', ler); window.removeEventListener('popstate', ler); };
  }, []);

  // Volta à lista e deixa o endereço limpo (/material). O botão voltar do celular ou do navegador traz o treinamento de novo.
  function voltarParaLista() {
    window.location.hash = '';
    history.replaceState(history.state, '', window.location.pathname);
    window.scrollTo({ top: 0 });
  }

  const m = MATERIAIS.find((x) => x.codigo === codigo);
  // Fotos próprias da consultoria: vêm do sistema quando há internet; sem sinal, os slides abrem só com os desenhos.
  const carregarFotos = useCallback(() => {
    if (!codigo || !liberado || !lerToken()) { setFotos([]); return; }
    fotosMaterial.listar(codigo).then(setFotos).catch(() => setFotos([]));
  }, [codigo, liberado]);
  useEffect(() => { setLogado(!!lerToken()); carregarFotos(); }, [carregarFotos]);
  // Imagens aprovadas da biblioteca do Safety Nexo (valem para todos os clientes). Sem internet, os slides abrem só com os desenhos.
  const [aprovadas, setAprovadas] = useState<ImagemBiblioteca[]>([]);
  useEffect(() => {
    if (!codigo || !liberado || !lerToken()) { setAprovadas([]); return; }
    bibliotecaImagens.aprovadas(codigo).then(setAprovadas).catch(() => setAprovadas([]));
  }, [codigo, liberado]);
  // A foto da própria consultoria vale primeiro; sem ela, entra a imagem aprovada da biblioteca.
  const aprovada = aprovadas.find((i) => i.slide === n + 1);
  const foto = fotos.find((f) => f.slide === n) ?? (aprovada ? comoFoto(aprovada, n) : undefined);
  // Prévia de imagens novas (só o ADM da plataforma, com ?previa=imagens no endereço): hoje x proposta, importar ZIP, aprovar.
  const [previa, setPrevia] = useState(false);
  useEffect(() => { setPrevia(new URLSearchParams(window.location.search).get('previa') === 'imagens' && ehAdminPlataforma()); }, []);
  const total = m ? (liberado ? m.slides.length : 1) : 0;
  const ir = useCallback((d: number) => setN((x) => Math.max(0, Math.min(total - 1, x + d))), [total]);
  const arrastar = useArrastar(ir);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (aba !== 'slides') return;
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); ir(1); }
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); ir(-1); }
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [aba, ir]);

  if (!m) return <Lista previa={previa} />;

  return (
    <main className="mx-auto max-w-6xl space-y-4 p-4 sm:p-6 print:max-w-none print:p-0">
      <div className="print:hidden">
        {/* Antes era um Link para /material: o endereço mudava, mas a tela (que se guia pelo "#") não sabia e ficava parada no treinamento. */}
        <a href="/material" onClick={(e) => { e.preventDefault(); voltarParaLista(); }} className="inline-flex min-h-[44px] items-center text-sm font-semibold text-primary">← Todos os materiais</a>
        <h1 className="mt-2 text-2xl font-semibold text-primary">{m.norma} · {m.nome}</h1>
        <p className="text-sm text-text/60">{m.cargaHoraria} {m.publico}</p>
      </div>

      <div role="tablist" className="flex flex-wrap gap-2 print:hidden">
        {([['slides', 'Slides'], ...(m.ficha ? [['ficha', 'Ficha e apoio ao instrutor']] : []), ['roteiro', 'Roteiro do instrutor'], ['prova', 'Prova']] as [Aba, string][]).map(([v, nome]) => (
          <button key={v} role="tab" aria-selected={aba === v} onClick={() => setAba(v)}
            className={`rounded-card px-4 py-2 text-sm font-semibold ${aba === v ? 'bg-primary text-white' : 'border border-border bg-white'}`}>{nome}</button>
        ))}
        {liberado && aba !== 'slides' && (
          <button onClick={() => window.print()} className="ml-auto rounded-card border border-border bg-white px-4 py-2 text-sm font-semibold">
            {aba === 'roteiro' ? 'Imprimir apostila' : 'Imprimir prova'}
          </button>
        )}
      </div>

      {!liberado && (
        <div className="card-pendente rounded-card p-4 text-sm print:hidden">
          <p className="font-semibold">No plano Grátis você vê só a capa.</p>
          <p className="mt-1">Os slides completos, o roteiro e a prova fazem parte do plano {planoMinimo('slides')} ou maior. <Link href="/plano?recurso=slides" className="font-semibold text-primary">Ver os planos</Link></p>
        </div>
      )}

      {aba === 'slides' && (
        <div className="space-y-3 bg-white">
          <button onClick={() => setCheia(true)}
            className="flex w-full items-center justify-center gap-2 rounded-card bg-primary px-5 py-3.5 text-base font-bold text-white shadow-sm print:hidden sm:w-auto">
            <IconeTelaCheia /> Ver só os slides (tela cheia)
          </button>
          <div {...arrastar} className="touch-pan-y"><SlideTela m={m} n={n} foto={foto} /></div>
          <div className="flex items-center justify-between gap-2 print:hidden">
            <button onClick={() => ir(-1)} disabled={n === 0} className="rounded-card border border-border bg-white px-4 py-3 text-sm font-semibold disabled:opacity-40 sm:px-5">← Voltar</button>
            <span className="text-sm text-text/60">{n + 1} de {m.slides.length}</span>
            <button onClick={() => ir(1)} disabled={n >= total - 1} className="rounded-card bg-primary px-5 py-3 text-sm font-semibold text-white disabled:opacity-40">Avançar →</button>
          </div>
          <p className="text-center text-xs text-text/50 print:hidden sm:hidden">Dica: arraste o slide para o lado com o dedo para passar.</p>
          {liberado && <p className="rounded-card bg-background p-3 text-sm print:hidden"><strong>O que falar:</strong> {m.slides[n].fala}</p>}
          {liberado && logado && <FotoDoSlide material={m.codigo} n={n} foto={foto?.id.startsWith('biblioteca:') ? undefined : foto} mudou={carregarFotos} />}
          {previa && <PreviaImagens m={m} n={n} foto={foto} irPara={setN} mudou={() => bibliotecaImagens.aprovadas(m.codigo).then(setAprovadas).catch(() => undefined)} />}
        </div>
      )}

      {cheia && aba === 'slides' && <TelaCheia m={m} n={n} total={total} ir={ir} foto={foto} fechar={() => setCheia(false)} />}

      {aba === 'ficha' && m.ficha && (liberado ? <FichaTreinamento m={m} /> : null)}

      {aba === 'roteiro' && (liberado ? (
        <ol className="space-y-4">
          {m.slides.map((s, i) => (
            <li key={i} className="break-inside-avoid rounded-card border border-border bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-text/50">Slide {i + 1}</p>
              <h2 className="mt-1 text-lg font-semibold text-primary">{s.titulo}</h2>
              {s.errado && <p className="mt-2 text-xs font-bold uppercase tracking-wider text-success">Faça assim</p>}
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{s.pontos.map((p) => <li key={p}>{p}</li>)}</ul>
              {s.errado && (<>
                <p className="mt-2 text-xs font-bold uppercase tracking-wider text-danger">Nunca faça</p>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">{s.errado.map((p) => <li key={p}>{p}</li>)}</ul>
              </>)}
              {s.exemplo && <p className="mt-3 text-sm"><strong>No dia a dia:</strong> {s.exemplo}</p>}
              {s.alerta && <p className="mt-3 text-sm"><strong>Atenção:</strong> {s.alerta}</p>}
              {s.figuras && <p className="mt-3 text-sm text-text/60">Desenho no slide: o instrutor pode apontar as peças pela numeração.</p>}
              <p className="mt-3 rounded-lg bg-background p-3 text-sm"><strong>O que falar:</strong> {s.fala}</p>
            </li>
          ))}
        </ol>
      ) : null)}

      {aba === 'prova' && (liberado ? (
        <div className="rounded-card border border-border bg-white p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-primary">Avaliação · {m.norma} {m.nome}</h2>
              <p className="mt-1 text-sm">Nome: ______________________________________ Data: ____/____/______</p>
            </div>
            <label className="flex items-center gap-2 text-sm print:hidden">
              <input type="checkbox" checked={gabarito} onChange={(e) => setGabarito(e.target.checked)} className="h-4 w-4" /> Mostrar o gabarito
            </label>
          </div>
          <ol className="space-y-4">
            {m.prova.map((q, i) => (
              <li key={i} className="break-inside-avoid">
                <p className="font-semibold">{i + 1}. {q.pergunta}</p>
                <ul className="mt-1 space-y-1 text-sm">
                  {q.opcoes.map((o, j) => (
                    <li key={j} className={gabarito && j === q.certa ? 'font-semibold text-success' : ''}>( {gabarito && j === q.certa ? 'X' : ' '} ) {'abcd'[j]}) {o}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
          {gabarito && <p className="mt-4 text-sm"><strong>Gabarito:</strong> {m.prova.map((q, i) => `${i + 1}-${'abcd'[q.certa]}`).join(' · ')}</p>}
        </div>
      ) : null)}

      <p className="text-xs text-text/50 print:hidden">Material-base para apoiar o treinamento. Revise e adapte à realidade da empresa antes de aplicar. Lista de presença e certificado ficam na turma, em Treinamentos.</p>
    </main>
  );
}

// Passar o slide com o dedo: arrastar para a esquerda avança, para a direita volta.
// Só conta o gesto de lado (de cima para baixo a tela continua rolando normalmente).
function useArrastar(ir: (d: number) => void) {
  const inicio = useRef<{ x: number; y: number } | null>(null);
  return {
    onTouchStart: (e: React.TouchEvent) => { const t = e.touches[0]; inicio.current = { x: t.clientX, y: t.clientY }; },
    onTouchEnd: (e: React.TouchEvent) => {
      const i = inicio.current;
      inicio.current = null;
      if (!i) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - i.x;
      const dy = t.clientY - i.y;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) ir(dx < 0 ? 1 : -1);
    },
  };
}

function IconeTelaCheia({ sair = false }: { sair?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {sair ? <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /> : <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />}
    </svg>
  );
}

// Tela cheia: só os slides, sem menu nem o resto do sistema. Funciona em qualquer celular
// (no iPhone o navegador não deixa "tela cheia" de verdade, então a tela cobre tudo por cima).
// Sair: botão "Sair" no alto, tecla Esc ou o "voltar" do próprio celular.
function TelaCheia({ m, n, total, ir, foto, fechar }: { m: Material; n: number; total: number; ir: (d: number) => void; foto?: FotoMaterial; fechar: () => void }) {
  const arrastar = useArrastar(ir);
  const [dica, setDica] = useState(true);
  const caixa = useRef<HTMLDivElement>(null);
  const fecharRef = useRef(fechar);
  fecharRef.current = fechar;

  useEffect(() => {
    const antes = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    // Onde o navegador deixa (Android, computador), esconde também as barras do navegador.
    caixa.current?.requestFullscreen?.().catch(() => undefined);
    // O "voltar" do celular fecha a tela cheia em vez de sair da página.
    history.pushState({ snTelaCheia: true }, '');
    const voltar = () => fecharRef.current();
    window.addEventListener('popstate', voltar);
    // Saiu da tela cheia do navegador (ex.: gesto do Android): fecha a nossa também.
    let entrou = false;
    const mudou = () => { if (document.fullscreenElement) entrou = true; else if (entrou) fecharRef.current(); };
    document.addEventListener('fullscreenchange', mudou);
    const t = setTimeout(() => setDica(false), 3500);
    return () => {
      document.body.style.overflow = antes;
      window.removeEventListener('popstate', voltar);
      document.removeEventListener('fullscreenchange', mudou);
      clearTimeout(t);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
    };
  }, []);

  // "Sair" desfaz o passo guardado no histórico; o "voltar" do celular então fecha a tela cheia.
  const sair = () => {
    if ((history.state as { snTelaCheia?: boolean } | null)?.snTelaCheia) history.back();
    else fechar();
  };
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') sairRef.current(); };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, []);
  const sairRef = useRef(sair);
  sairRef.current = sair;

  return (
    <div ref={caixa} role="dialog" aria-modal="true" aria-label={`Slides em tela cheia: ${m.norma} ${m.nome}`}
      className="fixed inset-0 z-[200] flex flex-col bg-[#06202a] text-white">
      <div className="flex items-center gap-3 px-3 py-2" style={{ paddingTop: 'max(0.5rem, env(safe-area-inset-top))' }}>
        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-white/80">{m.norma} · {n + 1} de {m.slides.length}</span>
        <button onClick={sair} className="flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-bold text-primary shadow-lg">
          <IconeTelaCheia sair /> Sair
        </button>
      </div>

      <div {...arrastar} className="relative flex flex-1 touch-pan-y overflow-y-auto px-2 pb-2 sm:px-6">
        <div className="m-auto w-full max-w-6xl rounded-2xl bg-white text-text">
          <SlideTela m={m} n={n} foto={foto} />
        </div>
        {dica && (
          <p className="pointer-events-none fixed bottom-24 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/75 px-4 py-2 text-sm font-semibold text-white">
            Arraste para o lado para passar
          </p>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 px-3 py-2" style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}>
        <button onClick={() => ir(-1)} disabled={n === 0} aria-label="Slide anterior"
          className="h-14 w-20 rounded-2xl bg-white/15 text-2xl font-bold disabled:opacity-30">←</button>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/20">
          <div className="h-full rounded-full bg-menta transition-all" style={{ width: `${((n + 1) / m.slides.length) * 100}%` }} />
        </div>
        <button onClick={() => ir(1)} disabled={n >= total - 1} aria-label="Próximo slide"
          className="h-14 w-20 rounded-2xl bg-menta text-2xl font-bold text-primary-escuro disabled:opacity-30">→</button>
      </div>
    </div>
  );
}

// Mesmas cores dos documentos em PDF (apps/api/src/documentos/layout.ts: COR e DEGRADE),
// para slide e documento terem a mesma cara de Safety Nexo.
const COR_DOC = { petroleo: '#0E4A5B', agua: '#13808A', menta: '#34D399' };
const DEGRADE_DOC = `linear-gradient(90deg, ${COR_DOC.petroleo} 0%, ${COR_DOC.agua} 55%, ${COR_DOC.menta} 100%)`;
const FUNDO_CAPA = `radial-gradient(70% 120% at 100% 0%, rgba(52, 211, 153, 0.30), transparent 60%), linear-gradient(120deg, ${COR_DOC.petroleo} 0%, ${COR_DOC.petroleo} 25%, ${COR_DOC.agua} 100%)`;

function SlideTela({ m, n, foto }: { m: Material; n: number; foto?: FotoMaterial }) {
  const s = m.slides[n];
  const total = m.slides.length;
  const tema: NomeIconeSlide = m.icone ?? 'escudo';
  const capa = n === 0;
  const fim = n === total - 1 && /^resumo/i.test(s.titulo);
  // No celular e no tablet o slide cresce com o texto (nada fica cortado). No computador, formato de TV,
  // mas sem overflow escondido: se o texto passar, o slide cresce em vez de cortar.
  const base = 'relative flex w-full flex-col rounded-2xl p-5 sm:p-8 xl:aspect-video xl:p-10';

  if (capa) return (
    <section className={`${base} min-h-[60vh] text-white sm:min-h-[420px]`} style={{ background: FUNDO_CAPA }}>
      <Enfeite claro />
      <div className="relative flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-white/80">
        <span className="rounded-full bg-white/15 px-3 py-1">{m.tipo === 'palestra' ? 'Palestra' : 'Treinamento'}</span>
        <span className="rounded-full bg-menta px-3 py-1 text-primary-escuro">{m.norma}</span>
      </div>
      <div className="relative flex flex-1 flex-col-reverse items-center gap-6 py-6 sm:flex-row sm:gap-10">
        <div className="min-w-0 flex-1">
          <h2 className="break-words text-3xl font-extrabold leading-tight sm:text-4xl xl:text-5xl">{m.nome}</h2>
          <ul className="mt-5 space-y-2 text-base text-white/90 sm:text-lg xl:text-xl">
            {s.pontos.map((p) => (
              <li key={p} className="flex gap-3"><IconeSlide nome="check" className="mt-0.5 h-6 w-6 shrink-0 text-menta" /><span className="min-w-0 break-words">{p}</span></li>
            ))}
          </ul>
        </div>
        {foto ? (
          <div className="w-full shrink-0 sm:w-72 xl:w-96"><FotoSlide foto={foto} claro /></div>
        ) : (
          <div className="relative w-40 shrink-0 sm:w-56 xl:w-72">
            <Trabalhador className="w-full" />
            <div className="absolute -right-3 -top-3 w-16 sm:w-20 xl:w-24"><SeloTema nome={tema} claro className="w-full" /></div>
          </div>
        )}
      </div>
      <Rodape m={m} n={n} claro />
    </section>
  );

  if (fim) return (
    <section className={`${base} min-h-[60vh] border border-border bg-white sm:min-h-[420px]`}>
      <Enfeite />
      <Topo m={m} n={n} s={s} icone="check" />
      <div className="relative flex flex-1 flex-col items-center gap-6 py-5 sm:flex-row">
        <ul className="grid min-w-0 flex-1 gap-3 sm:grid-cols-2">
          {s.pontos.map((p) => (
            <li key={p} className="flex items-start gap-3 rounded-xl border border-success/30 bg-success/5 p-3 text-base sm:text-lg xl:text-xl">
              <IconeSlide nome="check" className="mt-0.5 h-6 w-6 shrink-0 text-success" /><span className="min-w-0 break-words font-medium">{p}</span>
            </li>
          ))}
        </ul>
        <div className={`shrink-0 text-center ${foto ? 'w-full sm:w-64 xl:w-80' : 'w-36 sm:w-44 xl:w-56'}`}>
          {foto ? <FotoSlide foto={foto} /> : <Trabalhador joia className="w-full" />}
          <p className="mt-2 text-sm font-bold text-primary sm:text-base">Ficou alguma dúvida? Pergunte agora.</p>
        </div>
      </div>
      <Rodape m={m} n={n} />
    </section>
  );

  const icone: NomeIconeSlide = s.icone ?? tema;
  // Slide com desenho: não prende no formato de TV, para a legenda das peças nunca ficar cortada.
  if (s.figuras?.length) return (
    <section className={`${base.replace('xl:aspect-video', '')} min-h-[60vh] border border-border bg-white sm:min-h-[420px]`}>
      <Enfeite />
      <Topo m={m} n={n} s={s} icone={icone} semSelo />
      <div className="relative grid flex-1 gap-4 py-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-6">
        <div className={`grid min-w-0 gap-3 ${s.figuras.length > 1 ? 'sm:grid-cols-2' : ''}`}>
          {s.figuras.map((f) => <FiguraTecnica key={f} nome={f} compacta={s.figuras!.length > 1} />)}
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          {s.passos ? (
            <ol className="space-y-2.5">
              {s.pontos.map((p, i) => (
                <li key={p} className="flex items-center gap-3 text-base sm:text-lg">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-menta">{i + 1}</span>
                  <span className="min-w-0 break-words">{p.replace(/^\d+\.\s*/, '')}</span>
                </li>
              ))}
            </ol>
          ) : (
            <ul className="grid gap-2">
              {s.pontos.map((p) => {
                const [rotulo, ...resto] = p.split(': ');
                const temRotulo = resto.length > 0 && rotulo.length <= 14;
                return (
                  <li key={p} className="flex items-start gap-3 rounded-xl bg-background p-3 text-base sm:text-lg">
                    <span className="mt-1.5 h-3 w-3 shrink-0 rounded-full border-[3px] border-success" aria-hidden />
                    <span className="min-w-0 break-words">{temRotulo ? <><strong className="text-primary">{rotulo}:</strong> {resto.join(': ')}</> : p}</span>
                  </li>
                );
              })}
            </ul>
          )}
          {s.alerta && <Alerta texto={s.alerta} />}
          {s.exemplo && <p className="rounded-xl bg-primary p-3 text-base text-white"><strong className="text-menta">No dia a dia: </strong>{s.exemplo}</p>}
          {foto && <FotoSlide foto={foto} />}
        </div>
      </div>
      <Rodape m={m} n={n} />
    </section>
  );

  // Com foto, o slide também não fica preso ao formato de TV, para a foto e o texto caberem sem sobrepor.
  return (
    <section className={`${foto ? base.replace('xl:aspect-video', '') : base} min-h-[60vh] border border-border bg-white sm:min-h-[420px]`}>
      <Enfeite />
      <Topo m={m} n={n} s={s} icone={icone} semSelo={!!foto} />
      <div className={`relative grid flex-1 content-center gap-4 py-5 ${foto?.id.startsWith('biblioteca:') ? 'lg:grid-cols-2 lg:gap-6' : s.exemplo || foto ? 'lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-6' : ''}`}>
        <div className="min-w-0">
          {s.errado ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <Coluna titulo="Faça assim" itens={s.pontos} certo />
              <Coluna titulo="Nunca faça" itens={s.errado} />
            </div>
          ) : s.passos ? (
            <ol className="space-y-2.5">
              {s.pontos.map((p, i) => (
                <li key={p} className="flex items-center gap-3 text-base sm:text-lg xl:text-xl">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-menta sm:h-9 sm:w-9">{i + 1}</span>
                  <span className="min-w-0 break-words">{p.replace(/^\d+\.\s*/, '')}</span>
                </li>
              ))}
            </ol>
          ) : (
            <ul className={`grid gap-2.5 ${s.pontos.length > 3 && !s.exemplo ? 'sm:grid-cols-2' : ''}`}>
              {s.pontos.map((p) => (
                <li key={p} className="flex items-start gap-3 rounded-xl bg-background p-3 text-base sm:text-lg xl:text-xl">
                  <span className="mt-1.5 h-3 w-3 shrink-0 rounded-full border-[3px] border-success" aria-hidden /><span className="min-w-0 break-words">{p}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        {s.alerta && <div className="lg:col-span-2"><Alerta texto={s.alerta} /></div>}
        {(s.exemplo || foto) && (
          <div className="flex min-w-0 flex-col gap-3">
            {foto && <FotoSlide foto={foto} />}
            {s.exemplo && (
              <aside className="relative flex flex-1 flex-col justify-center overflow-hidden rounded-2xl bg-primary p-5 text-white">
                <span className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-menta/20" aria-hidden />
                <p className="relative flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-menta"><IconeSlide nome="lampada" className="h-5 w-5" />No dia a dia</p>
                <p className="relative mt-2 break-words text-base leading-relaxed sm:text-lg">{s.exemplo}</p>
              </aside>
            )}
          </div>
        )}
      </div>
      <Rodape m={m} n={n} />
    </section>
  );
}

// Foto da própria consultoria (obra, máquina ou EPI do cliente), com a legenda que ela escreveu.
function FotoSlide({ foto, claro = false }: { foto: FotoMaterial; claro?: boolean }) {
  return (
    <figure className={`overflow-hidden rounded-2xl border-2 ${claro ? 'border-white/30 bg-white/10' : 'border-border bg-background'}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={foto.imagem} alt={foto.legenda ?? 'Foto do local de trabalho'} className="max-h-[45vh] w-full object-cover" />
      {foto.legenda && <figcaption className={`px-3 py-2 text-sm font-medium ${claro ? 'text-white/90' : 'text-text/80'}`}>{foto.legenda}</figcaption>}
    </figure>
  );
}

// Abaixo do slide: a consultoria coloca, troca ou exclui a foto dela neste slide.
// A foto é reduzida no próprio aparelho antes de subir (fica leve e abre rápido na TV).
function FotoDoSlide({ material, n, foto, mudou }: { material: string; n: number; foto?: FotoMaterial; mudou: () => void }) {
  const [aberto, setAberto] = useState(false);
  const [legenda, setLegenda] = useState('');
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [trabalhando, setTrabalhando] = useState(false);
  const [erro, setErro] = useState('');
  useEffect(() => { setAberto(false); setArquivo(null); setErro(''); setLegenda(foto?.legenda ?? ''); }, [n, foto]);

  const enviar = async () => {
    if (!arquivo) { setErro('Escolha a foto.'); return; }
    setTrabalhando(true); setErro('');
    try {
      await fotosMaterial.salvar(material, n, await reduzirFoto(arquivo), legenda);
      mudou();
      setAberto(false);
    } catch (e) { setErro((e as Error).message); } finally { setTrabalhando(false); }
  };
  const excluir = async () => {
    if (!window.confirm('Excluir a foto deste slide? O desenho e o texto continuam.')) return;
    setTrabalhando(true); setErro('');
    try { await fotosMaterial.excluir(material, n); mudou(); } catch (e) { setErro((e as Error).message); } finally { setTrabalhando(false); }
  };

  return (
    <div className="rounded-card border border-dashed border-border bg-white p-3 text-sm print:hidden">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold text-primary">Foto da sua consultoria neste slide</span>
        <span className="text-text/60">{foto ? '(aparece só para a sua consultoria)' : 'Ex.: a obra, a máquina ou o EPI do cliente.'}</span>
        <div className="ml-auto flex gap-2">
          <button onClick={() => setAberto((x) => !x)} disabled={trabalhando} className="rounded-card border border-border px-3 py-2 font-semibold text-primary">{foto ? 'Trocar foto' : 'Colocar foto'}</button>
          {foto && <button onClick={excluir} disabled={trabalhando} className="rounded-card border border-danger/40 px-3 py-2 font-semibold text-danger">Excluir foto</button>}
        </div>
      </div>
      {aberto && (
        <div className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
          <label className="grid gap-1"><span className="text-text/70">Foto (JPG ou PNG)</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setArquivo(e.target.files?.[0] ?? null)} className="text-sm" />
          </label>
          <label className="grid gap-1"><span className="text-text/70">Legenda (opcional)</span>
            <input value={legenda} onChange={(e) => setLegenda(e.target.value)} maxLength={140} placeholder="Ex.: Andaime da obra Centro, montado certo" className="rounded-card border border-border px-3 py-2" />
          </label>
          <button onClick={enviar} disabled={trabalhando} className="rounded-card bg-primary px-4 py-2 font-semibold text-white disabled:opacity-50">{trabalhando ? 'Enviando...' : 'Salvar foto'}</button>
          <p className="text-xs text-text/60 sm:col-span-3">Use foto do jeito certo de fazer. Foto de situação de risco só como exemplo do que não fazer, e diga isso na legenda. Evite mostrar o rosto de trabalhadores sem autorização.</p>
        </div>
      )}
      {erro && <p className="mt-2 text-danger">{erro}</p>}
    </div>
  );
}

async function reduzirFoto(arquivo: File): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(arquivo);
    const escala = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * escala); c.height = Math.round(bmp.height * escala);
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/jpeg', 0.85));
    return blob ?? arquivo;
  } catch {
    return arquivo;
  }
}

function Alerta({ texto }: { texto: string }) {
  return (
    <p className="flex items-start gap-3 rounded-xl border-2 border-warning bg-warning/10 p-3 text-base font-medium sm:text-lg">
      <IconeSlide nome="alerta" className="mt-0.5 h-6 w-6 shrink-0 text-warning" /><span className="min-w-0 break-words"><strong>Atenção:</strong> {texto}</span>
    </p>
  );
}

// Ficha do treinamento: o que a norma pede, o que é orientação, e o apoio para quem vai ministrar.
function FichaTreinamento({ m }: { m: Material }) {
  const f = m.ficha!;
  const linhas: [string, string][] = [
    ['Norma e itens', f.base],
    ['Tipo', f.categoria === 'obrigatorio' ? 'Obrigatório por norma' : 'Capacitação complementar (o assunto vem da norma, mas ela não fixa um curso com esse nome)'],
    ['Objetivo', f.objetivo],
    ['Público', m.publico],
    ['Requisitos para participar', f.requisitos],
    ['Carga horária', m.cargaHoraria],
    ['Reciclagem', f.reciclagem],
    ['Quem pode ministrar', f.instrutor],
    ['Parte prática', f.pratica],
    ['Avaliação e comprovação', f.avaliacao],
  ];
  const grupo = (titulo: string, itens: string[]) => (
    <div className="break-inside-avoid">
      <h3 className="font-semibold text-primary">{titulo}</h3>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">{itens.map((i) => <li key={i}>{i}</li>)}</ul>
    </div>
  );
  return (
    <div className="space-y-4">
      <dl className="divide-y divide-border rounded-card border border-border bg-white">
        {linhas.map(([k, v]) => (
          <div key={k} className="grid gap-1 p-4 sm:grid-cols-[14rem_minmax(0,1fr)] sm:gap-4">
            <dt className="text-sm font-semibold text-text/70">{k}</dt><dd className="min-w-0 break-words text-sm">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-4 rounded-card border border-border bg-white p-5 md:grid-cols-3">
        {grupo('Perguntas para a turma', f.perguntas)}
        {grupo('Demonstrações práticas', f.demonstracoes)}
        {grupo('Situações para discutir', f.situacoes)}
      </div>
      <p className="text-xs text-text/50">Conteúdo programático: são os títulos dos slides, na aba Roteiro do instrutor. Quando a norma não fixa um requisito, a ficha diz isso e traz só a orientação.</p>
    </div>
  );
}

function Topo({ m, n, s, icone, semSelo = false }: { m: Material; n: number; s: Material['slides'][number]; icone: NomeIconeSlide; semSelo?: boolean }) {
  return (
    <div className="relative flex items-center gap-3 sm:gap-4 sm:pr-28 xl:pr-36">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-lg font-extrabold text-menta shadow-md sm:h-14 sm:w-14 sm:text-xl xl:h-16 xl:w-16 xl:text-2xl">
        {String(n + 1).padStart(2, '0')}
      </span>
      <div className="min-w-0">
        <p className="text-xs font-bold uppercase tracking-widest" style={{ color: COR_DOC.agua }}>{m.norma} · {m.nome}</p>
        <h2 className="break-words text-xl font-bold leading-tight text-primary sm:text-3xl xl:text-4xl">{s.titulo}</h2>
        <span className="mt-2 block h-1 w-16 rounded-full sm:w-20" style={{ background: DEGRADE_DOC }} aria-hidden />
      </div>
      {icone !== 'check' && !semSelo && <div className="absolute -right-2 -top-2 hidden w-24 sm:block xl:w-32"><SeloTema nome={icone} className="w-full" /></div>}
    </div>
  );
}

function Coluna({ titulo, itens, certo = false }: { titulo: string; itens: string[]; certo?: boolean }) {
  return (
    <div className={`rounded-2xl border-2 p-4 ${certo ? 'border-success/40 bg-success/5' : 'border-danger/30 bg-danger/5'}`}>
      <p className={`flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider ${certo ? 'text-success' : 'text-danger'}`}>
        <IconeSlide nome={certo ? 'check' : 'proibido'} className="h-6 w-6" />{titulo}
      </p>
      <ul className="mt-3 space-y-2 text-base sm:text-lg">
        {itens.map((t) => (
          <li key={t} className="flex gap-2"><span className={`font-bold ${certo ? 'text-success' : 'text-danger'}`} aria-hidden>{certo ? '✓' : '✕'}</span><span className="min-w-0 break-words">{t}</span></li>
        ))}
      </ul>
    </div>
  );
}

function Rodape({ m, n, claro = false }: { m: Material; n: number; claro?: boolean }) {
  const total = m.slides.length;
  return (
    <div className="relative flex items-center gap-3 pt-2">
      <span className={`text-xs font-bold ${claro ? 'text-white/80' : 'text-primary'}`}>Safety Nexo</span>
      <div className={`h-1.5 flex-1 overflow-hidden rounded-full ${claro ? 'bg-white/20' : 'bg-border'}`}>
        <div className="h-full rounded-full" style={{ width: `${((n + 1) / total) * 100}%`, background: DEGRADE_DOC }} />
      </div>
      <span className={`text-xs ${claro ? 'text-white/70' : 'text-text/50'}`}>{n + 1}/{total}</span>
    </div>
  );
}

// Formas de fundo (círculos menta e pêssego). Ficam numa camada recortada para não empurrar nem cortar o texto.
function Enfeite({ claro = false }: { claro?: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl" aria-hidden>
      <span className={`absolute -right-16 -top-16 h-48 w-48 rounded-full ${claro ? 'bg-white/5' : 'bg-success/5'}`} />
      <span className={`absolute -bottom-20 -left-10 h-40 w-40 rounded-full ${claro ? 'bg-menta/10' : 'bg-warning/5'}`} />
      {!claro && <span className="absolute left-0 right-0 top-0 h-1.5" style={{ background: DEGRADE_DOC }} />}
    </div>
  );
}

function Lista({ previa }: { previa: boolean }) {
  const [busca, setBusca] = useState('');
  const [norma, setNorma] = useState('');
  const [tipo, setTipo] = useState<'' | 'obrigatorio' | 'complementar'>('');
  const [publico, setPublico] = useState('');
  const normas = [...new Set(MATERIAIS.map((m) => m.norma))];
  const termo = semAcento(busca.trim());
  const lista = MATERIAIS.filter((m) =>
    (!norma || m.norma === norma)
    && (!tipo || (m.ficha?.categoria ?? 'obrigatorio') === tipo)
    && (!publico || publicosDo(m.codigo).includes(publico as Publico))
    && (!termo || semAcento(`${m.norma} ${m.nome} ${m.publico}`).includes(termo)));
  const filtrando = !!(busca || norma || tipo || publico);
  const caixa = 'mt-1 block w-full rounded-card border border-border bg-background px-3 py-2 text-sm font-normal min-h-[44px]';
  return (
    <main className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6">
      <div>
        <Link href="/" className="inline-flex min-h-[44px] items-center text-sm font-semibold text-primary">← Voltar</Link>
        <h1 className="mt-2 text-2xl font-semibold text-primary">Slides para aplicar</h1>
        <p className="text-sm text-text/60">Slides para apresentar no celular ou na TV, roteiro do instrutor e prova com gabarito. Depois de abrir esta tela uma vez com internet, ela funciona sem sinal no campo.</p>
      </div>
      <div className="grid gap-3 rounded-card border border-border bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-sm font-semibold text-primary">Buscar pelo nome
          <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Ex.: altura, solda, caldeira" className={caixa} />
        </label>
        <label className="text-sm font-semibold text-primary">Norma
          <select value={norma} onChange={(e) => setNorma(e.target.value)} className={caixa}>
            <option value="">Todas</option>
            {normas.map((n) => <option key={n} value={n}>{n === 'Complementar' ? 'Complementares (várias NRs)' : n}</option>)}
          </select>
        </label>
        <label className="text-sm font-semibold text-primary">Tipo
          <select value={tipo} onChange={(e) => setTipo(e.target.value as typeof tipo)} className={caixa}>
            <option value="">Todos</option>
            <option value="obrigatorio">Obrigatório por norma</option>
            <option value="complementar">Complementar</option>
          </select>
        </label>
        <label className="text-sm font-semibold text-primary">Público
          <select value={publico} onChange={(e) => setPublico(e.target.value)} className={caixa}>
            <option value="">Todos</option>
            {PUBLICOS.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </label>
        <p className="text-sm text-text/60 sm:col-span-2 lg:col-span-4">
          {lista.length === MATERIAIS.length ? `${MATERIAIS.length} treinamentos na biblioteca.` : `${lista.length} de ${MATERIAIS.length} treinamentos.`}
          {filtrando && <button type="button" onClick={() => { setBusca(''); setNorma(''); setTipo(''); setPublico(''); }} className="ml-2 min-h-[44px] font-semibold text-primary underline">Limpar filtros</button>}
        </p>
      </div>
      {previa && <PendentesDaBiblioteca />}
      {lista.length === 0 && <p className="rounded-card border border-dashed border-border p-6 text-center text-sm text-text/60">Nenhum treinamento com esses filtros. Tente outra palavra ou limpe os filtros.</p>}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {lista.map((m) => (
          <li key={m.codigo}>
            <a href={`/material#${m.codigo}`} className="flex h-full flex-col rounded-card border border-border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40">
              <span className="flex flex-wrap items-center gap-2 text-sm font-bold text-success"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-menta"><IconeSlide nome={m.icone ?? 'escudo'} className="h-5 w-5" /></span>{m.norma}{m.tipo === 'palestra' && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">Palestra</span>}{m.ficha?.categoria === 'complementar' && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">Complementar</span>}</span>
              <span className="mt-1 text-lg font-semibold text-primary">{m.nome}</span>
              <span className="mt-2 flex-1 text-sm text-text/60">{m.slides.length} slides · prova com {m.prova.length} questões{m.slides.some((s) => s.figuras) ? ' · com desenhos identificados' : ''}</span>
              <span className="mt-2 text-xs text-text/50">{publicosDo(m.codigo).join(' · ')}</span>
              <span className="mt-3 text-sm font-semibold text-primary">Abrir →</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="text-xs text-text/50">Obrigatório: a NR pede o treinamento. Complementar: o assunto vem das normas, mas nenhuma fixa um curso com esse nome. Palestra: a NR pede que o trabalhador seja informado, sem carga fixa. Todo material é uma base: revise e adapte à empresa antes de aplicar.</p>
    </main>
  );
}

// Imagem da biblioteca no mesmo formato da foto da consultoria, para o slide mostrar sem mudar o desenho da tela.
function comoFoto(i: ImagemBiblioteca, n: number): FotoMaterial {
  return { id: `biblioteca:${i.id}`, slide: n, legenda: i.legenda, imagem: i.imagem };
}

// Prévia para aprovar imagens novas da biblioteca: o slide como está hoje e o mesmo slide com a imagem proposta.
// Nada muda para os clientes enquanto a imagem não for aprovada.
function PreviaImagens({ m, n, foto, irPara, mudou }: { m: Material; n: number; foto?: FotoMaterial; irPara: (n: number) => void; mudou: () => void }) {
  const [pendentes, setPendentes] = useState<ImagemBiblioteca[]>([]);
  const [erro, setErro] = useState('');
  const [trabalhando, setTrabalhando] = useState(false);
  const carregar = useCallback(() => {
    bibliotecaImagens.revisao(m.codigo).then(setPendentes).catch((e) => setErro((e as Error).message));
  }, [m.codigo]);
  useEffect(() => { carregar(); }, [carregar]);
  const doSlide = pendentes.filter((i) => i.slide === n + 1);
  const slides = [...new Set(pendentes.map((i) => i.slide))].sort((a, b) => a - b);

  async function acao(f: () => Promise<unknown>) {
    setTrabalhando(true); setErro('');
    try { await f(); carregar(); mudou(); } catch (e) { setErro((e as Error).message); } finally { setTrabalhando(false); }
  }

  return (
    <section className="space-y-3 rounded-card border-2 border-dashed border-warning/60 bg-warning/5 p-4 print:hidden">
      <p className="text-sm font-bold text-primary">Prévia de imagens novas (só você vê)</p>
      {erro && <p className="text-sm font-semibold text-danger">{erro}</p>}
      {slides.length === 0
        ? <p className="text-sm text-text/70">Nenhuma imagem deste treinamento esperando revisão. Importe o ZIP na lista de treinamentos.</p>
        : (
          <div className="flex flex-wrap gap-2 text-sm">
            {slides.map((sl) => (
              <button key={sl} onClick={() => irPara(sl - 1)} className={`rounded-card border px-3 py-2 font-semibold ${sl - 1 === n ? 'border-primary bg-primary text-white' : 'border-border bg-white text-primary'}`}>
                Slide {sl} ({pendentes.filter((i) => i.slide === sl).length})
              </button>
            ))}
          </div>
        )}
      {doSlide.map((img) => (
        <div key={img.id} className="space-y-3 rounded-card bg-white/60 p-2">
          <div className="grid gap-5">
            <div><p className="mb-1 text-xs font-bold uppercase tracking-wider text-text/60">Como está hoje</p><SlideTela m={m} n={n} foto={foto} /></div>
            <div><p className="mb-1 text-xs font-bold uppercase tracking-wider text-success">Proposta com a imagem nova ({img.nomeOriginal})</p><SlideTela m={m} n={n} foto={comoFoto(img, n)} /></div>
          </div>
          <p className="text-xs text-text/60">Antes de aprovar, confira pela norma: EPI certo e bem colocado, máquina com proteção, sinalização, postura. Sem texto inventado, marca de empresa ou rosto de pessoa real. A foto própria da consultoria, quando existe, continua valendo na frente.</p>
          <div className="flex flex-wrap gap-2 text-sm">
            <button disabled={trabalhando} onClick={() => acao(() => bibliotecaImagens.aprovar(img.id))} className="rounded-card bg-success px-4 py-2 font-semibold text-white disabled:opacity-50">Aprovar e usar neste slide</button>
            <button disabled={trabalhando} onClick={() => acao(() => bibliotecaImagens.recusar(img.id))} className="rounded-card border border-border bg-white px-4 py-2 font-semibold">Recusar</button>
            <button disabled={trabalhando} onClick={() => { if (window.confirm('Excluir esta imagem de vez?')) acao(() => bibliotecaImagens.excluir(img.id)); }} className="rounded-card border border-danger/40 bg-white px-4 py-2 font-semibold text-danger">Excluir</button>
            <label className="flex items-center gap-2">Mudar para o slide
              <select disabled={trabalhando} value={img.slide} onChange={(e) => acao(() => bibliotecaImagens.mudarSlide(img.id, m.codigo, Number(e.target.value)))} className="rounded-card border border-border bg-white px-2 py-1.5">
                {m.slides.map((s, i) => <option key={i} value={i + 1}>{i + 1}: {s.titulo}</option>)}
              </select>
            </label>
          </div>
        </div>
      ))}
    </section>
  );
}

// Na lista de treinamentos (só o ADM, com ?previa=imagens): importar o ZIP e ver o que espera revisão.
function PendentesDaBiblioteca() {
  const [resumo, setResumo] = useState<{ material: string; situacao: string; total: number }[]>([]);
  const carregar = useCallback(() => { bibliotecaImagens.resumo().then(setResumo).catch(() => setResumo([])); }, []);
  useEffect(() => { carregar(); }, [carregar]);
  const porMaterial = (situacao: string) => resumo.filter((r) => r.situacao === situacao);
  const emRevisao = porMaterial('em-revisao');
  const aprovadas = porMaterial('aprovada').reduce((t, r) => t + r.total, 0);
  return (
    <div className="space-y-3 rounded-card border-2 border-dashed border-warning/60 bg-warning/5 p-4 text-sm">
      <p className="font-bold text-primary">Imagens da biblioteca (só você vê) · {aprovadas} aprovadas em uso</p>
      <ImportarImagensZip importou={carregar} />
      {emRevisao.length > 0 && (
        <div>
          <p className="font-semibold text-primary">Esperando revisão</p>
          <ul className="mt-1 space-y-1">
            {emRevisao.map((r) => {
              const mat = MATERIAIS.find((x) => x.codigo === r.material);
              return <li key={r.material}><a className="font-semibold text-primary underline" href={`/material?previa=imagens#${r.material}`}>{mat ? `${mat.norma} · ${mat.nome}` : r.material}</a>: {r.total} {r.total === 1 ? 'imagem' : 'imagens'}</li>;
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
