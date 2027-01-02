'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

// Carro-chefe da página inicial: os diferenciais do Safety Nexo mostrados em telas reais e documentos gerados, um por vez.
// Prints reais, tirados do sistema com a empresa de exemplo (dados fictícios). Computador: tela-*.webp; celular, sem a barra do sistema: topo-*-celular.webp.
// Regra da vitrine: o texto fica embaixo do print, nunca por cima. Uma ideia por tela, sem repetir frase.
// As telas ficam separadas por assunto (abas), para o carrossel não ficar comprido demais (pedido de 15/12).
// Passa sozinho dentro do assunto escolhido (pedido do Rodrigo em 24/11). Para enquanto o mouse está em cima; clicar nas setinhas,
// nos pontinhos ou arrastar no celular recomeça a contagem. Quem pediu menos movimento no aparelho não tem a passagem automática.
// Clicar no print abre a imagem grande.
//
// Vídeo: quando houver um vídeo real da tela (15 a 30 s), coloque o arquivo em public/vitrine/ e preencha `video` no item.
// Ele aparece no lugar do print, sem som e só toca quando a pessoa aperta o play. Sem vídeo, fica o print: nunca um espaço vazio.
const TEMPO_TELA = 5000;

type Tela = {
  nome: string;
  titulo: string;
  texto: string;
  computador?: string; // print do computador
  celular?: string; // print do celular (se não tiver, o celular mostra o do computador)
  documentos?: string[]; // páginas de documento lado a lado
  video?: { src: string; capa: string };
};

const GRUPOS: { nome: string; telas: Tela[] }[] = [
  {
    nome: 'Documentos',
    telas: [
      { nome: 'ghe', titulo: 'Preenche uma vez, vale para tudo', texto: 'Os riscos de cada setor e função vão sozinhos para PGR, PCMSO, LTCAT e OS.', computador: '/vitrine/tela-ghe.webp', celular: '/vitrine/topo-ghe-celular.webp' },
      { nome: 'pdf', titulo: 'Documento com a sua marca', texto: 'Logo do cliente e da sua consultoria, com QR code para conferir.', documentos: ['/vitrine/pgr-capa.webp', '/vitrine/doc-pcmso.webp', '/vitrine/doc-ltcat.webp'] },
      { nome: 'documentos', titulo: '36 modelos num lugar só', texto: 'Escolha o documento e ele já abre com os dados da empresa.', computador: '/vitrine/tela-documentos.webp', celular: '/vitrine/topo-documentos-celular.webp' },
    ],
  },
  {
    nome: 'Campo',
    telas: [
      { nome: 'epi-rosto', titulo: 'EPI entregue pelo rosto', texto: 'O trabalhador olha para a câmera e a entrega fica registrada com data e hora.', computador: '/vitrine/tela-epi-rosto.webp', celular: '/vitrine/topo-epi-rosto-celular.webp' },
      { nome: 'inspecao', titulo: 'Inspeção com foto', texto: 'Marque o que está fora do padrão e tire a foto ali mesmo, pelo celular.', computador: '/vitrine/tela-inspecao.webp', celular: '/vitrine/topo-inspecao-celular.webp' },
      { nome: 'luva-sol', titulo: 'Modo Luva e Sol', texto: 'Letra e botões maiores, com mais contraste, para usar de luva ou no sol forte.', celular: '/vitrine/topo-luva-sol-celular.webp' },
    ],
  },
  {
    nome: 'Prevenção',
    telas: [
      { nome: 'cipa', titulo: 'CIPA dimensionada sozinha', texto: 'Pelo CNAE e pelo número de empregados, com o quadro da NR-05.', computador: '/vitrine/tela-cipa.webp', celular: '/vitrine/topo-cipa-celular.webp' },
      { nome: 'psicossocial', titulo: 'Riscos psicossociais', texto: 'Questionário anônimo pelo celular, com resultado por setor e plano de ação.', computador: '/vitrine/tela-psicossocial.webp', celular: '/vitrine/topo-psicossocial-celular.webp' },
      { nome: 'relatos', titulo: 'Relatos e denúncias', texto: 'Cartaz com QR code: o trabalhador relata com foto, sem precisar se identificar.', computador: '/vitrine/tela-relatos.webp', celular: '/vitrine/topo-relatos-celular.webp' },
      { nome: 'plano-acao', titulo: 'Plano de ação num quadro só', texto: 'O que vem de relatos, inspeções e investigações, com prazo e responsável.', computador: '/vitrine/tela-plano-acao.webp', celular: '/vitrine/topo-plano-acao-celular.webp' },
    ],
  },
  {
    nome: 'Treinamentos',
    telas: [
      { nome: 'slides', titulo: 'Treinamento pronto', texto: 'Slides das NRs, roteiro do instrutor e prova, prontos para aplicar.', computador: '/vitrine/tela-slides.webp', celular: '/vitrine/topo-slides-celular.webp' },
    ],
  },
  {
    nome: 'Rotina',
    telas: [
      { nome: 'rotina', titulo: 'Sua rotina de hoje', texto: 'Vencimentos, pendências e o botão Resolver, que leva direto para a tela certa.', computador: '/vitrine/tela-rotina.webp', celular: '/vitrine/topo-rotina-celular.webp' },
    ],
  },
];

