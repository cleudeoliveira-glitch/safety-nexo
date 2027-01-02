'use client';

import { useEffect, useState } from 'react';
import { Aviso, Botao, Cartao } from '@/components/ui';
import { carteirinha as api, salvarArquivo, type Carteirinha, type SituacaoCapacitacao } from '@/lib/api';

// Carteirinha digital na tela do colaborador (pedido de 15/12, item 14). Sem menu novo e sem cadastro novo:
// usa o cadastro do colaborador, a foto da lista de assinatura (só se autorizada) e os treinamentos registrados.
export const COR_SITUACAO: Record<SituacaoCapacitacao, { ponto: string; texto: string; rotulo: string }> = {
  VIGENTE: { ponto: 'bg-green-600', texto: 'text-green-700', rotulo: 'Em dia' },
  VENCENDO: { ponto: 'bg-yellow-500', texto: 'text-yellow-700', rotulo: 'Vence em breve' },
  VENCIDO: { ponto: 'bg-red-600', texto: 'text-red-700', rotulo: 'Vencido' },
  SEM_VALIDADE: { ponto: 'bg-gray-400', texto: 'text-text/60', rotulo: 'Sem validade informada' },
};
const data = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' }) : '—');

export function CarteirinhaColaborador({ empresaId, colaboradorId, foto }: { empresaId: string; colaboradorId: string; foto: string | null }) {
  const [c, setC] = useState<Carteirinha | null>(null);
  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null);

  useEffect(() => { api.ver(empresaId, colaboradorId).then(setC).catch(() => setC(null)); }, [empresaId, colaboradorId]);

  async function agir(fn: () => Promise<Carteirinha>, ok?: string) {
    try { setC(await fn()); setAviso(ok ? { tipo: 'ok', texto: ok } : null); } catch (e) { setAviso({ tipo: 'erro', texto: (e as Error).message }); }
  }

  if (!c) return null;
  const iniciais = c.nome.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();

  return (
    <Cartao titulo="Carteirinha digital">
      <p className="mb-4 text-sm text-text/70">
        Mostra os treinamentos do colaborador com a situação de cada um. O QR code abre a situação atualizada, sem CPF nem dados de saúde.
        Serve para conferir os registros e não substitui a autorização formal da empresa.
      </p>

      <div className="grid gap-5 md:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        {/* Prévia da frente da carteirinha */}
        <div className="overflow-hidden rounded-2xl border border-border shadow-sm">
          <div className="fundo-destaque flex items-center justify-between px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-white">
            <span className="truncate">{c.empresa}</span><span>Carteirinha de SST</span>
          </div>
          <div className="flex gap-3 p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {c.mostrarFoto && foto ? <img src={foto} alt="" className="h-20 w-16 shrink-0 rounded-lg object-cover" /> : <span className="flex h-20 w-16 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-lg font-bold text-primary">{iniciais}</span>}
            <div className="min-w-0 text-sm">
              <p className="font-bold leading-tight text-primary-escuro">{c.nome}</p>
              <p className="text-text/70">{c.cargo}</p>
              {c.matricula && <p className="text-text/60">Matrícula {c.matricula}</p>}
              <p className="text-text/60">Emitida em {data(c.emitidaEm)}</p>
            </div>
          </div>
        </div>

        <div>
          <p className="mb-2 text-sm font-semibold">Capacitações</p>
          {c.capacitacoes.length === 0 ? (
            <p className="text-sm text-text/60">Nenhum treinamento registrado. Eles entram sozinhos quando o colaborador participa de uma turma em Treinamentos.</p>
          ) : (
            <ul className="divide-y divide-border text-sm">
              {c.capacitacoes.map((x) => (
                <li key={`${x.norma}-${x.nome}`} className="flex flex-wrap items-center justify-between gap-2 py-1.5">
                  <span className="flex items-center gap-2"><span className={`h-2.5 w-2.5 rounded-full ${COR_SITUACAO[x.situacao].ponto}`} aria-hidden />{x.norma ? `${x.norma} · ` : ''}{x.nome}</span>
                  <span className={`text-xs font-semibold ${COR_SITUACAO[x.situacao].texto}`}>{COR_SITUACAO[x.situacao].rotulo}{x.validade ? ` · até ${data(x.validade)}` : ''}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {aviso && <div className="mt-4"><Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso></div>}

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {c.desligado ? (
          <p className="text-sm text-text/60">Colaborador desligado: a carteirinha não vale mais.</p>
        ) : !c.ativa ? (
          <Botao onClick={() => agir(() => api.emitir(empresaId, colaboradorId), 'Carteirinha emitida. Baixe o PDF para imprimir ou mande o link.')}>Emitir carteirinha</Botao>
        ) : (
          <>
            <Botao onClick={async () => { try { salvarArquivo(await api.pdf(empresaId, colaboradorId), `Carteirinha-${c.nome}.pdf`); } catch (e) { setAviso({ tipo: 'erro', texto: (e as Error).message }); } }}>Baixar PDF para imprimir</Botao>
            <Botao variante="secundario" onClick={() => c.link && window.open(c.link, '_blank')}>Ver no celular</Botao>
            <Botao variante="secundario" onClick={() => c.link && navigator.clipboard?.writeText(c.link).then(() => setAviso({ tipo: 'ok', texto: 'Link copiado.' }))}>Copiar link</Botao>
            <Botao variante="secundario" onClick={() => agir(() => api.emitir(empresaId, colaboradorId), 'Data de emissão atualizada. O QR code continua o mesmo.')}>Atualizar emissão</Botao>
            <button
              type="button"
              className="px-2 text-sm font-semibold text-danger hover:underline"
              onClick={() => { if (window.confirm('Cancelar a carteirinha? O QR code atual para de funcionar na hora. Se emitir de novo, sai um QR novo.')) agir(() => api.cancelar(empresaId, colaboradorId), 'Carteirinha cancelada. O QR antigo não abre mais.'); }}
            >
              Cancelar carteirinha
            </button>
          </>
        )}
      </div>

      {!c.desligado && (
        <label className="mt-4 flex items-start gap-2 text-sm text-text/70">
          <input type="checkbox" className="mt-1" checked={c.mostrarFoto && c.temFoto} disabled={!c.temFoto} onChange={(e) => agir(() => api.foto(empresaId, colaboradorId, e.target.checked))} />
          <span>
            Mostrar a foto na carteirinha e na consulta pelo QR code (o colaborador autorizou).
            {!c.temFoto && <> Primeiro coloque a foto em &quot;Foto para a lista de assinatura&quot;.</>} A foto do reconhecimento facial nunca é usada aqui.
          </span>
        </label>
      )}
    </Cartao>
  );
}
