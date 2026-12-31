'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { COR_SITUACAO } from '@/components/CarteirinhaColaborador';
import { carteirinha, type CarteirinhaPublica } from '@/lib/api';

const data = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' }) : '—');
const dataHora = (iso: string) => new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' });

// Página aberta pelo QR code da carteirinha digital. Não precisa de login.
// Mostra só nome, função, matrícula, empresa, foto (se autorizada) e a situação dos treinamentos. Nada de CPF ou saúde.
export default function CarteirinhaPublicaPage({ params }: { params: { token: string } }) {
  const [c, setC] = useState<CarteirinhaPublica | null>(null);
  const [erro, setErro] = useState('');

  useEffect(() => { carteirinha.consultar(params.token).then(setC).catch((e: Error) => setErro(e.message)); }, [params.token]);

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col p-5">
      <Image src="/logo.png" alt="Safety Nexo" width={120} height={48} className="mb-5 h-9 w-auto self-start" />
      {erro && <p className="rounded-card border border-danger px-4 py-3 text-sm text-danger">{erro} Se a carteirinha foi trocada, peça a nova à empresa.</p>}
      {!c && !erro && <p className="text-sm">Consultando…</p>}
      {c && (
        <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
          <div className="fundo-destaque px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white">Carteirinha de SST · {c.empresa}</div>
          {c.exemplo && <p className="bg-yellow-100 px-4 py-2 text-xs font-semibold text-yellow-800">Empresa de exemplo, com dados fictícios.</p>}
          <div className="flex gap-4 p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {c.foto ? <img src={c.foto} alt={`Foto de ${c.nome}`} className="h-24 w-20 shrink-0 rounded-lg object-cover" /> : null}
            <div className="min-w-0">
              <h1 className="text-lg font-bold leading-tight text-primary-escuro">{c.nome}</h1>
              <p className="text-sm text-text/75">{c.cargo}</p>
              {c.matricula && <p className="text-sm text-text/60">Matrícula {c.matricula}</p>}
              <p className="text-sm text-text/60">Carteirinha emitida em {data(c.emitidaEm)}</p>
            </div>
          </div>

          {c.desligado ? (
            <p className="mx-4 mb-4 rounded-card border border-danger px-4 py-3 text-sm font-semibold text-danger">Esta pessoa não trabalha mais na empresa. A carteirinha não vale.</p>
          ) : (
            <div className="border-t border-border px-4 py-3">
              <h2 className="mb-2 text-sm font-semibold">Situação dos treinamentos</h2>
              {c.capacitacoes.length === 0 ? (
                <p className="text-sm text-text/60">Nenhum treinamento registrado.</p>
              ) : (
                <ul className="divide-y divide-border text-sm">
                  {c.capacitacoes.map((x) => (
                    <li key={`${x.norma}-${x.nome}`} className="py-2">
                      <p className="flex items-center gap-2 font-medium"><span className={`h-2.5 w-2.5 shrink-0 rounded-full ${COR_SITUACAO[x.situacao].ponto}`} aria-hidden />{x.norma ? `${x.norma} · ` : ''}{x.nome}</p>
                      <p className={`pl-[1.125rem] text-xs font-semibold ${COR_SITUACAO[x.situacao].texto}`}>
                        {COR_SITUACAO[x.situacao].rotulo} · feito em {data(x.realizadoEm)}{x.validade ? ` · válido até ${data(x.validade)}` : ''}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          <p className="border-t border-border bg-[#F7FAFA] px-4 py-3 text-xs text-text/60">
            Consultado em {dataHora(c.consultadoEm)}. Mostra os registros de treinamento feitos no sistema e não substitui a autorização formal da empresa nem os documentos obrigatórios.
          </p>
        </section>
      )}
    </main>
  );
}
