'use client';

import Link from 'next/link';
import { MeuDia } from '@/components/MeuDia';
import { useCallback, useEffect, useState } from 'react';
import { Landing } from '@/components/Landing';
import { CampoAjuda } from '@/components/CampoAjuda';
import { BotaoEmpresaExemplo } from '@/components/EmpresaExemplo';
import { ABRIR_AJUDA } from '@/components/AjudaDaTela';
import { Icone, NomeIcone } from '@/components/Icone';
import { CardNumero, classeCard } from '@/components/ui';
import { PassoTour, Tour, useTourPrimeiraVez } from '@/components/Tour';
import { buscarEmissoes, carregarPainel, conta, Emissoes, Empresa, NumerosPainel, Painel, PainelSsma, ssma } from '@/lib/api';
import { aoMudarFoco, empresasDaConta, escolherFoco, salvarFoco } from '@/lib/empresaFoco';
import { ehEmpresa, lerToken, lerUsuario } from '@/lib/sessao';
import { resolverEm } from '@/lib/menu';
import { agruparPendencias, IdCategoria } from '@/lib/rotinaCategorias';

const passosTour: PassoTour[] = [
  { alvo: 'empresa', titulo: 'Escolha a empresa', texto: 'Cada empresa tem seus dados e documentos. Troque aqui para ver outra. Todos os módulos ficam no menu da esquerda.' },
  { alvo: 'hoje', titulo: 'Minha rotina de hoje', texto: 'Aqui aparece o que falta para os documentos ficarem completos e o que está vencendo.' },
  { alvo: 'saude', titulo: 'Cadastro completo', texto: 'Mostra quanto da empresa já está preenchido. A meta é 100%.' },
  { alvo: 'gerar', titulo: 'Gere o documento', texto: 'Com os dados completos, o PGR sai em PDF com a logo da empresa.' },
  { alvo: 'ajuda', titulo: 'Ajuda sempre à mão', texto: 'Toda tela tem o botão "Como usar esta tela?" no alto (no celular, o "Ajuda" na barra de cima). O "?" do lado de cada campo explica o que preencher. Tudo junto fica na Central de ajuda, no fim do menu.' },
];


const tonsPorNivel = {
  vencido: { ponto: 'bg-danger', selo: 'bg-danger/10 text-danger', rotulo: 'Vencido' },
  pendente: { ponto: 'bg-warning', selo: 'bg-warning/15 text-[#c2410c]', rotulo: 'Pendente' },
  'em-dia': { ponto: 'bg-success', selo: 'bg-success/10 text-success', rotulo: 'Em dia' },
} as const;


// Endereço principal: quem não entrou vê a página de apresentação; quem entrou vê o painel.
export default function Home() {
  const [logado, setLogado] = useState<boolean | null>(null);
  useEffect(() => setLogado(!!lerToken()), []);
  if (logado === null) return null;
  return logado ? <PainelInicial /> : <Landing />;
}

function PainelInicial() {
  const [empresas, setEmpresas] = useState<Empresa[] | null>(null);
  const [empresaId, setEmpresaId] = useState<string>('');
  const [painel, setPainel] = useState<Painel | null>(null);
  const [emissoes, setEmissoes] = useState<Emissoes | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const tour = useTourPrimeiraVez();
  const [empresaCliente, setEmpresaCliente] = useState(false);
  const [nome, setNome] = useState('');

  const carregarEmpresas = useCallback((recarregar = false) => {
    setErro(null);
    // A visão geral abre uma empresa específica pelo endereço (?empresa=...).
    const pedida = new URLSearchParams(window.location.search).get('empresa') ?? lerUsuario()?.empresaId;
    empresasDaConta(recarregar)
      .then((lista) => {
        setEmpresas(lista);
        const id = escolherFoco(lista, pedida);
        setEmpresaId(id);
        if (id) salvarFoco(id);
      })
      .catch((e: Error) => setErro(e.message));
  }, []);

  useEffect(() => {
    setEmpresaCliente(ehEmpresa());
    setNome((lerUsuario()?.nome ?? '').split(' ')[0]);
    carregarEmpresas();
    return aoMudarFoco(setEmpresaId);
  }, [carregarEmpresas]);

  useEffect(() => {
    if (!empresaId) return;
    setPainel(null);
    setEmissoes(null);
    carregarPainel(empresaId)
      .then(setPainel)
      .catch((e: Error) => setErro(e.message));
    buscarEmissoes(empresaId).then(setEmissoes).catch(() => undefined);
  }, [empresaId]);

  const base = `/empresas/${empresaId}`;
  const semEmpresa = empresas !== null && empresas.length === 0;
  const percentual = painel?.percentual ?? 0;
  const saudacao = (() => {
    const h = new Date().getHours();
    return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  })();

  return (
    <main className="mx-auto max-w-6xl p-4 md:p-8">
      <div data-tour="ajuda" className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-text/60">
          {saudacao}
          {nome ? `, ${nome}` : ''}! Que bom te ver por aqui.
        </p>
        <div className="flex gap-2">
          <button type="button" onClick={() => window.dispatchEvent(new Event(ABRIR_AJUDA))} className="flex items-center gap-1.5 rounded-full border border-border bg-white px-3.5 py-1.5 text-sm font-medium text-text/80 shadow-sm hover:border-primary hover:text-primary">
            <Icone nome="interrogacao" className="h-4 w-4" /> Como usar?
          </button>
          <button type="button" onClick={tour.abrir} className="rounded-full border border-border bg-white px-3.5 py-1.5 text-sm font-medium text-text/80 shadow-sm hover:border-primary hover:text-primary">
            Rever o tour
          </button>
        </div>
      </div>

      {erro && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-danger/30 bg-white p-4 shadow-sm">
          <div>
            <p className="font-semibold text-danger">Não consegui carregar os dados.</p>
            <p className="text-sm text-text/60">
              O servidor pode estar acordando depois de um tempo parado. Isso leva até 1 minuto. ({erro})
            </p>
          </div>
          <button type="button" onClick={() => carregarEmpresas(true)} className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:opacity-90">
            Tentar de novo
          </button>
        </div>
      )}

      {!semEmpresa && <BotoesDoCampo base={empresaId ? base : ''} cliente={empresaCliente} />}
      {/* Empresa recém-cadastrada, sem ninguém ainda: o "Meu dia" (DDS, PT, EPI) só confunde. Primeiro vem a "Minha rotina de hoje". */}
      {!semEmpresa && empresaId && !empresaCliente && (painel?.numeros?.colaboradores ?? 0) > 0 && <MeuDia empresaId={empresaId} />}

      {semEmpresa ? (
        <BoasVindas cliente={empresaCliente} />
      ) : (
        <>
          <EmpresaEmFoco painel={painel} carregando={!empresas} empresaId={empresaId} base={base} percentual={percentual} />

          {painel?.numeros && empresaId && <NumerosDoTopo n={painel.numeros} base={base} cliente={empresaCliente} />}

          <section className="mt-6 grid gap-6 lg:grid-cols-3">
            <RotinaDeHoje painel={painel} empresaId={empresaId} cliente={empresaCliente} />
            <Vencimentos painel={painel} empresaId={empresaId} cliente={empresaCliente} />
          </section>

          {/* No celular os gráficos ficam guardados atrás de "Ver mais", para o painel não ficar comprido. */}
          {empresaId && <VerMais>
            <Indicadores empresaId={empresaId} />
            <ResumoEmissoes dados={emissoes} empresaId={empresaId} />
          </VerMais>}

        </>
      )}

      {tour.aberto && !semEmpresa && <Tour passos={passosTour} onFechar={tour.fechar} />}
    </main>
  );
}

