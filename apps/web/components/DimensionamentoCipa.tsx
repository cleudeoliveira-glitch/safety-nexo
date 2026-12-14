'use client';

import { useCallback, useEffect, useState } from 'react';
import { Aviso, Botao, Campo, Cartao } from '@/components/ui';
import { buscarCipa, Cipa, Estabelecimento, estabelecimentos, gerarCipa, salvarArquivo, salvarCipa } from '@/lib/api';
import { Conclusao, conclusaoCipa, dimensionarCipa } from '@/lib/calculos/cipa';

const dataBr = (iso: string) => new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' });

// Explica o resultado em linguagem simples, já com as respostas sobre SESMT e MEI.
function ResumoCipa({ cipa, conclusao }: { cipa: Cipa; conclusao: Conclusao }) {
  const d = cipa.dimensionamento;
  if (conclusao === 'SEM_GRAU') {
    return <Aviso tipo="info">Falta confirmar o grau de risco. Informe o CNAE ou o grau nos dados da empresa para o sistema calcular a CIPA.</Aviso>;
  }
  if (conclusao === 'SEM_EMPREGADOS') {
    return <Aviso tipo="info">Falta confirmar o número de empregados do estabelecimento. Informe nos dados da empresa para o sistema calcular a CIPA.</Aviso>;
  }
  if (d.situacao === 'REPRESENTANTE') {
    return (
      <p className="text-sm">
        Com {cipa.numFuncionarios} empregado(s) no grau de risco {cipa.grauRisco}, a empresa <strong>não precisa de CIPA</strong> (passa a precisar a
        partir de {d.minimoParaCipa}).{' '}
        {conclusao === 'MEI'
          ? 'Como é MEI, também está dispensada de nomear o representante (item 5.4.13.2).'
          : conclusao === 'SESMT'
            ? 'Como é atendida por SESMT, ele cumpre as atribuições da CIPA e não precisa nomear representante (item 5.4.13.1).'
            : <>Ela deve <strong>nomear um representante</strong> entre os empregados para ajudar na prevenção (item 5.4.13).</>}
      </p>
    );
  }
  if (d.situacao !== 'CIPA') return null;
  const c = cipa.calendario;
  return (
    <div className="space-y-3 text-sm">
      <p>
        Com {cipa.numFuncionarios} empregado(s) no grau de risco {cipa.grauRisco}, a CIPA precisa de{' '}
        <strong>{d.efetivos} efetivo(s) e {d.suplentes} suplente(s) eleitos pelos empregados</strong>, e o mesmo número indicado pela empresa.
        {cipa.atendidaSesmt && ' Ter SESMT não dispensa a CIPA quando a empresa está no Quadro I.'}
      </p>
      {c && (
        <ul className="grid gap-2 md:grid-cols-4">
          {[
            ['Fim do mandato', c.fimMandato],
            ['Publicar edital até', c.convocacaoAte],
            ['Eleição até', c.eleicaoAte],
            ['Posse da nova gestão', c.posse],
          ].map(([rotulo, data]) => (
            <li key={rotulo} className="rounded-card border border-border bg-background px-3 py-2">
              <span className="block text-xs text-text/60">{rotulo}</span>
              <strong>{dataBr(data)}</strong>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Empresa com mais de um local: a CIPA de cada estabelecimento pelo Quadro I (NR-05, item 5.4.1).
// O dimensionamento de cima e o PDF continuam usando o número da empresa (o local principal).
function CipaPorLocal({ locais, grauEmpresa, sesmt, mei }: { locais: Estabelecimento[]; grauEmpresa: number | null; sesmt: boolean; mei: boolean }) {
  if (!locais.length) return null;
  return (
    <div className="mt-4 overflow-x-auto">
      <p className="mb-2 text-sm font-semibold text-primary">CIPA por estabelecimento (NR-05, item 5.4.1)</p>
      <table className="w-full text-sm">
        <thead><tr className="text-left text-text/60"><th className="py-1 pr-3">Local</th><th className="py-1 pr-3">Empregados</th><th className="py-1 pr-3">Grau</th><th className="py-1">O que precisa</th></tr></thead>
        <tbody>
          {locais.map((l) => {
            const grau = l.grauRisco ?? grauEmpresa;
            const d = dimensionarCipa(grau, l.numFuncionarios);
            const c = conclusaoCipa(d, l.numFuncionarios, { atendidaSesmt: sesmt, mei });
            const texto = c === 'SEM_GRAU' ? 'Falta o grau de risco' : c === 'SEM_EMPREGADOS' ? 'Falta o número de empregados'
              : c === 'CIPA' && d.situacao === 'CIPA' ? `CIPA: ${d.efetivos} efetivo(s) e ${d.suplentes} suplente(s) eleitos, mais os indicados`
              : c === 'MEI' ? 'Dispensada (MEI, 5.4.13.2)' : c === 'SESMT' ? 'SESMT cumpre o papel (5.4.13.1)' : 'Representante nomeado (5.4.13)';
            return <tr key={l.id} className="border-t border-border"><td className="py-1.5 pr-3 font-medium">{l.nome}</td><td className="py-1.5 pr-3">{l.numFuncionarios}</td><td className="py-1.5 pr-3">{grau ?? '—'}</td><td className="py-1.5">{texto}</td></tr>;
          })}
        </tbody>
      </table>
      <p className="mt-1 text-xs text-text/55">Os locais e os empregados de cada um ficam no cadastro da empresa, em Dados e responsáveis.</p>
    </div>
  );
}

// Dados usados na conta, de onde vieram e a regra aplicada.
function MemoriaCipa({ cipa, empresaId, cliente }: { cipa: Cipa; empresaId: string; cliente: boolean }) {
  return (
    <details className="mt-4 rounded-card border border-border bg-background px-3 py-2 text-sm">
      <summary className="cursor-pointer font-semibold text-primary">Memória de cálculo e base legal</summary>
      <ul className="mt-2 space-y-1 text-text/80">
        <li>Grau de risco: <strong>{cipa.grauRisco ?? 'não informado'}</strong> (NR-04, Anexo I, pelo CNAE da empresa).</li>
        <li>Empregados no estabelecimento: <strong>{cipa.numFuncionarios || 'não informado'}</strong>, número informado nos dados da empresa
          {!cliente && <> (<a className="font-semibold text-primary underline" href={`/empresas/${empresaId}#dados`}>mudar</a>)</>}. Filial com outro CNPJ entra como outra empresa.</li>
        {cipa.faixa && cipa.grauRisco && <li>Faixa usada: <strong>{cipa.faixa} empregados</strong>, linha do grau {cipa.grauRisco} do Quadro I da NR-05.</li>}
        <li>A CIPA é dimensionada por estabelecimento (NR-05, item 5.4.1). Se a empresa tem mais de um endereço, cadastre os locais em Dados e responsáveis: a conta de cada um aparece abaixo. Filial com CNPJ próprio também pode entrar como outra empresa.</li>
        <li>Abaixo do Quadro I: representante nomeado (item 5.4.13), dispensado se a empresa for atendida por SESMT (5.4.13.1) ou for MEI (5.4.13.2).</li>
        <li>Norma: NR-05, Portaria MTP nº 422/2021, com a prevenção do assédio da Lei 14.457/2022.</li>
      </ul>
    </details>
  );
}

// Dimensionamento da CIPA (NR-05): quantas pessoas, calendário do mandato e o PDF.
// Fica na tela da CIPA (consultoria) e no cadastro que a empresa cliente vê.
export function DimensionamentoCipa({ empresaId, nomeEmpresa, cliente, irParaEleicao }: {
  empresaId: string; nomeEmpresa: string; cliente: boolean; irParaEleicao?: () => void;
}) {
  const [cipa, setCipa] = useState<Cipa | null>(null);
  const [aviso, setAviso] = useState<{ tipo: 'erro' | 'ok'; texto: string } | null>(null);
  // Respostas da tela: o resultado muda na hora, antes de salvar.
  const [sesmt, setSesmt] = useState(false);
  const [mei, setMei] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [locais, setLocais] = useState<Estabelecimento[]>([]);
  useEffect(() => { if (!cliente) estabelecimentos.listar(empresaId).then(setLocais).catch(() => setLocais([])); }, [empresaId, cliente]);
  const carregar = useCallback(() => buscarCipa(empresaId).then((c) => { setCipa(c); setSesmt(c.atendidaSesmt); setMei(!!c.mei); }).catch((e: Error) => setAviso({ tipo: 'erro', texto: e.message })), [empresaId]);
  useEffect(() => { carregar(); }, [carregar]);

  if (!cipa) return aviso ? <Aviso tipo="erro">{aviso.texto}</Aviso> : null;
  const conclusao: Conclusao = cliente ? cipa.conclusao : conclusaoCipa(cipa.dimensionamento, cipa.numFuncionarios, { atendidaSesmt: sesmt, mei });
  const mudou = sesmt !== cipa.atendidaSesmt || mei !== !!cipa.mei;
  const texto = (d: FormData, campo: string) => String(d.get(campo) ?? '').trim();

  async function baixar() {
    try { salvarArquivo(await gerarCipa(empresaId), `CIPA-${nomeEmpresa}.pdf`); setAviso({ tipo: 'ok', texto: 'Dimensionamento da CIPA gerado.' }); }
    catch (e) { setAviso({ tipo: 'erro', texto: (e as Error).message }); }
  }

  return (
    <Cartao
      titulo="Dimensionamento da CIPA"
      id="cipa"
      acao={cipa.dimensionamento.situacao !== 'SEM_GRAU' && (
        <div className="flex flex-wrap gap-2">
          <Botao variante="secundario" onClick={baixar}>Baixar dimensionamento</Botao>
          {cipa.dimensionamento.situacao === 'CIPA' && !cliente && irParaEleicao && <Botao onClick={irParaEleicao}>Organizar eleição →</Botao>}
        </div>
      )}
    >
      {aviso && <div className="mb-3"><Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso></div>}
      {!cliente && cipa.dimensionamento.situacao !== 'SEM_GRAU' && (
        <fieldset className="mb-4 space-y-1 rounded-card border border-border px-3 py-2">
          <legend className="px-1 text-sm font-semibold text-primary">Antes do resultado, confirme</legend>
          <label className="flex min-h-[44px] items-center gap-2 text-sm">
            <input type="checkbox" checked={sesmt} onChange={(e) => setSesmt(e.target.checked)} className="h-5 w-5 accent-primary" />
            A empresa é atendida por SESMT (próprio ou compartilhado)
          </label>
          <label className="flex min-h-[44px] items-center gap-2 text-sm">
            <input type="checkbox" checked={mei} onChange={(e) => setMei(e.target.checked)} className="h-5 w-5 accent-primary" />
            A empresa é microempreendedor individual (MEI)
          </label>
        </fieldset>
      )}
      <ResumoCipa cipa={cipa} conclusao={conclusao} />
      {!cliente && mudou && <p className="mt-2 text-xs text-warning">O resultado acima já considera as respostas. Toque em Salvar CIPA para guardar.</p>}
      {!cliente && <CipaPorLocal locais={locais} grauEmpresa={cipa.grauRisco} sesmt={sesmt} mei={mei} />}
      <MemoriaCipa cipa={cipa} empresaId={empresaId} cliente={cliente} />
      {cipa.dimensionamento.situacao !== 'SEM_GRAU' && !cliente && (
        <form
          className="mt-4 grid gap-4 md:grid-cols-3"
          onSubmit={async (ev) => {
            ev.preventDefault();
            if (salvando) return;
            const d = new FormData(ev.currentTarget);
            setSalvando(true);
            try {
              await salvarCipa(empresaId, {
                atendidaSesmt: sesmt,
                mei,
                ...(texto(d, 'inicioMandato') ? { inicioMandato: texto(d, 'inicioMandato') } : {}),
                ...(d.has('representante') ? { representante: texto(d, 'representante') } : {}),
              });
              setAviso({ tipo: 'ok', texto: 'CIPA salva.' });
              await carregar();
            } catch (e) { setAviso({ tipo: 'erro', texto: (e as Error).message }); }
            finally { setSalvando(false); }
          }}
        >
          <Campo id="cipa-inicio" name="inicioMandato" type="date" rotulo={conclusao === 'REPRESENTANTE' ? 'Início da nomeação atual' : 'Início do mandato atual'}
            defaultValue={cipa.calendario?.inicioMandato.slice(0, 10) ?? ''} />
          {conclusao === 'REPRESENTANTE' && (
            <Campo id="cipa-representante" name="representante" rotulo="Representante nomeado" placeholder="Ex.: João Lima"
              defaultValue={cipa.representante ?? ''} />
          )}
          <div className="flex items-end justify-end md:col-span-3"><Botao type="submit" disabled={salvando}>{salvando ? 'Salvando...' : 'Salvar CIPA'}</Botao></div>
        </form>
      )}
    </Cartao>
  );
}