export function TelasPorDentro() {
  const [grupo, setGrupo] = useState(0);
  const [atual, setAtual] = useState(0);
  const [ampliada, setAmpliada] = useState<string | null>(null);
  const toque = useRef<number | null>(null);
  const [parado, setParado] = useState(false);
  const [mexeu, setMexeu] = useState(0);
  const TELAS = GRUPOS[grupo].telas;
  const ir = useCallback((i: number) => {
    setMexeu((m) => m + 1);
    setAtual(((i % TELAS.length) + TELAS.length) % TELAS.length);
  }, [TELAS.length]);

  useEffect(() => {
    if (parado || ampliada || TELAS.length < 2 || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const t = window.setTimeout(() => setAtual((a) => (a + 1) % TELAS.length), TEMPO_TELA);
    return () => window.clearTimeout(t);
  }, [atual, parado, mexeu, ampliada, TELAS.length]);

  useEffect(() => {
    if (!ampliada) return;
    const fechar = (e: KeyboardEvent) => e.key === 'Escape' && setAmpliada(null);
    window.addEventListener('keydown', fechar);
    return () => window.removeEventListener('keydown', fechar);
  }, [ampliada]);

  const t = TELAS[atual] ?? TELAS[0];

  return (
    <div>
      <div role="tablist" aria-label="Assuntos" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0">
        {GRUPOS.map((g, i) => (
          <button
            key={g.nome}
            type="button"
            role="tab"
            aria-selected={i === grupo}
            onClick={() => { setGrupo(i); setAtual(0); setMexeu((m) => m + 1); }}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${
              i === grupo ? 'bg-primary text-white shadow-sm' : 'bg-white text-primary/80 ring-1 ring-primary/15 hover:ring-primary/40'
            }`}
          >
            {g.nome}
          </button>
        ))}
      </div>

      <div
        className="mt-6"
        aria-roledescription="carrossel"
        aria-label={`Telas do Safety Nexo: ${GRUPOS[grupo].nome}`}
        onMouseEnter={() => setParado(true)}
        onMouseLeave={() => setParado(false)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') ir(atual + 1);
          if (e.key === 'ArrowLeft') ir(atual - 1);
        }}
        onTouchStart={(e) => (toque.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (toque.current === null) return;
          const dx = e.changedTouches[0].clientX - toque.current;
          toque.current = null;
          if (Math.abs(dx) > 50) ir(atual + (dx < 0 ? 1 : -1));
        }}
      >
        <div className="overflow-hidden">
          <div key={grupo} className="flex transition-transform duration-500 ease-out" style={{ transform: `translateX(-${atual * 100}%)` }}>
            {TELAS.map((x, k) => (
              <div key={x.nome} className={`flex w-full shrink-0 justify-center px-1 transition-opacity duration-500 ${atual === k ? 'opacity-100' : 'opacity-0'}`} aria-hidden={atual !== k}>
                <Midia tela={x} ampliar={setAmpliada} />
              </div>
            ))}
          </div>
        </div>

        <p className="mx-auto mt-6 max-w-xl text-center text-base text-text/75 sm:text-lg" aria-live="polite">
          <strong className="text-primary-escuro">{t.titulo}.</strong> {t.texto}
        </p>

        {TELAS.length > 1 && (
          <div className="mt-5 flex items-center justify-center gap-3">
            <BotaoSeta lado="esquerda" onClick={() => ir(atual - 1)} />
            <div className="flex gap-2">
              {TELAS.map((x, i) => (
                <button
                  key={x.nome}
                  type="button"
                  onClick={() => ir(i)}
                  aria-label={`Ver ${x.titulo}`}
                  aria-current={i === atual}
                  className={`h-2.5 rounded-full transition-all ${i === atual ? 'w-8 bg-primary' : 'w-2.5 bg-primary/25 hover:bg-primary/50'}`}
                />
              ))}
            </div>
            <BotaoSeta lado="direita" onClick={() => ir(atual + 1)} />
          </div>
        )}
      </div>

      {ampliada && (
        <div role="dialog" aria-modal="true" aria-label="Imagem ampliada" className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-8" onClick={() => setAmpliada(null)}>
          <img src={ampliada} alt="Tela do Safety Nexo ampliada" className="max-h-full max-w-full rounded-lg bg-white shadow-2xl" />
          <button type="button" onClick={() => setAmpliada(null)} className="absolute right-3 top-3 rounded-full bg-white/90 px-4 py-2 text-sm font-semibold text-primary-escuro shadow">
            Fechar
          </button>
        </div>
      )}
    </div>
  );
}

// O print (ou vídeo) de uma tela, em moldura de computador e de celular.
function Midia({ tela: x, ampliar }: { tela: Tela; ampliar: (src: string) => void }) {
  const alt = `${x.titulo}: ${x.texto}`;
  if (x.documentos) {
    return (
      <div className="flex w-full max-w-4xl items-start justify-center gap-3 py-2 sm:gap-6">
        {x.documentos.map((d, i) => (
          <button key={d} type="button" onClick={() => ampliar(d)} className={`w-[31%] max-w-[260px] cursor-zoom-in ${i === 1 ? 'mt-6' : ''}`} aria-label={`Ampliar ${x.titulo}, página ${i + 1}`}>
            <img src={d} alt={`${x.titulo}: página ${i + 1}`} loading="lazy" className="w-full rounded-md bg-white shadow-xl ring-1 ring-black/10" />
          </button>
        ))}
      </div>
    );
  }
  if (x.video) {
    return (
      <video controls muted playsInline preload="none" poster={x.video.capa} className="w-full max-w-4xl rounded-xl border border-black/10 bg-black shadow-xl">
        <source src={x.video.src} type="video/mp4" />
      </video>
    );
  }
  const celular = x.celular ?? x.computador!;
  return (
    <>
      {x.computador ? (
        <button type="button" onClick={() => ampliar(x.computador!)} aria-label={`Ampliar: ${x.titulo}`} className="hidden w-full cursor-zoom-in overflow-hidden rounded-xl border border-black/10 bg-white text-left shadow-[0_30px_60px_-25px_rgba(8,47,58,0.4)] md:block">
          <div className="flex items-center gap-1.5 border-b border-border bg-[#F4F6F8] px-3 py-2" aria-hidden>
            <span className="h-2.5 w-2.5 rounded-full bg-[#E5E7EB]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#E5E7EB]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#E5E7EB]" />
          </div>
          <img src={x.computador} alt={alt} loading="lazy" className="block w-full" />
        </button>
      ) : null}
      <button type="button" onClick={() => ampliar(celular)} aria-label={`Ampliar: ${x.titulo}`} className={`cursor-zoom-in ${x.computador ? 'md:hidden' : ''}`}>
        <img
          src={celular}
          alt={alt}
          loading="lazy"
          className="block max-h-[62svh] w-auto max-w-full rounded-2xl border border-black/10 bg-white shadow-[0_20px_40px_-18px_rgba(8,47,58,0.45)] md:max-h-[520px]"
        />
      </button>
    </>
  );
}

function BotaoSeta({ lado, onClick }: { lado: 'esquerda' | 'direita'; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={lado === 'esquerda' ? 'Tela anterior' : 'Próxima tela'}
      className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-primary/70 ring-1 ring-primary/15 transition hover:text-primary hover:ring-primary/40"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {lado === 'esquerda' ? <path d="M15 18l-6-6 6-6" /> : <path d="M9 6l6 6-6 6" />}
      </svg>
    </button>
  );
}