// Cabeçalho da empresa em foco: nome e atalhos à esquerda, gráfico do cadastro à direita.
// No celular o gráfico vira uma faixa fina embaixo, para o cartão não ficar alto.
function EmpresaEmFoco({ painel, carregando, empresaId, base, percentual }: { painel: Painel | null; carregando: boolean; empresaId: string; base: string; percentual: number }) {
  const cnpj = painel?.empresa.cnpj;
  return (
    <section className="fundo-destaque relative overflow-hidden rounded-3xl p-4 text-white shadow-lg shadow-primary/20 sm:p-5 md:px-7 md:py-6">
      <div className="relative grid items-center gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-6">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-white/70 sm:text-sm">Empresa em foco</p>
          <h1 className="mt-1 break-words text-lg font-bold leading-snug sm:text-2xl md:text-3xl">{painel?.empresa.razaoSocial ?? (carregando ? 'Carregando…' : 'Carregando empresa…')}</h1>
          {cnpj && <p className="mt-0.5 text-xs text-white/65 sm:text-sm">CNPJ {cnpj}</p>}
          <p className="mt-2 max-w-2xl text-sm text-white/80 sm:text-base">
            {painel
              ? percentual === 100
                ? 'Tudo preenchido. Os documentos já podem sair em PDF.'
                : `Você completou ${percentual}% do cadastro desta empresa. Veja abaixo o que falta.`
              : 'Buscando os dados da empresa…'}
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-3">
            <Link href={empresaId ? '/emitir' : '/empresas/nova'} data-tour="gerar" className="flex items-center justify-center rounded-xl bg-white px-3 py-2.5 text-center text-sm font-semibold text-primary shadow-sm transition hover:bg-menta sm:px-5 sm:py-2.5 sm:text-base">
              Emitir documento
            </Link>
            {empresaId && (
              <Link href={base} className="flex items-center justify-center rounded-xl border border-white/40 px-3 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-white/10 sm:px-5 sm:py-2.5 sm:text-base">
                <span className="sm:hidden">Ver cadastro</span><span className="hidden sm:inline">Abrir cadastro da empresa</span>
              </Link>
            )}
            {painel && percentual < 100 && (
              <a href="#hoje" className="hidden items-center justify-center rounded-xl px-3 py-2.5 text-sm font-semibold text-menta underline-offset-4 hover:underline sm:flex">
                Ver o que falta
              </a>
            )}
          </div>
        </div>
        <div data-tour="saude" className="flex items-center gap-3 rounded-2xl bg-white/10 p-3 ring-1 ring-white/15 backdrop-blur sm:flex-col sm:gap-2 sm:px-6 sm:py-4 sm:text-center">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full sm:h-28 sm:w-28" style={{ background: `conic-gradient(#6CF0C2 ${percentual}%, rgba(255,255,255,0.18) 0)` }}
            role="img" aria-label={`Cadastro ${percentual}% completo`}>
            <div className="flex h-[50px] w-[50px] items-center justify-center rounded-full bg-primary sm:h-[88px] sm:w-[88px]">
              <span className="text-base font-bold sm:text-2xl">{percentual}%</span>
            </div>
          </div>
          <div>
            <p className="font-semibold">
              Cadastro completo
              <CampoAjuda
                alinhar="direita"
                titulo="Cadastro completo"
                ajuda={{
                  oQueE: 'Percentual dos itens já preenchidos: dados da empresa, GHEs, riscos, colaboradores e PGR em dia.',
                  exemplo: '80% quer dizer que falta um dos cinco itens. Veja qual em "Minha rotina de hoje".',
                }}
              />
            </p>
            <p className="text-sm text-white/70">Meta: 100%</p>
          </div>
        </div>
      </div>
    </section>
  );
}

