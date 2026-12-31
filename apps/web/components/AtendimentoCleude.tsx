'use client';

import { useEffect, useRef, useState } from 'react';
import { FUNDADORA } from '@/lib/fundadora';
import { linkWhatsApp, MENSAGENS } from '@/lib/whatsapp';

// Atendimento da página inicial: botão discreto no canto, com a personagem da Cleude (quando a imagem chegar).
// Pedido de 15/12 (item 9). Regras: não abre o WhatsApp sozinho, não manda mensagem sozinho, sem som,
// sem fingir conversa ao vivo, e o balão de boas-vindas aparece uma vez só (quem fecha não vê de novo).
// É o único botão flutuante da página inicial: o WhatsApp flutuante normal não aparece aqui (WhatsAppDuvidas.tsx).
// Preparado para, no futuro, a mesma personagem aparecer em tutoriais (a imagem vem de lib/fundadora.ts).
const CHAVE_BALAO = 'safety-nexo:balao-cleude';
const ESPERA_BALAO = 4000;

type Opcao = { texto: string; href: string; whatsapp?: boolean };
const OPCOES: Opcao[] = [
  { texto: 'Quero conhecer o Safety Nexo', href: '#por-dentro' },
  { texto: 'Quero testar gratuitamente', href: '/cadastro?plano=FREE' },
  { texto: 'Quero conhecer os planos', href: '#planos' },
  { texto: 'Preciso de suporte', href: linkWhatsApp(MENSAGENS.suporte), whatsapp: true },
  { texto: 'Quero falar com a Cleude', href: linkWhatsApp(MENSAGENS.cleude), whatsapp: true },
];

export function AtendimentoCleude() {
  const [balao, setBalao] = useState(false);
  const [aberto, setAberto] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);

  // Balão de boas-vindas: uma vez por visitante, alguns segundos depois de abrir a página.
  useEffect(() => {
    let visto = false;
    try { visto = localStorage.getItem(CHAVE_BALAO) === '1'; } catch { /* sem memória no aparelho */ }
    if (visto) return;
    // No celular, o balão só aparece depois que a pessoa passa do topo, para não cobrir os botões principais.
    let tempoPassou = false;
    const podeMostrar = () => window.innerWidth >= 768 || window.scrollY > window.innerHeight * 0.7;
    const tentar = () => { if (tempoPassou && podeMostrar()) { setBalao(true); window.removeEventListener('scroll', tentar); } };
    const t = window.setTimeout(() => { tempoPassou = true; tentar(); }, ESPERA_BALAO);
    window.addEventListener('scroll', tentar, { passive: true });
    return () => { window.clearTimeout(t); window.removeEventListener('scroll', tentar); };
  }, []);

  const dispensar = () => {
    setBalao(false);
    try { localStorage.setItem(CHAVE_BALAO, '1'); } catch { /* sem memória no aparelho */ }
  };

  // Fecha o menu com Esc ou tocando fora dele.
  useEffect(() => {
    if (!aberto) return;
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && setAberto(false);
    const fora = (e: MouseEvent) => { if (caixa.current && !caixa.current.contains(e.target as Node)) setAberto(false); };
    window.addEventListener('keydown', tecla);
    window.addEventListener('mousedown', fora);
    return () => { window.removeEventListener('keydown', tecla); window.removeEventListener('mousedown', fora); };
  }, [aberto]);

  return (
    <div ref={caixa} className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3 print:hidden sm:bottom-6 sm:right-6">
      {aberto && (
        <div role="menu" aria-label="Como posso ajudar?" className="animar-entrada w-[min(19rem,calc(100vw-2rem))] overflow-hidden rounded-2xl bg-white shadow-[0_20px_50px_-15px_rgba(8,47,58,0.45)] ring-1 ring-black/5">
          <div className="fundo-destaque px-4 py-3 text-white">
            <p className="text-sm font-semibold">Oi! Sou a Cleude, idealizadora do Safety Nexo.</p>
            <p className="text-xs text-white/80">Escolha uma opção:</p>
          </div>
          <ul className="py-1">
            {OPCOES.map((o) => (
              <li key={o.texto}>
                <a
                  role="menuitem"
                  href={o.href}
                  target={o.whatsapp ? '_blank' : undefined}
                  rel={o.whatsapp ? 'noreferrer' : undefined}
                  onClick={() => setAberto(false)}
                  className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm font-medium text-primary-escuro transition hover:bg-[#F2F7F7]"
                >
                  {o.texto}
                  <span className={`text-xs ${o.whatsapp ? 'text-[#128C4B]' : 'text-text/40'}`}>{o.whatsapp ? 'WhatsApp' : '›'}</span>
                </a>
              </li>
            ))}
          </ul>
          <a href={linkWhatsApp(MENSAGENS.conhecer)} target="_blank" rel="noreferrer" onClick={() => setAberto(false)} className="block border-t border-black/5 px-4 py-2.5 text-xs text-text/60 hover:text-primary">
            Prefere conversar? <span className="font-semibold text-[#128C4B]">Chame no WhatsApp</span>
          </a>
        </div>
      )}

      {balao && !aberto && (
        <div className="animar-entrada relative max-w-[15rem] rounded-2xl rounded-br-md bg-white py-3 pl-4 pr-8 text-sm text-primary-escuro shadow-[0_12px_30px_-12px_rgba(8,47,58,0.45)] ring-1 ring-black/5">
          <button type="button" onClick={() => { dispensar(); setAberto(true); }} className="text-left">
            Oi! Sou a Cleude, idealizadora do Safety Nexo. Posso te ajudar?
          </button>
          <button type="button" onClick={dispensar} aria-label="Fechar mensagem" className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full text-text/40 hover:bg-black/5 hover:text-text/70">
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={() => { dispensar(); setAberto((a) => !a); }}
        aria-expanded={aberto}
        aria-haspopup="menu"
        aria-label={aberto ? 'Fechar atendimento' : 'Atendimento: fale com a Cleude'}
        title="Fale com a Cleude"
        className={`flex items-center justify-center rounded-full shadow-lg shadow-black/20 transition hover:scale-105 ${
          FUNDADORA.personagem ? 'h-16 w-16 bg-white ring-2 ring-menta' : 'h-14 w-14 bg-primary-escuro text-menta ring-2 ring-menta/60'
        }`}
      >
        {aberto ? (
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
        ) : FUNDADORA.personagem ? (
          <img src={FUNDADORA.personagem} alt="" className="h-full w-full rounded-full object-cover object-top" />
        ) : (
          // Enquanto a imagem da personagem não chega: balão de conversa nas cores da marca.
          <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" />
            <path d="M8.5 12h.01M12 12h.01M15.5 12h.01" strokeWidth={2.6} />
          </svg>
        )}
      </button>
    </div>
  );
}
