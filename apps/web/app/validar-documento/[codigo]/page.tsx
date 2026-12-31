'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { DocumentoValidado, validarDocumento } from '@/lib/api';

const dataHora = (iso: string) => new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'long', timeStyle: 'short' });

// Resumo SHA-256 calculado no próprio navegador: o arquivo não sai do aparelho de quem confere.
async function resumoDoArquivo(arquivo: File): Promise<string> {
  const dados = await arquivo.arrayBuffer();
  const hash = await crypto.subtle.digest('SHA-256', dados);
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

const FAIXA = {
  REGISTRADO: ['bg-success text-white', 'Documento registrado no Safety Nexo'],
  SUBSTITUIDO: ['bg-warning text-white', 'Documento substituído por uma versão mais nova'],
  REVOGADO: ['bg-danger text-white', 'Documento revogado: não vale mais'],
} as const;

// Página pública aberta pelo QR Code do rodapé dos documentos (PGR, PCMSO, OS, APR...). Não precisa de login.
export default function ValidarDocumentoPage({ params }: { params: { codigo: string } }) {
  const codigo = decodeURIComponent(params.codigo);
  const [resultado, setResultado] = useState<DocumentoValidado | null | undefined>(undefined);
  const [erro, setErro] = useState('');
  const [conferencia, setConferencia] = useState<'igual' | 'diferente' | 'calculando' | null>(null);

  useEffect(() => {
    validarDocumento(codigo).then(setResultado).catch((e: Error) => setErro(e.message));
  }, [codigo]);

  async function conferir(arquivo: File | undefined) {
    if (!arquivo || !resultado?.hash) return;
    setConferencia('calculando');
    try { setConferencia((await resumoDoArquivo(arquivo)) === resultado.hash ? 'igual' : 'diferente'); }
    catch { setConferencia(null); setErro('Não foi possível ler o arquivo neste navegador.'); }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center p-6">
      <Image src="/logo.png" alt="Safety Nexo" width={120} height={48} className="mb-6 h-10 w-auto self-start" />
      <section className="rounded-card border border-border bg-white p-6 shadow-sm">
        <h1 className="text-xl font-semibold text-primary">Validação de documento</h1>
        <p className="mt-1 font-mono text-sm text-text/60">{codigo}</p>

        {erro && <p className="mt-4 text-sm text-danger">{erro}</p>}
        {resultado === undefined && !erro && <p className="mt-4 text-sm">Consultando…</p>}
        {resultado === null && (
          <p className="mt-4 rounded-card border border-danger px-4 py-3 text-sm text-danger">
            Código não localizado. Ele pode ter sido digitado errado ou o documento não foi emitido pelo Safety Nexo.
          </p>
        )}
        {resultado && (
          <>
            <p className={`mt-4 rounded-card px-4 py-3 text-center font-semibold ${FAIXA[resultado.situacao][0]}`}>{FAIXA[resultado.situacao][1]}</p>
            {resultado.situacao === 'SUBSTITUIDO' && (
              <p className="mt-3 text-sm">
                Em {dataHora(resultado.substituidoEm!)} saiu uma versão mais nova deste documento.
                {resultado.substituidoPor && <> Confira a versão atual: <Link href={`/validar-documento/${resultado.substituidoPor}`} className="font-mono font-semibold text-primary underline">{resultado.substituidoPor}</Link>.</>}
              </p>
            )}
            {resultado.situacao === 'REVOGADO' && (
              <p className="mt-3 text-sm">Revogado em {dataHora(resultado.revogadoEm!)}.{resultado.motivoRevogacao ? ` Motivo: ${resultado.motivoRevogacao}` : ''}</p>
            )}
            <dl className="mt-4 space-y-2 text-sm">
              {[
                ['Documento', resultado.titulo],
                ['Empresa', resultado.empresa ?? '—'],
                ['Elaborado por', resultado.consultoria],
                ['Responsável técnico', resultado.responsavel ?? '—'],
                ['Emitido em', dataHora(resultado.emitidoEm)],
                ['Páginas', resultado.paginas ? String(resultado.paginas) : '—'],
              ].map(([rotulo, valor]) => (
                <div key={rotulo} className="flex justify-between gap-4 border-b border-border pb-2">
                  <dt className="text-text/60">{rotulo}</dt>
                  <dd className="text-right font-medium">{valor}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-5 rounded-card border border-border bg-background p-4 text-sm">
              <p className="font-semibold text-primary">Conferir o arquivo</p>
              {resultado.hash ? (<>
                <p className="mt-1 text-text/70">Escolha o PDF que você recebeu. A conferência é feita aqui no seu aparelho: o arquivo não é enviado para lugar nenhum.</p>
                <label className="mt-3 inline-flex min-h-[44px] cursor-pointer items-center rounded-card border border-border bg-white px-4 font-semibold text-primary">
                  Escolher o PDF
                  <input type="file" accept="application/pdf,.pdf" className="sr-only" onChange={(e) => { conferir(e.target.files?.[0]); e.target.value = ''; }} />
                </label>
                {conferencia === 'calculando' && <p className="mt-3">Conferindo…</p>}
                {conferencia === 'igual' && <p className="mt-3 rounded-card bg-success/15 px-3 py-2 font-semibold text-success">Integridade verificada: o arquivo é exatamente o que foi emitido.</p>}
                {conferencia === 'diferente' && <p className="mt-3 rounded-card bg-danger/10 px-3 py-2 font-semibold text-danger">O arquivo não é igual ao emitido. Ele pode ter sido alterado, assinado ou salvo de novo depois da emissão.</p>}
              </>) : (
                <p className="mt-1 text-text/70">Este documento foi emitido antes da conferência de arquivo existir. Confira o título, a empresa, a data e o número de páginas.</p>
              )}
            </div>
            <p className="mt-4 text-xs text-text/60">
              Esta consulta mostra que o documento foi gerado e registrado no Safety Nexo. Ela não substitui assinatura digital nem diz que o documento tem validade jurídica.
            </p>
          </>
        )}
      </section>
    </main>
  );
}