// "Minha rotina de hoje" em grupos que abrem e fecham, cada um com a quantidade.
// Os itens e o botão "Resolver" são os mesmos de antes; só ficaram separados por assunto.
// As mudanças nas NRs ficam fechadas e mostram no máximo 3, para não tomar o lugar do resto.
const MAX_NORMAS = 3;
function RotinaDeHoje({ painel, empresaId, cliente }: { painel: Painel | null; empresaId: string; cliente: boolean }) {
  const grupos = agruparPendencias(painel?.pendencias ?? []);
  const comItens = grupos.filter((g) => g.itens.length > 0);
  const vazios = grupos.filter((g) => g.itens.length === 0);
  // Abre sozinho o primeiro grupo com itens (menos as normas). Quem abre ou fecha decide dali em diante.
  const [abertos, setAbertos] = useState<Set<IdCategoria> | null>(null);
  const [todasNormas, setTodasNormas] = useState(false);
  useEffect(() => { setAbertos(null); setTodasNormas(false); }, [empresaId]);
  const primeiro = comItens.find((g) => g.id !== 'normas')?.id;
  const estaAberto = (id: IdCategoria) => (abertos ? abertos.has(id) : id === primeiro);
  const trocar = (id: IdCategoria) => setAbertos((atual) => {
    const n = new Set(atual ?? (primeiro ? [primeiro] : []));
    if (n.has(id)) n.delete(id); else n.add(id);
    return n;
  });
  const total = painel?.pendencias.length ?? 0;

  return (
    <div id="hoje" data-tour="hoje" className="scroll-mt-20 rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6 lg:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icone nome="lista" className="h-4 w-4" /></span>
          Minha rotina de hoje
        </h2>
        {painel && total > 0 && <span className="text-sm text-text/60">{total} {total === 1 ? 'pendência' : 'pendências'}</span>}
      </div>
      {!painel && <Esqueleto linhas={3} />}
      {painel && total === 0 && (
        <p className="mt-4 rounded-xl bg-success/10 px-4 py-3 text-success">Tudo em dia nesta empresa. 🎉</p>
      )}
      {painel && total > 0 && (
        <div className="mt-4 space-y-2">
          {comItens.map((g) => {
            const aberto = estaAberto(g.id);
            const urgente = g.id === 'prioritarias';
            const itens = g.id === 'normas' && !todasNormas ? g.itens.slice(0, MAX_NORMAS) : g.itens;
            return (
              <div key={g.id} className={`overflow-hidden rounded-xl border ${urgente ? 'border-danger/30' : 'border-border'}`}>
                <button type="button" onClick={() => trocar(g.id)} aria-expanded={aberto}
                  className={`flex min-h-[52px] w-full items-center gap-3 px-3 py-2.5 text-left transition sm:px-4 ${urgente ? 'bg-danger/5 hover:bg-danger/10' : 'bg-background/60 hover:bg-background'}`}>
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${urgente ? 'bg-danger/10 text-danger' : 'bg-primary/10 text-primary'}`}><Icone nome={g.icone} className="h-4 w-4" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold leading-tight">{g.nome}</span>
                    <span className="block text-xs text-text/55">{g.explica}</span>
                  </span>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-sm font-bold ${urgente ? 'bg-danger text-white' : 'bg-primary/10 text-primary'}`}>{g.itens.length}</span>
                  <span className={`shrink-0 text-text/40 transition ${aberto ? 'rotate-180' : ''}`} aria-hidden>▾</span>
                </button>
                {aberto && (
                  <ul className="divide-y divide-border px-3 sm:px-4">
                    {itens.map((pendencia) => {
                      const tom = tonsPorNivel[pendencia.nivel];
                      const resolver = resolverEm(pendencia.rota, empresaId, cliente);
                      return (
                        <li key={pendencia.titulo} className="flex flex-wrap items-center gap-3 py-3 sm:flex-nowrap">
                          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${tom.ponto}`} />
                          <div className="min-w-0 flex-1 basis-[70%] sm:basis-auto">
                            <p className="font-medium">{pendencia.titulo}</p>
                            <p className="text-sm text-text/60">{pendencia.detalhe}</p>
                          </div>
                          <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${tom.selo}`}>{tom.rotulo}</span>
                          {resolver && (
                            <Link href={resolver} className="shrink-0 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary/90">
                              Resolver
                            </Link>
                          )}
                        </li>
                      );
                    })}
                    {g.id === 'normas' && g.itens.length > MAX_NORMAS && (
                      <li className="py-2.5 text-sm">
                        <button type="button" onClick={() => setTodasNormas((t) => !t)} className="font-semibold text-primary hover:underline">
                          {todasNormas ? 'Mostrar menos' : `Ver todas as ${g.itens.length} mudanças`}
                        </button>
                      </li>
                    )}
                  </ul>
                )}
              </div>
            );
          })}
          {vazios.length > 0 && (
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 text-xs text-text/55">
              <span className="font-semibold text-success">Em dia:</span>
              {vazios.map((g) => <span key={g.id} className="rounded-full bg-success/10 px-2 py-0.5 text-success">{g.nome}</span>)}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

// Vencimentos dos documentos emitidos. Regra de sempre: venceu = vermelho; até 30 dias = laranja; depois disso = em dia.
function situacaoVencimento(dias: number) {
  if (dias < 0) return { tipo: 'vencido' as const, texto: `Venceu há ${-dias} dia${dias === -1 ? '' : 's'}`, borda: 'border-l-danger', selo: 'bg-danger/10 text-danger' };
  if (dias <= 30) return { tipo: 'proximo' as const, texto: dias === 0 ? 'Vence hoje' : `Vence em ${dias} dia${dias === 1 ? '' : 's'}`, borda: 'border-l-warning', selo: 'bg-warning/15 text-[#c2410c]' };
  return { tipo: 'regular' as const, texto: 'Em dia', borda: 'border-l-success', selo: 'bg-success/10 text-success' };
}

function Vencimentos({ painel, empresaId, cliente }: { painel: Painel | null; empresaId: string; cliente: boolean }) {
  const lista = painel?.vencimentos ?? [];
  const sit = lista.map((v) => ({ v, s: situacaoVencimento(v.dias) }));
  const conta = (t: 'vencido' | 'proximo' | 'regular') => sit.filter((x) => x.s.tipo === t).length;
  return (
    <div id="vencimentos" className="scroll-mt-20 rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-warning/15 text-[#c2410c]"><Icone nome="calendario" className="h-4 w-4" /></span>
        Vencimentos
      </h2>
      {!painel && <Esqueleto linhas={2} />}
      {painel && lista.length === 0 && (
        <div className="mt-4 rounded-xl bg-background px-4 py-4 text-sm">
          <p className="font-semibold text-primary">Nenhum documento com validade por aqui ainda.</p>
          <p className="mt-1 text-text/65">Quando você emitir o PGR, o PCMSO ou outro documento com prazo, a data de vencimento aparece aqui. O sistema avisa 30 dias antes na sua rotina.</p>
          {!cliente && empresaId && (
            <div className="mt-3 flex flex-wrap gap-2">
              <Link href="/emitir" className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary/90">Emitir documento</Link>
              <Link href={`/empresas/${empresaId}/importar-pdf`} className="rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-semibold text-primary hover:border-primary">Trazer PGR antigo</Link>
            </div>
          )}
          <p className="mt-3 text-xs text-text/55">ASO, treinamentos e EPI têm prazos próprios: eles aparecem em &quot;Minha rotina de hoje&quot;.</p>
        </div>
      )}
      {lista.length > 0 && (
        <>
          <div className="mt-3 flex flex-wrap gap-1.5 text-xs font-semibold">
            {conta('vencido') > 0 && <span className="rounded-full bg-danger/10 px-2.5 py-1 text-danger">{conta('vencido')} vencido{conta('vencido') > 1 ? 's' : ''}</span>}
            {conta('proximo') > 0 && <span className="rounded-full bg-warning/15 px-2.5 py-1 text-[#c2410c]">{conta('proximo')} vence{conta('proximo') > 1 ? 'm' : ''} em breve</span>}
            {conta('regular') > 0 && <span className="rounded-full bg-success/10 px-2.5 py-1 text-success">{conta('regular')} em dia</span>}
          </div>
          <ul className="mt-3 space-y-2 text-sm">
            {sit.map(({ v, s }) => (
              <li key={v.tipo} className={`flex items-center justify-between gap-2 rounded-lg border-l-4 bg-background px-3 py-2 ${s.borda}`}>
                <span className="min-w-0">
                  <span className="block font-medium">{v.tipo} <span className="text-text/50">v{v.versao}</span></span>
                  <span className="block text-xs text-text/55">{new Date(v.vencimento).toLocaleDateString('pt-BR')}</span>
                </span>
                <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.selo}`}>{s.texto}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function VerMais({ children }: { children: React.ReactNode }) {
  const CHAVE = 'safety-nexo:painel-ver-mais';
  const [aberto, setAberto] = useState<boolean | null>(null);
  useEffect(() => {
    let salvo: string | null = null;
    try { salvo = localStorage.getItem(CHAVE); } catch { /* sem armazenamento */ }
    setAberto(salvo ? salvo === '1' : window.innerWidth >= 768);
  }, []);
  const trocar = () => setAberto((a) => { try { localStorage.setItem(CHAVE, a ? '0' : '1'); } catch { /* ok */ } return !a; });
  if (aberto === null) return null;
  return (
    <>
      <button type="button" onClick={trocar} aria-expanded={aberto}
        className="mt-6 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-border bg-white text-sm font-semibold text-primary shadow-sm">
        {aberto ? 'Esconder indicadores ▲' : 'Ver indicadores e documentos emitidos ▼'}
      </button>
      {aberto && children}
    </>
  );
}

// Resumo de emissões: quantos documentos saíram, os últimos e quantos de cada tipo no mês.
function ResumoEmissoes({ dados, empresaId }: { dados: Emissoes | null; empresaId: string }) {
  if (!empresaId) return null;
  const maior = Math.max(1, ...(dados?.porTipo.map((t) => t.quantidade) ?? [1]));
  const mes = new Date().toLocaleDateString('pt-BR', { month: 'long' });
  return (
    <section className="mt-6 rounded-2xl border border-border bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icone nome="documento" className="h-4 w-4" /></span>
          Documentos emitidos
        </h2>
        <div className="flex gap-2">
          {/* "Emitir documento" já fica no cartão da empresa, lá em cima: aqui só o arquivo, para não repetir botão. */}
          <Link href={`/empresas/${empresaId}/arquivo`} className="rounded-xl border border-border px-4 py-2 text-sm font-semibold hover:border-primary">Ver todos</Link>
        </div>
      </div>
      {!dados ? <Esqueleto linhas={2} /> : (
        <div className="mt-4 grid gap-6 lg:grid-cols-3">
          <div className="grid grid-cols-2 gap-3 lg:col-span-1 lg:grid-cols-1">
            <CardNumero tom="ok" rotulo="Neste mês" valor={dados.noMes} detalhe={`em ${mes}`} icone="documento" />
            <CardNumero tom="total" rotulo="Total" valor={dados.total} detalhe="desde o começo" icone="pasta" />
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold">Por tipo, neste mês</p>
            {dados.porTipo.length === 0 ? <p className="text-sm text-text/60">Nenhum documento neste mês ainda.</p> : (
              <ul className="space-y-2 text-sm">
                {dados.porTipo.slice(0, 6).map((t) => (
                  <li key={t.nome}>
                    <div className="flex justify-between"><span className="font-medium">{t.nome}</span><span className="text-text/60">{t.quantidade}</span></div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-background"><div className="h-full rounded-full bg-gradient-to-r from-primary to-[#168a7f]" style={{ width: `${(t.quantidade / maior) * 100}%` }} /></div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold">Últimos emitidos</p>
            {dados.ultimas.length === 0 ? <p className="text-sm text-text/60">Os PDFs que você gerar aparecem aqui, com a versão.</p> : (
              <ul className="divide-y divide-border text-sm">
                {dados.ultimas.map((a) => (
                  <li key={a.id} className="flex items-center gap-2 py-2">
                    <span className="shrink-0 rounded-md bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">{a.tipo}</span>
                    <span className="min-w-0 flex-1 truncate" title={a.titulo}>{a.titulo}</span>
                    <span className="shrink-0 text-xs text-text/50">v{a.versao} · {new Date(a.criadoEm).toLocaleDateString('pt-BR')}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function Esqueleto({ linhas }: { linhas: number }) {
  return (
    <div className="mt-4 space-y-3">
      {Array.from({ length: linhas }, (_, i) => (
        <div key={i} className="h-10 animate-pulse rounded-lg bg-background" />
      ))}
    </div>
  );
}

// Primeira vez: ainda não há empresa cadastrada.
function BoasVindas({ cliente }: { cliente: boolean }) {
  const passos = [
    { titulo: 'Cadastre a empresa', texto: 'CNPJ, CNAE e logo. O grau de risco sai sozinho.' },
    { titulo: 'Monte os GHEs e os riscos', texto: 'Ou traga um PGR antigo em PDF e o sistema preenche para você.' },
    { titulo: 'Inclua os colaboradores', texto: 'Um por um ou pela planilha do RH.' },
    { titulo: 'Gere o PGR e o PCMSO', texto: 'Em PDF, com a logo da empresa e a da sua consultoria.' },
  ];
  return (
    <section className="fundo-destaque overflow-hidden rounded-3xl p-6 text-white shadow-lg shadow-primary/20 md:p-10">
      <div className="flex flex-wrap items-center gap-4">
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-md">
          <img src="/logo.png" alt="Safety Nexo" className="h-10 w-auto" />
        </span>
        <div>
          <h1 className="text-2xl font-bold md:text-3xl">Boas-vindas ao Safety Nexo</h1>
          <p className="max-w-2xl text-white/90">Safety Nexo é gestão inteligente de SST. Você elabora PGR, PCMSO, LTCAT e os demais documentos, todos ligados entre si, com foto, assinatura e reconhecimento facial como prova, até no campo sem internet.</p>
          <p className="mt-1 text-white/80">
            {cliente ? 'Sua consultoria ainda não liberou a empresa para este acesso.' : 'Comece cadastrando a primeira empresa (a sua ou a de um cliente). Leva 2 minutos.'}
          </p>
        </div>
      </div>
      {!cliente && (
        <>
          <ol className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {passos.map((p, i) => (
              <li key={p.titulo} className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/15">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-menta font-bold text-primary-escuro">{i + 1}</span>
                <p className="mt-3 font-semibold">{p.titulo}</p>
                <p className="text-sm text-white/75">{p.texto}</p>
              </li>
            ))}
          </ol>
          <Link href="/empresas/nova" className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-lg font-semibold text-primary shadow-sm transition hover:bg-menta">
            <Icone nome="mais" /> Cadastrar a primeira empresa
          </Link>
          <p className="mt-3 text-sm text-white/70">Depois disso, todos os módulos do menu ficam liberados para ela.</p>
          <div className="mt-4">
            <BotaoEmpresaExemplo className="text-sm font-semibold text-white underline disabled:opacity-60" texto="Prefere ver antes uma empresa de exemplo pronta? Abrir o exemplo" />
            <p className="text-xs text-white/60">Padaria fictícia, com riscos, exames e plano de ação. Não conta no plano e sai com um toque.</p>
          </div>
        </>
      )}
    </section>
  );
}

// Dashboard da empresa: os números de segurança de hoje e os acidentes dos últimos 12 meses.
function Indicadores({ empresaId }: { empresaId: string }) {
  const [dados, setDados] = useState<PainelSsma | null>(null);
  const [falhou, setFalhou] = useState(false);
  useEffect(() => {
    setDados(null);
    setFalhou(false);
    ssma.montar(empresaId, {}).then(setDados).catch(() => setFalhou(true));
  }, [empresaId]);

  const cor = (p: number | null) => (p == null ? 'bg-border' : p >= 90 ? 'bg-success' : p >= 70 ? 'bg-warning' : 'bg-danger');
  const maior = Math.max(1, ...(dados?.serie.map((m) => m.acidentes) ?? [0]));
  const nomeMes = (m: string) => new Date(`${m}-15T12:00:00`).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');

  return (
    <section className="mt-6 rounded-2xl border border-border bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-success/10 text-success"><Icone nome="grafico" className="h-4 w-4" /></span>
          Indicadores da empresa
        </h2>
        <Link href={`/empresas/${empresaId}/ssma`} className="text-sm font-semibold text-primary hover:underline">Ver dashboard completo →</Link>
      </div>
      {falhou && <p className="mt-4 text-sm text-text/60">Não consegui carregar os indicadores agora. Tente abrir o dashboard completo.</p>}
      {!dados && !falhou && <Esqueleto linhas={2} />}
      {dados && (
        <>
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
            {dados.emDia.slice(0, 4).map((x) => (
              <div key={x.item} className={`rounded-xl p-4 ${x.pct == null ? 'card-total' : classeCard(x.pct >= 90 ? 'ok' : x.pct >= 70 ? 'pendente' : 'nao')}`}>
                <p className="text-xs font-semibold uppercase tracking-wider text-text/60">{x.item}</p>
                <p className="mt-1 text-2xl font-bold">{x.pct == null ? '—' : `${x.pct}%`}</p>
                <div className="mt-2 h-1.5 rounded-full bg-border">
                  <div className={`h-1.5 rounded-full ${cor(x.pct)}`} style={{ width: `${x.pct ?? 0}%` }} />
                </div>
                <p className="mt-1.5 text-xs text-text/60">{x.de ? `${x.ok} de ${x.de} em dia` : 'Sem registros ainda'}</p>
              </div>
            ))}
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-[1fr_220px]">
            <div>
              <p className="text-sm font-semibold">Acidentes nos últimos 12 meses</p>
              <div className="mt-3 flex h-24 items-end gap-1.5" aria-label="Acidentes por mês">
                {dados.serie.map((m) => (
                  <div key={m.mes} className="flex flex-1 flex-col items-center gap-1" title={`${nomeMes(m.mes)}: ${m.acidentes} acidente(s)`}>
                    <span className="text-[10px] text-text/60">{m.acidentes || ''}</span>
                    <div className={`w-full rounded-t ${m.acidentes ? 'bg-danger/80' : 'bg-success/30'}`} style={{ height: `${Math.max(4, (m.acidentes / maior) * 64)}px` }} />
                    <span className="text-[10px] text-text/50">{nomeMes(m.mes)}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-1">
              <div className={`rounded-xl p-3 ${dados.atual.acidentes ? 'card-nao' : 'card-ok'}`}>
                <p className="text-xs text-text/60">Acidentes este mês</p>
                <p className="text-xl font-bold">{dados.atual.acidentes}</p>
              </div>
              <div className={`rounded-xl p-3 ${dados.atual.diasPerdidos ? 'card-pendente' : 'card-ok'}`}>
                <p className="text-xs text-text/60">Dias perdidos este mês</p>
                <p className="text-xl font-bold">{dados.atual.diasPerdidos}</p>
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

const botoesCampo: { id: string; nome: string; texto: string; icone: NomeIcone; rota: string; geral?: boolean; soConsultoria?: boolean; opcional?: boolean }[] = [
  { id: 'inspecao-foto', nome: 'Inspeção rápida com foto', texto: 'Até sem internet', icone: 'lupa', rota: '/campo?aba=inspecao', geral: true },
  { id: 'inspecao-checklist', nome: 'Inspeção por checklist', texto: 'Modelos das NRs e AEP', icone: 'lista', rota: '/operacao#checklist' },
  { id: 'dds', nome: 'DDS', texto: 'Tema e presença', icone: 'fala', rota: '/campo?aba=dds', geral: true },
  { id: 'entrega-epi', nome: 'Entrega de EPI', texto: 'Com o rosto', icone: 'cracha', rota: '/campo?aba=epi', geral: true },
  { id: 'apr', nome: 'APR', texto: 'Análise de risco', icone: 'escudo', rota: '/campo?aba=apr', geral: true },
  { id: 'diario-campo', nome: 'Relatório do dia', texto: 'Diário de Campo SST', icone: 'lista', rota: '/diario-campo', opcional: true }, // só aparece se a pessoa escolher em "Editar atalhos"
  { id: 'riscos-ghe', nome: 'Riscos dos GHEs', texto: 'Agentes e medidas', icone: 'alerta', rota: '#ghes', soConsultoria: true },
  { id: 'plano-acao', nome: 'Plano de ação', texto: 'Quadro 5W2H', icone: 'check', rota: '/prevencao#acoes' },
  { id: 'vencimentos', nome: 'Vencimentos', texto: 'O que vence', icone: 'calendario', rota: '#vencimentos', geral: true },
  { id: 'calculadoras', nome: 'Calculadoras', texto: 'CIPA, SESMT e mais', icone: 'numero', rota: '/calculadoras', geral: true },
  { id: 'slides', nome: 'Slides de treinamento', texto: 'Prontos para usar', icone: 'livro', rota: '/material', geral: true },
];
const MAX_ATALHOS = 8;
const CHAVE_ATALHOS = 'sn-atalhos';

// Ordem guardada na conta (com cópia no aparelho para abrir sem internet). Vazia = todos, na ordem padrão.
function ordenarAtalhos(ids: string[], disponiveis: typeof botoesCampo) {
  const padrao = disponiveis.filter((b) => !b.opcional);
  if (!ids.length) return padrao;
  const escolhidos = ids.map((id) => disponiveis.find((b) => b.id === id)).filter((b): b is (typeof botoesCampo)[number] => !!b);
  return escolhidos.length ? escolhidos : padrao;
}

// No celular, a primeira coisa da tela: botões grandes para o que se faz em campo, nas cores da marca.
// O primeiro da lista vem em destaque; os outros seguem o mesmo cartão branco do resto do sistema.
// No computador some, porque lá o menu da esquerda e o acesso rápido já cumprem esse papel.
// "Editar atalhos" deixa escolher até 8 e a ordem; fica guardado na conta.
function BotoesDoCampo({ base, cliente }: { base: string; cliente: boolean }) {
  const disponiveis = botoesCampo.filter((b) => !(cliente && b.soConsultoria));
  const [ids, setIds] = useState<string[]>([]);
  const [editando, setEditando] = useState(false);
  const [rascunho, setRascunho] = useState<string[]>([]);
  const [aviso, setAviso] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    try { const g = JSON.parse(localStorage.getItem(CHAVE_ATALHOS) || '[]'); if (Array.isArray(g)) setIds(g.filter((x) => typeof x === 'string')); } catch { /* sem cópia no aparelho */ }
    conta.atalhos().then((r) => { setIds(r.atalhos); localStorage.setItem(CHAVE_ATALHOS, JSON.stringify(r.atalhos)); }).catch(() => { /* sem internet: fica a cópia do aparelho */ });
  }, []);

  const lista = ordenarAtalhos(ids, disponiveis);
  const href = (b: (typeof botoesCampo)[number]) => (b.geral ? b.rota : base ? `${base}${b.rota}` : '/empresas/nova');

  const abrirEdicao = () => {
    setRascunho((ids.length ? lista : disponiveis.slice(0, MAX_ATALHOS)).map((b) => b.id));
    setAviso('');
    setEditando(true);
  };
  const alternar = (id: string) => {
    setAviso('');
    setRascunho((r) => {
      if (r.includes(id)) return r.filter((x) => x !== id);
      if (r.length >= MAX_ATALHOS) { setAviso(`Dá para escolher até ${MAX_ATALHOS}. Tire um antes de pôr outro.`); return r; }
      return [...r, id];
    });
  };
  const mover = (id: string, passo: -1 | 1) => setRascunho((r) => {
    const i = r.indexOf(id); const j = i + passo;
    if (i < 0 || j < 0 || j >= r.length) return r;
    const n = [...r]; [n[i], n[j]] = [n[j], n[i]]; return n;
  });
  const gravar = async (novos: string[]) => {
    if (salvando) return;
    setSalvando(true); setAviso('');
    try {
      const r = await conta.salvarAtalhos(novos);
      setIds(r.atalhos); localStorage.setItem(CHAVE_ATALHOS, JSON.stringify(r.atalhos)); setEditando(false);
    } catch (e) {
      setAviso((e as Error).message || 'Não consegui salvar agora. Confira a internet e tente de novo.');
    } finally { setSalvando(false); }
  };

  if (editando) {
    const nomeDe = (id: string) => disponiveis.find((b) => b.id === id);
    const fora = disponiveis.filter((b) => !rascunho.includes(b.id));
    return (
      <section className="mb-5 rounded-2xl border border-border bg-white p-4 shadow-sm md:hidden" aria-label="Editar atalhos">
        <h2 className="font-semibold text-primary">Editar atalhos</h2>
        <p className="mt-1 text-sm text-text/65">Escolha até {MAX_ATALHOS} e a ordem. O primeiro fica em destaque. Fica guardado na sua conta.</p>
        <ol className="mt-3 space-y-2">
          {rascunho.map((id, i) => { const b = nomeDe(id); if (!b) return null; return (
            <li key={id} className="flex items-center gap-2 rounded-xl border border-border p-2">
              <span className="w-5 text-center text-sm font-semibold text-text/55">{i + 1}</span>
              <Icone nome={b.icone} className="h-5 w-5 text-primary" />
              <span className="flex-1 text-sm font-medium">{b.nome}</span>
              <button type="button" onClick={() => mover(id, -1)} disabled={i === 0} aria-label={`Subir ${b.nome}`} className="rounded-lg border border-border px-2 py-1 text-sm disabled:opacity-30">↑</button>
              <button type="button" onClick={() => mover(id, 1)} disabled={i === rascunho.length - 1} aria-label={`Descer ${b.nome}`} className="rounded-lg border border-border px-2 py-1 text-sm disabled:opacity-30">↓</button>
              <button type="button" onClick={() => alternar(id)} aria-label={`Tirar ${b.nome}`} className="rounded-lg border border-border px-2 py-1 text-sm text-red-700">Tirar</button>
            </li>
          ); })}
        </ol>
        {fora.length > 0 && (
          <>
            <p className="mt-4 text-sm font-medium text-text/70">Outros atalhos</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {fora.map((b) => (
                <button key={b.id} type="button" onClick={() => alternar(b.id)} className="rounded-full border border-border px-3 py-1.5 text-sm">+ {b.nome}</button>
              ))}
            </div>
          </>
        )}
        {aviso && <p className="mt-3 text-sm text-red-700" role="alert">{aviso}</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => gravar(rascunho)} disabled={salvando || !rascunho.length} className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{salvando ? 'Salvando...' : 'Salvar'}</button>
          <button type="button" onClick={() => setEditando(false)} className="rounded-xl border border-border px-4 py-2 text-sm">Cancelar</button>
          <button type="button" onClick={() => gravar([])} disabled={salvando} className="ml-auto text-sm text-text/60 underline">Voltar ao padrão</button>
        </div>
        {!rascunho.length && <p className="mt-2 text-xs text-text/55">Deixe pelo menos um atalho, ou use “Voltar ao padrão”.</p>}
      </section>
    );
  }

  const [primeiro, ...resto] = lista;
  return (
    <section className="mb-5 md:hidden" aria-label="Atalhos do campo">
      <Link href={href(primeiro)} className="fundo-destaque flex items-center gap-4 rounded-2xl p-5 text-white shadow-lg shadow-primary/20 active:scale-[0.99]">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20"><Icone nome={primeiro.icone} className="h-6 w-6" /></span>
        <span className="flex-1">
          <span className="block text-lg font-bold">{primeiro.nome}</span>
          <span className="block text-sm text-white/75">{primeiro.texto}</span>
        </span>
        <Icone nome="seta" className="h-5 w-5 text-menta" />
      </Link>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {resto.map((b) => (
          <Link key={b.id} href={href(b)} className="flex min-h-[104px] flex-col justify-between rounded-2xl border border-border bg-white p-4 shadow-sm active:scale-[0.98] active:border-primary/40">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-[#168a7f] text-white shadow-sm"><Icone nome={b.icone} className="h-5 w-5" /></span>
            <span>
              <span className="block font-semibold leading-tight text-primary">{b.nome}</span>
              <span className="block text-xs text-text/55">{b.texto}</span>
            </span>
          </Link>
        ))}
      </div>
      <div className="mt-2 text-right">
        <button type="button" onClick={abrirEdicao} className="text-sm font-medium text-primary underline">Editar atalhos</button>
      </div>
    </section>
  );
}

// Cores do mapa de risco (NR-05): verde físico, vermelho químico, marrom biológico, amarelo ergonômico, azul acidente.
const TIPOS_RISCO: { tipo: string; nome: string; cor: string }[] = [
  { tipo: 'FISICO', nome: 'Físico', cor: '#16a34a' },
  { tipo: 'QUIMICO', nome: 'Químico', cor: '#dc2626' },
  { tipo: 'BIOLOGICO', nome: 'Biológico', cor: '#92400e' },
  { tipo: 'ERGONOMICO', nome: 'Ergonômico', cor: '#eab308' },
  { tipo: 'ACIDENTE', nome: 'Acidente', cor: '#2563eb' },
];

// Quatro números grandes e a rosquinha dos riscos: o retrato da empresa num olhar.
function NumerosDoTopo({ n, base, cliente }: { n: NumerosPainel; base: string; cliente: boolean }) {
  const fatias = TIPOS_RISCO.map((t) => ({ ...t, qtd: n.riscosPorTipo[t.tipo] ?? 0 })).filter((t) => t.qtd > 0);
  const total = fatias.reduce((s, f) => s + f.qtd, 0);
  let acum = 0;
  const gradiente = fatias.map((f) => { const ini = (acum / total) * 100; acum += f.qtd; return `${f.cor} ${ini}% ${(acum / total) * 100}%`; }).join(', ');
  return (
    <section className="mt-6 grid gap-4 lg:grid-cols-[1fr_340px]">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Numero href={`${base}/colaboradores`} rotulo="Colaboradores" valor={n.colaboradores} detalhe="cadastrados" icone="pessoas" />
        <Numero href={`${base}/prevencao#acoes`} rotulo="Ações abertas" valor={n.acoesAbertas} detalhe={n.acoesAtrasadas ? `${n.acoesAtrasadas} atrasada(s)` : 'nenhuma atrasada'} icone="check" alerta={n.acoesAtrasadas > 0} />
        <Numero href="#hoje" rotulo="Urgentes" valor={n.pendenciasVencidas} detalhe={n.pendenciasVencidas ? 'vencidos: resolver já' : 'nada vencido'} icone="calendario" alerta={n.pendenciasVencidas > 0} />
        <Numero href={`${base}/prevencao#relatos`} rotulo="Relatos novos" valor={n.relatosNovos} detalhe="pelo QR code" icone="qr" />
      </div>
      <div className="flex items-center gap-4 rounded-2xl border border-border bg-white p-4 shadow-sm">
        <div className="relative h-28 w-28 shrink-0 rounded-full" style={{ background: total ? `conic-gradient(${gradiente})` : '#e5e7eb' }} aria-hidden>
          <div className="absolute inset-[18px] flex flex-col items-center justify-center rounded-full bg-white">
            <span className="text-2xl font-bold leading-none">{total}</span>
            <span className="text-[10px] text-text/60">riscos</span>
          </div>
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold">Riscos por tipo</p>
          {total === 0 ? (
            <p className="mt-1 text-xs text-text/60">{cliente ? 'A consultoria ainda não lançou os riscos.' : <>Nenhum risco lançado. <Link href={`${base}#ghes`} className="font-semibold text-primary">Lançar riscos</Link></>}</p>
          ) : (
            <ul className="mt-1 space-y-0.5 text-xs">
              {fatias.map((f) => <li key={f.tipo} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: f.cor }} />{f.nome} <span className="text-text/50">{f.qtd}</span></li>)}
              {n.riscosAltos > 0 && <li className="pt-1 font-semibold text-danger">{n.riscosAltos} de severidade alta</li>}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

// Cartão de número no padrão da marca: branco, ícone petróleo e só o vermelho quando algo pede atenção.
function Numero({ href, rotulo, valor, detalhe, icone, alerta }: { href: string; rotulo: string; valor: number; detalhe: string; icone: NomeIcone; alerta?: boolean }) {
  return (
    <Link href={href} className="group flex flex-col justify-between rounded-2xl border border-border bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
      <span className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-text/55">{rotulo}</span>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icone nome={icone} className="h-4 w-4" /></span>
      </span>
      <span className={`mt-2 text-3xl font-bold ${alerta ? 'text-danger' : 'text-primary'}`}>{valor}</span>
      <span className={`text-xs ${alerta ? 'font-semibold text-danger' : 'text-text/55'}`}>{detalhe}</span>
    </Link>
  );
}
