'use client';

import Link from 'next/link';
import { Great_Vibes, Inter, Plus_Jakarta_Sans } from 'next/font/google';
import { AtendimentoCleude } from '@/components/AtendimentoCleude';
import { FUNDADORA } from '@/lib/fundadora';
import { linkWhatsApp, MENSAGENS } from '@/lib/whatsapp';
import { DUVIDAS_VITRINE, LinkWhatsApp, ListaDuvidas } from '@/components/DuvidasPlanos';
import { Icone, type NomeIcone } from '@/components/Icone';
import { TelasPorDentro } from '@/components/TelasPorDentro';
import { PLANOS_DESTAQUE_LANDING, PLANOS_SITE, PlanoSite, precoAnual, reais, textoLimite } from '@/lib/planos';

// Página inicial para quem ainda não entrou: apresenta o sistema e leva à escolha do plano.
// O caminho é: conhecer → escolher o plano → criar a conta → pagar (planos pagos) → usar.
// Quem já tem conta usa o "Entrar" discreto no topo.
// Pedido do Rodrigo (24/11): vitrine enxuta, para bater o olho e chamar atenção, falando dos benefícios sem cara de venda escancarada.
// Pedido de 15/12 (avaliação comparativa): ordem topo → diferenciais → veja por dentro → em campo → recursos → segurança → planos →
// dúvidas → fechamento → rodapé. Blocos curtos; recursos e dúvidas ficam fechados (abre quem quiser) para a página não ficar comprida.
// Nada aqui promete o que o sistema não faz: se uma função mudar, ajuste o texto. Planos e preços vêm de lib/planos.ts.

const inter = Inter({ subsets: ['latin'], display: 'swap' });
const assinatura = Great_Vibes({ subsets: ['latin'], weight: '400', display: 'swap' });
const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], weight: ['600', '700', '800'], display: 'swap', variable: '--fonte-titulo' });

