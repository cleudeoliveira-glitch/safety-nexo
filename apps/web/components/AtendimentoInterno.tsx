'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ABRIR_AJUDA } from '@/components/AjudaDaTela';
import { FUNDADORA } from '@/lib/fundadora';
import { guiaDoEndereco } from '@/lib/ajudaTelas';
import { linkWhatsApp, MENSAGENS } from '@/lib/whatsapp';

// Atendimento dentro do sistema, com a mesma personagem da Cleude da página inicial (pedido de 02/01/2027).
// Fica no canto de baixo, à direita, e só nas telas de consulta (painel, plano, todas as empresas, central de ajuda).
// Nas telas de preenchimento não aparece, para não cobrir o "Salvar" nem o teclado do celular (regra de 10/11).
// Onde ele aparece, toma o lugar do botão verde do WhatsApp: um botão só no canto.
// O "Como usar esta tela?" do alto de cada tela continua lá; aqui é só mais um caminho para ele.
// Regras iguais às da página inicial: não abre o WhatsApp sozinho, não manda nada sozinho, sem som.
export const TELAS_COM_ATENDIMENTO = ['/', '/plano', '/geral', '/ajuda'];

const CHAVE_BALAO = 'safety-nexo:balao-interno';
const ESPERA = 3000;
const DURACAO = 9000;

export function AtendimentoInterno({ caminho }: { caminho: string }) {
  const [balao, setBalao] = useState(false);
  const [aberto, setAberto] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const temGuia = !!guiaDoEndereco(caminho);

  // "Posso ajudar?" aparece sozinho uma vez por dia, some depois de alguns segundos.
  useEffect(() => {
    const hoje = new Date().toISOString().slice(0, 10);
    let visto = '';
    try { visto = localStorage.getItem(CHAVE_BALAO) ?? ''; } catch { /* sem memória no aparelho */ }
    if (visto === hoje) return;
    const mostrar = window.setTimeout(() => {
      setBalao(true);
      try { localStorage.setItem(CHAVE_BALAO, hoje); } catch { /* ok */ }
    }, ESPERA);
    const esconder = window.setTimeout(() => setBalao(false), ESPERA + DURACAO);
    return () => { window.clearTimeout(mostrar); window.clearTimeout(esconder); };
  }, []);

  useEffect(() => setAberto(false), [caminho]);

  // Fecha com Esc ou tocando fora.
  useEffect(() => {
    if (!aberto) return;
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && setAberto(false);
    const fora = (e: MouseEvent) => { if (caixa.current && !caixa.current.contains(e.target as Node)) setAberto(false); };
    window.addEventListener('keydown', tecla);
    window.addEventListener('mousedown', fora);
    return () => { window.removeEventListener('keydown', tecla); window.removeEventListener('mousedown', fora); };
  }, [aberto]);

  const item = 'flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left text-sm font-medium text-primary-escuro transition hover:bg-[#F2F7F7]';

  return (
    <div ref={caixa} className="fixed bottom-4 right-4 z-30 flex flex-col items-end gap-3 print:hidden sm:bottom-6 sm:right-6">
      {aberto && (
        <div role="menu" aria-label="Posso ajudar?" className="animar-entrada w-[min(18rem,calc(100vw-2rem))] overflow-hidden rounded-2xl bg-white shadow-[0_20px_50px_-15px_rgba(8,47,58,0.45)] ring-1 ring-black/5">
          <div className="fundo-destaque px-4 py-3 text-white">
            <p className="text-sm font-semibold">Oi! Posso ajudar?</p>
            <p className="text-xs text-white/80">Escolha uma opção:</p>
          </div>
          <ul className="py-1">
            {temGuia && (
              <li>
                <button type="button" role="menuitem" className={item} onClick={() => { setAberto(false); window.dispatchEvent(new Event(ABRIR_AJUDA)); }}>
                  Como usar esta tela? <span className="text-xs text-text/40">›</span>
                </button>
              </li>
            )}
            <li>
              <Link role="menuitem" href="/ajuda" className={item} onClick={() => setAberto(false)}>
                Central de ajuda <span className="text-xs text-text/40">›</span>
              </Link>
            </li>
            <li>
              <a role="menuitem" href={linkWhatsApp(MENSAGENS.suporte)} target="_blank" rel="noreferrer" className={item} onClick={() => setAberto(false)}>
                Suporte pelo WhatsApp <span className="text-xs text-[#128C4B]">WhatsApp</span>
              </a>
            </li>
            <li>
              <Link role="menuitem" href={`/suporte?tela=${encodeURIComponent(caminho)}`} className={item} onClick={() => setAberto(false)}>
                Relatar um problema <span className="text-xs text-text/40">›</span>
              </Link>
            </li>
          </ul>
        </div>
      )}

      {balao && !aberto && (
        <div className="animar-entrada relative rounded-2xl rounded-br-md bg-white py-2.5 pl-4 pr-8 text-sm font-medium text-primary-escuro shadow-[0_12px_30px_-12px_rgba(8,47,58,0.45)] ring-1 ring-black/5">
          <button type="button" onClick={() => { setBalao(false); setAberto(true); }}>Posso ajudar?</button>
          <button type="button" onClick={() => setBalao(false)} aria-label="Fechar mensagem" className="absolute right-1.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-text/40 hover:bg-black/5 hover:text-text/70">
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={() => { setBalao(false); setAberto((a) => !a); }}
        aria-expanded={aberto}
        aria-haspopup="menu"
        aria-label={aberto ? 'Fechar atendimento' : 'Atendimento: posso ajudar?'}
        title="Posso ajudar?"
        className={`flex items-center justify-center rounded-full shadow-lg shadow-black/20 transition hover:scale-105 ${
          FUNDADORA.personagem ? 'h-14 w-14 bg-white ring-2 ring-menta' : 'h-14 w-14 bg-primary-escuro text-menta ring-2 ring-menta/60'
        }`}
      >
        {aberto ? (
          <svg viewBox="0 0 24 24" className="h-6 w-6 text-primary-escuro" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
        ) : FUNDADORA.personagem ? (
          <img src={FUNDADORA.personagem} alt="" className="h-full w-full rounded-full object-cover object-top" />
        ) : (
          <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" />
            <path d="M8.5 12h.01M12 12h.01M15.5 12h.01" strokeWidth={2.6} />
          </svg>
        )}
      </button>
    </div>
  );
}