const WHATSAPP = (process.env.NEXT_PUBLIC_WHATSAPP_SUPORTE ?? '5562994343838').replace(/\D/g, '');
const LINK_WHATSAPP = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent('Olá! Tenho uma dúvida sobre o Safety Nexo.')}`;

export function Landing() {
  return (
    <main className={`${inter.className} ${jakarta.variable} min-h-screen bg-white text-text`}>
      <header className="sticky top-0 z-20 border-b border-black/5 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <a href="/" className="shrink-0"><img src="/logo.png" alt="Safety Nexo" className="h-9 w-auto" /></a>
          <nav className="flex items-center gap-1 text-sm sm:gap-2">
            <a href="#por-dentro" className="hidden rounded-lg px-3 py-2 font-medium text-text/70 transition hover:text-primary md:inline">Por dentro</a>
            <a href="#em-campo" className="hidden rounded-lg px-3 py-2 font-medium text-text/70 transition hover:text-primary lg:inline">Em campo</a>
            <a href="#recursos" className="hidden rounded-lg px-3 py-2 font-medium text-text/70 transition hover:text-primary lg:inline">Recursos</a>
            <a href="#planos" className="hidden rounded-lg px-3 py-2 font-medium text-text/70 transition hover:text-primary md:inline">Planos</a>
            <a href="#duvidas" className="hidden rounded-lg px-3 py-2 font-medium text-text/70 transition hover:text-primary md:inline">Dúvidas</a>
            <a
              href={LINK_WHATSAPP}
              target="_blank"
              rel="noreferrer"
              aria-label="Tirar dúvidas pelo WhatsApp"
              title="Tirar dúvidas pelo WhatsApp"
              className="flex h-10 w-10 items-center justify-center rounded-lg text-[#128C4B] transition hover:bg-[#25D366]/10"
            >
              <IconeWhatsApp className="h-5 w-5" />
            </a>
            <Link href="/entrar" className="rounded-lg px-3 py-2 font-semibold text-text/75 hover:text-primary">Entrar</Link>
            <a href="#planos" className="rounded-lg bg-primary px-4 py-2.5 font-semibold text-white shadow-sm transition hover:bg-primary-escuro">Ver planos</a>
          </nav>
        </div>
      </header>

      {/* Topo: a mensagem principal e um print real ao lado (no computador). */}
      <section className="fundo-destaque relative overflow-hidden text-white">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(70%_70%_at_70%_40%,black,transparent)]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 py-12 sm:px-6 sm:py-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:py-20">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-menta sm:text-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-menta" aria-hidden />
              Gestão inteligente de SST
            </p>
            <h1 className="fonte-titulo mt-6 text-[2.35rem] font-extrabold leading-[1.06] tracking-tight sm:text-5xl xl:text-[3.4rem]">
              Sua gestão de SST, do escritório ao{'\u00a0'}campo.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/85 sm:text-xl">
              Documentos, colaboradores, treinamentos e prevenção em uma única plataforma. Menos preenchimento repetido e mais tempo para cuidar das pessoas.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/cadastro?plano=FREE"
                className="flex min-h-[3.5rem] items-center justify-center whitespace-nowrap rounded-xl bg-menta px-8 py-4 text-lg font-bold text-primary-escuro shadow-lg shadow-black/20 transition hover:brightness-95"
              >
                Começar grátis
              </Link>
              <a
                href="#por-dentro"
                className="flex min-h-[3.5rem] items-center justify-center whitespace-nowrap rounded-xl border border-white/40 bg-white/5 px-8 py-3.5 text-lg font-semibold text-white transition hover:bg-white hover:text-primary-escuro"
              >
                Ver por dentro
              </a>
            </div>
            <p className="mt-4 text-sm font-medium text-white/85">14 dias com todos os recursos liberados. Sem cartão de crédito.</p>
          </div>
          <div className="hidden overflow-hidden rounded-xl bg-white shadow-[0_40px_80px_-30px_rgba(0,0,0,0.55)] ring-1 ring-white/20 lg:block">
            <div className="flex items-center gap-1.5 border-b border-border bg-[#F4F6F8] px-3 py-2" aria-hidden>
              <span className="h-2.5 w-2.5 rounded-full bg-[#E5E7EB]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#E5E7EB]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#E5E7EB]" />
            </div>
            <img src="/vitrine/tela-painel.webp" alt="Painel do Safety Nexo com a empresa em foco, pendências e vencimentos" className="block w-full" />
          </div>
        </div>
      </section>

      <Diferenciais />

      {/* Carro-chefe: os diferenciais em telas e documentos reais, separados por assunto. */}
      <section id="por-dentro" className="scroll-mt-16 bg-[#F2F7F7]">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:py-16">
          <Titulo sobre="Veja por dentro" titulo="O que faz a diferença no seu dia" centro>Telas reais do sistema, com uma empresa de exemplo. Toque na imagem para ampliar.</Titulo>
          <div className="mt-8"><TelasPorDentro /></div>
        </div>
      </section>

      <EmCampo />
      <Recursos />
      {FUNDADORA.publicar && <Fundadora />}
      <Seguranca />

      {/* Planos. */}
      <section id="planos" className="mx-auto max-w-5xl scroll-mt-20 px-4 py-12 sm:px-6 lg:py-16">
        <Titulo sobre="Planos" titulo="Escolha o plano e comece hoje" centro />
        <div className="mt-10 grid items-stretch gap-5 md:grid-cols-3">
          {PLANOS_SITE.filter((p) => PLANOS_DESTAQUE_LANDING.includes(p.codigo)).map((p) => <CartaoPlanoVitrine key={p.codigo} p={p} />)}
        </div>
        <OutrosPlanos />
        <ComoFuncionaPlanos />
      </section>

      {/* Dúvidas mais comuns, fechadas: abre quem quiser. A lista completa fica em /planos. */}
      <section id="duvidas" className="scroll-mt-20 bg-[#F2F7F7]">
        <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:py-16">
          <Titulo sobre="Dúvidas" titulo="Perguntas frequentes" centro />
          <div className="mt-8"><ListaDuvidas duvidas={DUVIDAS_VITRINE} /></div>
          <p className="mt-4 text-center text-sm text-text/65">
            <Link href="/planos#duvidas" className="font-semibold text-primary hover:underline">Ver todas as perguntas</Link> ou chame no{' '}
            <a href={LINK_WHATSAPP} target="_blank" rel="noreferrer" className="font-semibold text-primary hover:underline">WhatsApp</a>.
          </p>
        </div>
      </section>

      {/* Fechamento. */}
      <section className="px-4 py-12 sm:px-6 lg:py-16">
        <div className="fundo-destaque relative mx-auto max-w-4xl overflow-hidden rounded-3xl px-6 py-12 text-center text-white shadow-xl sm:px-12 sm:py-14">
          <h2 className="fonte-titulo text-3xl font-extrabold tracking-tight sm:text-4xl">Pronto para tirar a SST da planilha?</h2>
          <p className="mx-auto mt-3 max-w-xl text-lg text-white/85">Em poucos minutos você cadastra a primeira empresa.</p>
          <Link
            href="/cadastro?plano=FREE"
            className="mt-8 inline-flex min-h-[3.25rem] items-center justify-center rounded-xl bg-menta px-9 py-3.5 text-lg font-bold text-primary-escuro shadow-lg shadow-black/20 hover:brightness-95"
          >
            Começar grátis
          </Link>
          <ul className="mx-auto mt-6 flex max-w-xl flex-col items-center gap-2 text-sm text-white/80 sm:flex-row sm:justify-center sm:gap-6">
            {['14 dias com tudo liberado', 'Sem cartão para testar', 'Sem fidelidade'].map((t) => (
              <li key={t} className="flex items-center gap-2"><Icone nome="check" className="h-4 w-4 text-menta" />{t}</li>
            ))}
          </ul>
        </div>
      </section>

      <footer className="border-t border-black/5">
        <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="Safety Nexo" className="h-7 w-auto" />
            <span className="text-sm text-text/60">Gestão inteligente de SST</span>
          </div>
          <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-text/65">
            <Link href="/entrar" className="hover:text-primary">Entrar</Link>
            <Link href="/privacidade" className="hover:text-primary">Privacidade</Link>
            <Link href="/termos" className="hover:text-primary">Termos de uso</Link>
            <LinkWhatsApp>WhatsApp</LinkWhatsApp>
          </nav>
        </div>
      </footer>
      <AtendimentoCleude />
    </main>
  );
}

function CartaoPlanoVitrine({ p }: { p: PlanoSite }) {
  const destaque = !!p.destaque;
  return (
    <div
      className={`relative flex flex-col rounded-2xl p-6 sm:p-7 ${
        destaque ? 'bg-primary-escuro text-white shadow-[0_30px_60px_-25px_rgba(8,47,58,0.6)] md:-my-2 md:py-8' : 'border border-black/[0.08] bg-white'
      }`}
    >
      {destaque && (
        <span className="absolute -top-3.5 left-6 rounded-full bg-menta px-3.5 py-1 text-xs font-bold uppercase tracking-wide text-primary-escuro shadow-sm">Recomendado</span>
      )}
      <h3 className={`fonte-titulo text-xl font-bold ${destaque ? 'text-white' : 'text-primary-escuro'}`}>{p.nome}</h3>
      <p className="mt-3 flex items-baseline gap-1">
        <span className="fonte-titulo text-4xl font-extrabold tracking-tight">{p.precoMensal ? reais(p.precoMensal) : 'R$ 0'}</span>
        <span className={destaque ? 'text-white/60' : 'text-text/55'}>/mês</span>
      </p>
      <p className={`mt-1 min-h-[1.25rem] text-sm ${destaque ? 'text-white/70' : 'text-text/60'}`}>
        {p.precoMensal ? (
          <>ou <strong className={destaque ? 'text-white' : 'text-text/85'}>{reais(precoAnual(p))} por ano</strong> <span className={`whitespace-nowrap font-semibold ${destaque ? 'text-menta' : 'text-emerald-700'}`}>(2 meses grátis)</span></>
        ) : (
          'Sem cartão e sem prazo para acabar'
        )}
      </p>
      <p className={`mt-5 flex flex-1 items-start gap-2.5 border-t pt-4 text-base font-semibold leading-snug ${destaque ? 'border-white/15' : 'border-black/[0.07] text-primary-escuro'}`}>
        <Icone nome="check" className={`mt-0.5 h-5 w-5 shrink-0 ${destaque ? 'text-menta' : 'text-emerald-600'}`} />
        <span>{p.resultado}</span>
      </p>
      <Link
        href={`/cadastro?plano=${p.codigo}`}
        className={`mt-6 flex min-h-[3rem] items-center justify-center rounded-xl px-5 py-3 text-center text-base font-semibold transition ${
          destaque ? 'bg-menta text-primary-escuro hover:brightness-95' : 'border-2 border-primary text-primary hover:bg-primary hover:text-white'
        }`}
      >
        {p.precoMensal === 0 ? 'Começar grátis' : `Quero o ${p.nome}`}
      </Link>
    </div>
  );
}

// Título de seção padrão da página inicial: rótulo pequeno, título grande e texto de apoio.
function Titulo({ sobre, titulo, centro, children }: { sobre: string; titulo: string; centro?: boolean; children?: React.ReactNode }) {
  return (
    <div className={centro ? 'mx-auto max-w-3xl text-center' : 'max-w-3xl'}>
      <p className="text-sm font-bold uppercase tracking-[0.16em] text-emerald-700">{sobre}</p>
      <h2 className="fonte-titulo mt-2 text-[1.75rem] font-bold leading-tight tracking-tight text-primary-escuro sm:text-4xl">{titulo}</h2>
      {children && <p className="mt-4 text-base leading-relaxed text-text/70 sm:text-lg">{children}</p>}
    </div>
  );
}

function IconeWhatsApp({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="currentColor" aria-hidden="true">
      <path d="M16.04 3C9.4 3 4 8.36 4 14.96c0 2.1.56 4.16 1.62 5.97L4 29l8.3-1.6a12.1 12.1 0 0 0 3.74.6C22.66 28 28 22.64 28 16.04 28 9.4 22.66 3 16.04 3Zm0 22.8c-1.2 0-2.38-.2-3.5-.6l-.25-.09-4.92.95.98-4.76-.16-.26a9.8 9.8 0 0 1-1.5-5.08C6.7 9.66 10.88 5.2 16.04 5.2c5.12 0 9.76 4.5 9.76 10.84 0 5.36-4.38 9.76-9.76 9.76Zm5.38-7.3c-.3-.15-1.74-.86-2-.96-.28-.1-.48-.15-.68.15-.2.29-.78.96-.95 1.16-.18.2-.35.22-.65.07-.3-.15-1.25-.46-2.38-1.47-.88-.79-1.47-1.76-1.65-2.06-.17-.3-.02-.45.13-.6.13-.13.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.58c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.47 1.07 2.88 1.21 3.08.15.2 2.1 3.2 5.08 4.49.71.3 1.27.49 1.7.63.72.23 1.37.2 1.88.12.58-.09 1.74-.71 1.99-1.4.25-.68.25-1.27.17-1.4-.07-.12-.27-.2-.57-.34Z" />
    </svg>
  );
}

// Faixa curta logo depois do topo: o que o Safety Nexo tem de diferente, em uma linha cada.
// Só entra aqui o que já existe e funciona no sistema.
const DIFERENCIAIS: { icone: NomeIcone; titulo: string; texto: string }[] = [
  { icone: 'documento', titulo: 'Documentos integrados', texto: 'Cadastre uma vez e os dados vão para PGR, PCMSO, LTCAT, OS e os outros documentos.' },
  { icone: 'sinal', titulo: 'Modo Campo', texto: 'Inspeção, DDS, APR e entrega de EPI pelo celular, até sem internet.' },
  { icone: 'olho', titulo: 'EPI pelo rosto', texto: 'A entrega de EPI é conferida pelo rosto do trabalhador, com data e hora.' },
  { icone: 'sino', titulo: 'Pendências à vista', texto: 'Vencimentos de documentos, exames e treinamentos aparecem antes de vencer.' },
  { icone: 'predio', titulo: 'Várias empresas', texto: 'Todas as empresas que você atende num lugar só, dentro do limite do plano.' },
  { icone: 'livro', titulo: 'Normas em dia', texto: 'Aviso quando uma NR muda, com o resumo do que mudou.' },
];

function Diferenciais() {
  return (
    <section aria-label="Diferenciais" className="border-b border-black/5 bg-white">
      <div className="mx-auto grid max-w-6xl gap-x-8 gap-y-6 px-5 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-3 lg:py-12">
        {DIFERENCIAIS.map((d) => (
          <div key={d.titulo} className="flex items-start gap-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/[0.07] text-primary">
              <Icone nome={d.icone} className="h-5 w-5" />
            </span>
            <div>
              <h3 className="fonte-titulo text-base font-bold text-primary-escuro">{d.titulo}</h3>
              <p className="mt-0.5 text-sm leading-relaxed text-text/70">{d.texto}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// Uso em campo: o que funciona no celular, com prints reais de celular. O Modo Luva e Sol ganha destaque próprio.
// Sem internet: inspeção, APR, DDS, presença e entrega de EPI ficam no aparelho e vão sozinhos quando o sinal volta (lib/fila-campo.ts).
// Materiais de treinamento: a página /material fica guardada no aparelho (public/sw.js).
function EmCampo() {
  const itens = [
    'Funciona sem internet e envia sozinho quando o sinal volta',
    'Inspeção com foto tirada ali mesmo',
    'DDS e APR na frente da equipe',
    'Entrega de EPI com assinatura no dedo ou pelo rosto',
    'Materiais de treinamento que abrem sem internet',
  ];
  return (
    <section id="em-campo" className="scroll-mt-16 bg-white">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-12 sm:px-6 lg:grid-cols-2 lg:py-16">
        <div>
          <Titulo sobre="Safety Nexo em campo" titulo="Feito para quem vive a segurança do trabalho todos os dias.">
            Na obra, na indústria, na estrada ou no escritório, acompanhe as atividades de segurança direto pelo celular.
          </Titulo>
          <ul className="mt-6 space-y-3">
            {itens.map((t) => (
              <li key={t} className="flex items-start gap-3 text-base text-text/80">
                <Icone nome="check" className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                {t}
              </li>
            ))}
          </ul>
          <div className="mt-7 rounded-2xl border border-primary/15 bg-[#F2F7F7] p-5">
            <p className="fonte-titulo text-lg font-bold text-primary-escuro">Modo Luva e Sol</p>
            <p className="mt-1 text-sm leading-relaxed text-text/75">
              Um toque deixa letras e botões maiores e com mais contraste. Pensado para quem está de luva, no sol forte ou com o celular numa mão só.
            </p>
          </div>
        </div>
        <div className="flex items-start justify-center gap-4 sm:gap-6">
          <figure className="w-[46%] max-w-[260px]">
            <img src="/vitrine/topo-campo-celular.webp" alt="Modo Campo no celular: entrega de EPI, inspeção, DDS e APR, funcionando sem internet" loading="lazy" className="w-full rounded-[1.6rem] border-4 border-primary-escuro/90 bg-white shadow-xl" />
            <figcaption className="mt-3 text-center text-sm text-text/60">Modo Campo</figcaption>
          </figure>
          <figure className="mt-10 w-[46%] max-w-[260px]">
            <img src="/vitrine/topo-luva-sol-celular.webp" alt="A mesma tela com o Modo Luva e Sol ligado: letras e botões maiores" loading="lazy" className="w-full rounded-[1.6rem] border-4 border-primary-escuro/90 bg-white shadow-xl" />
            <figcaption className="mt-3 text-center text-sm text-text/60">Com Luva e Sol ligado</figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}

// Recursos por assunto, fechados: o visitante abre só o que interessa. Conferidos no sistema em 15/12/2026.
// Se um recurso sair ou mudar, ajuste aqui. Não colocar recurso que ainda não existe.
const RECURSOS: { titulo: string; icone: NomeIcone; itens: string[] }[] = [
  { titulo: 'Documentos técnicos', icone: 'documento', itens: ['GHE por setor e função', 'PGR, PCMSO, LTCAT, LIP e LPP', 'Ordens de serviço', 'PPP, AET, PCA, PPR e outros laudos', 'Conferência antes de emitir', 'Histórico de versões de cada documento', 'Arquivo com busca dentro do PDF'] },
  { titulo: 'Rotina de campo', icone: 'lista', itens: ['APR e permissão de trabalho', 'DDS com temas prontos', 'Inspeções com checklist das NRs e fotos', 'EPI: almoxarifado, ficha e entrega', 'Plano de ação com prazo e responsável', 'Espaço confinado'] },
  { titulo: 'Saúde e prevenção', icone: 'coracao', itens: ['Prontuário de saúde e ASO', 'Ergonomia (AET)', 'Riscos psicossociais', 'CAT, investigação e afastamentos', 'CIPA: dimensionamento, eleição e mapa de risco', 'Relatos e denúncia anônima por QR code', 'Emergência e brigada'] },
  { titulo: 'Treinamentos', icone: 'formatura', itens: ['Slides das NRs, roteiro e prova', 'Lista de presença com assinatura', 'Certificado com QR code', 'Controle de vencimento e reciclagem'] },
  { titulo: 'Gestão', icone: 'grafico', itens: ['Minha rotina de hoje e painel de pendências', 'Várias empresas e login para o cliente', 'Calculadoras de SST', 'Avisos de mudança nas NRs', 'Eventos de SST do eSocial (S-2210, S-2220, S-2240)', 'Propostas, contratos e cobrança dos seus clientes'] },
];

function Recursos() {
  return (
    <section id="recursos" className="scroll-mt-16 bg-[#F2F7F7]">
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:py-16">
        <Titulo sobre="Recursos" titulo="Tudo o que você usa no dia a dia" centro>
          Abra o assunto que interessa. O que entra em cada plano está em <Link href="/planos" className="font-semibold text-primary hover:underline">Planos</Link>.
        </Titulo>
        <div className="mt-8 grid gap-3 md:grid-cols-2">
          {RECURSOS.map((r) => (
            <details key={r.titulo} className="group rounded-2xl border border-black/[0.07] bg-white p-1 shadow-sm open:shadow-md">
              <summary className="flex cursor-pointer list-none items-center gap-3 rounded-xl px-4 py-3.5 [&::-webkit-details-marker]:hidden">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/[0.07] text-primary"><Icone nome={r.icone} className="h-5 w-5" /></span>
                <span className="fonte-titulo flex-1 text-base font-bold text-primary-escuro">{r.titulo}</span>
                <span className="text-sm text-text/50">{r.itens.length} itens</span>
                <Icone nome="seta" className="h-4 w-4 rotate-90 text-primary/60 transition group-open:-rotate-90" />
              </summary>
              <ul className="grid gap-x-4 gap-y-1.5 px-5 pb-4 pt-1 text-sm text-text/75 sm:grid-cols-2">
                {r.itens.map((i) => (
                  <li key={i} className="flex items-start gap-2"><Icone nome="check" className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />{i}</li>
                ))}
              </ul>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

// Segurança e privacidade: só o que está feito no sistema (conferido em 15/12/2026). Sem selo, sem certificação, sem promessa jurídica.
// Senha + código por e-mail (perfil), papéis CONSULTORIA/EMPRESA e equipe, dados separados por consultoria, Historico (quem mudou o quê),
// backup diário cifrado (.github/workflows/backup.yml), rosto com autorização e apagado na saída (rosto.service.ts), QR de validação nos PDFs.
const SEGURANCA: { icone: NomeIcone; titulo: string; texto: string }[] = [
  { icone: 'cadeado', titulo: 'Acesso protegido', texto: 'Entrada com senha e, se você ligar, um código enviado por e-mail.' },
  { icone: 'pessoas', titulo: 'Cada um vê o que pode', texto: 'Sua equipe e o login de cada empresa cliente enxergam só a parte deles.' },
  { icone: 'predio', titulo: 'Dados separados', texto: 'Cada consultoria vê apenas as próprias empresas. Nada se mistura.' },
  { icone: 'relogio', titulo: 'Histórico de alterações', texto: 'Fica registrado quem mudou o quê e quando.' },
  { icone: 'nuvem', titulo: 'Cópia de segurança', texto: 'Cópia diária dos dados, guardada com senha.' },
  { icone: 'olho', titulo: 'Rosto com autorização', texto: 'Usado só na entrega de EPI e apagado quando o trabalhador sai da empresa.' },
];

function Seguranca() {
  return (
    <section id="seguranca" className="scroll-mt-16 bg-white">
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:py-16">
        <Titulo sobre="Segurança e privacidade" titulo="Seus dados e os dos trabalhadores bem cuidados" centro />
        <div className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
          {SEGURANCA.map((d) => (
            <div key={d.titulo} className="flex items-start gap-3">
              <Icone nome={d.icone} className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <div>
                <h3 className="text-sm font-bold text-primary-escuro">{d.titulo}</h3>
                <p className="mt-0.5 text-sm leading-relaxed text-text/70">{d.texto}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-8 text-center text-sm text-text/65">
          Tratamento de dados conforme a LGPD. Leia a <Link href="/privacidade" className="font-semibold text-primary hover:underline">política de privacidade</Link>.
        </p>
      </div>
    </section>
  );
}

// Start e Ilimitado, em linha, logo abaixo dos 3 cartões principais: os 5 planos ficam à vista sem pesar a página.
function OutrosPlanos() {
  const outros = PLANOS_SITE.filter((p) => !PLANOS_DESTAQUE_LANDING.includes(p.codigo));
  return (
    <div className="mx-auto mt-8 grid max-w-3xl gap-3 sm:grid-cols-2">
      {outros.map((p) => (
        <Link
          key={p.codigo}
          href={`/cadastro?plano=${p.codigo}`}
          className="flex items-center justify-between gap-3 rounded-xl border border-black/[0.08] bg-white px-5 py-4 transition hover:border-primary/40 hover:shadow-sm"
        >
          <span>
            <span className="fonte-titulo block font-bold text-primary-escuro">{p.nome}</span>
            <span className="block text-sm text-text/65">{textoLimite(p.limiteEmpresas)}</span>
          </span>
          <span className="text-right">
            <span className="fonte-titulo block text-xl font-extrabold text-primary-escuro">{reais(p.precoMensal)}<span className="text-sm font-normal text-text/55">/mês</span></span>
            <span className="text-sm font-semibold text-primary">Quero o {p.nome} ›</span>
          </span>
        </Link>
      ))}
    </div>
  );
}

// Como funcionam teste, Grátis, planos pagos e anual. Regras em common/plano.ts e DuvidasPlanos.tsx.
function ComoFuncionaPlanos() {
  const linhas: [string, string][] = [
    ['14 dias de teste', 'Toda conta nova começa com todos os recursos liberados, com 1 empresa. Sem cartão.'],
    ['Depois do teste', 'Se você não escolher um plano, a conta passa sozinha para o Grátis. Nada é cobrado e nada é apagado.'],
    ['Grátis para sempre', '1 empresa, até 10 funcionários e PDF com a marca "Versão Teste".'],
    ['Planos pagos', 'Mudam pelo número de empresas e pelos recursos. Mensal, sem fidelidade. No anual você paga 10 meses e leva 12 (combinado pelo WhatsApp).'],
  ];
  return (
    <div className="mx-auto mt-8 max-w-3xl">
      <dl className="grid gap-x-6 gap-y-3 rounded-2xl bg-[#F2F7F7] p-5 text-sm sm:grid-cols-2 sm:p-6">
        {linhas.map(([t, d]) => (
          <div key={t}>
            <dt className="font-bold text-primary-escuro">{t}</dt>
            <dd className="mt-0.5 leading-relaxed text-text/70">{d}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-center text-sm">
        <Link href="/planos" className="font-semibold text-primary hover:underline">Comparar tudo o que vem em cada plano</Link>
        <span className="mx-2 text-text/30">·</span>
        <a href={linkWhatsApp(MENSAGENS.planos)} target="_blank" rel="noreferrer" className="font-semibold text-primary hover:underline">Ajuda para escolher pelo WhatsApp</a>
      </p>
    </div>
  );
}

// Quem está por trás do Safety Nexo (item 10 de 15/12). Só aparece com FUNDADORA.publicar (lib/fundadora.ts).
// Computador: foto à esquerda e texto à direita. Celular: um embaixo do outro. Sem foto, fica só o texto (nada vazio).
function Fundadora() {
  const f = FUNDADORA;
  return (
    <section id="fundadora" className="scroll-mt-16 bg-white">
      <div className={`mx-auto grid max-w-5xl items-center gap-10 px-5 py-12 sm:px-6 lg:py-16 ${f.foto ? 'md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]' : ''}`}>
        {f.foto && (
          <div className="relative mx-auto w-full max-w-sm">
            <div aria-hidden className="fundo-destaque absolute -inset-3 -z-0 translate-x-3 translate-y-3 rounded-[2rem] opacity-90" />
            <img src={f.foto} alt={f.nome} loading="lazy" className="relative aspect-[4/5] w-full rounded-[2rem] object-cover shadow-xl" />
          </div>
        )}
        <div className={f.foto ? '' : 'mx-auto max-w-3xl'}>
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-emerald-700">{f.titulo}</p>
          <h2 className="fonte-titulo mt-2 text-[1.75rem] font-bold leading-tight tracking-tight text-primary-escuro sm:text-4xl">{f.subtitulo}</h2>
          <p className="mt-5 font-semibold text-primary-escuro">{f.nome}</p>
          <p className="text-sm text-text/60">{f.cargo}</p>
          <div className="mt-5 space-y-3 text-base leading-relaxed text-text/75">
            {f.texto.map((t) => <p key={t}>{t}</p>)}
          </div>
          <blockquote className="mt-6 border-l-4 border-menta pl-4 text-lg font-semibold italic text-primary-escuro">{f.frase}</blockquote>
          <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className={`${assinatura.className} text-4xl leading-none text-primary`}>{f.assinatura}</p>
              <p className="mt-1 text-sm text-text/60">{f.assinaturaCargo}</p>
            </div>
            <a href={linkWhatsApp(MENSAGENS.cleude)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl border-2 border-primary px-5 py-2.5 text-sm font-semibold text-primary transition hover:bg-primary hover:text-white">
              <IconeWhatsApp className="h-4 w-4" /> Fale comigo
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
