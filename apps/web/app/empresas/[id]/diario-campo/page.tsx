'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { reduzirFoto } from '@/components/Foto';
import { AreaTexto, Aviso, Botao, Campo, Cartao } from '@/components/ui';
import {
  buscarEmpresa, diarioCampo as api, estabelecimentos, fotoInspecao, salvarArquivo,
  type ColetaDiario, type DadosDiario, type DiarioCampo, type Empresa, type FotoDiarioTela, type ItemDiario, type ParteDiario,
} from '@/lib/api';
import { lerPendentes } from '@/lib/campo';
import { VOLTOU_PARA_CORRIGIR } from '@/lib/previa';
import { lerUsuario } from '@/lib/sessao';

const hoje = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const br = (iso: string | null | undefined) => (iso ? iso.slice(0, 10).split('-').reverse().join('/') : '—');
const quando = (iso: string) => new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

const PARTES: { id: ParteDiario; nome: string; conta: (c: ColetaDiario['contagem']) => number }[] = [
  { id: 'DDS', nome: 'DDS', conta: (c) => c.dds },
  { id: 'APR', nome: 'APR', conta: (c) => c.aprs },
  { id: 'PT', nome: 'Permissões de trabalho', conta: (c) => c.pts },
  { id: 'INSPECAO', nome: 'Inspeções e checklists', conta: (c) => c.inspecoes },
  { id: 'DESVIOS', nome: 'Desvios encontrados', conta: (c) => c.desvios },
  { id: 'EPI', nome: 'EPIs entregues', conta: (c) => c.epis },
  { id: 'TREINAMENTO', nome: 'Treinamentos', conta: (c) => c.treinamentos },
  { id: 'ACOES', nome: 'Plano de ação', conta: (c) => c.acoesAbertas + c.acoesFeitas },
  { id: 'PENDENCIAS', nome: 'Pendências', conta: (c) => c.pendencias },
];
const TODAS = PARTES.map((p) => p.id);

const COMPLEMENTOS: [string, string, string][] = [
  ['efetivo', 'Efetivo presente', 'Ex.: 14 trabalhadores da produção e 2 terceiros'],
  ['condicoes', 'Condições do local', 'Tempo, acesso, organização, limpeza'],
  ['atividades', 'Atividades acompanhadas', 'O que você acompanhou no dia'],
  ['paralisacoes', 'Paralisações', 'Serviço parado, motivo e por quanto tempo'],
  ['orientacoes', 'Orientações dadas', 'O que foi orientado e para quem'],
  ['ocorrencias', 'Ocorrências', 'Quase acidente, acidente, condição insegura'],
  ['observacoes', 'Observações gerais', ''],
  ['recomendacoes', 'Recomendações', ''],
  ['proximoDia', 'Pendências para o próximo dia', ''],
];

type Form = { data: string; periodo: boolean; dataFim: string; local: string; responsavel: string; so: boolean };

function FotoProtegida({ carregar, alt }: { carregar: () => Promise<string>; alt: string }) {
  const [src, setSrc] = useState('');
  useEffect(() => { let url = ''; carregar().then((u) => { url = u; setSrc(u); }).catch(() => undefined); return () => { if (url) URL.revokeObjectURL(url); }; }, [carregar]);
  return src ? <img src={src} alt={alt} className="h-32 w-full rounded-card border border-border object-cover" /> : <div className="h-32 w-full animate-pulse rounded-card bg-background" />;
}

// Diário de Campo SST: o relatório do dia sai dos registros que já estão no sistema.
export default function DiarioCampoPage({ params }: { params: { id: string } }) {
  const empresaId = params.id;
  const [empresa, setEmpresa] = useState<Empresa | null>(null);
  const [locais, setLocais] = useState<string[]>([]);
  const [lista, setLista] = useState<ItemDiario[]>([]);
  const [filtro, setFiltro] = useState({ de: '', ate: '', responsavel: '' });
  const [form, setForm] = useState<Form>({ data: hoje(), periodo: false, dataFim: '', local: '', responsavel: '', so: false });
  const [coleta, setColeta] = useState<ColetaDiario | null>(null);
  const [diario, setDiario] = useState<DiarioCampo | null>(null);
  const [incluir, setIncluir] = useState<ParteDiario[]>(TODAS);
  const [comp, setComp] = useState<Record<string, string>>({});
  const [fotosInsp, setFotosInsp] = useState<Record<string, string | undefined>>({}); // "inspecaoId:n" -> legenda (escolhida)
  const [legendasProprias, setLegendasProprias] = useState<Record<number, string>>({});
  const [pendentes, setPendentes] = useState(0);
  const [aviso, setAviso] = useState<{ tipo: 'erro' | 'ok' | 'info'; texto: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const atualizarLista = useCallback(() => api.listar(empresaId, filtro).then(setLista).catch((e) => setAviso({ tipo: 'erro', texto: e.message })), [empresaId, filtro]);

  useEffect(() => {
    buscarEmpresa(empresaId).then(setEmpresa).catch((e) => setAviso({ tipo: 'erro', texto: e.message }));
    estabelecimentos.listar(empresaId).then((l) => setLocais(l.map((x) => x.nome))).catch(() => undefined);
    setForm((f) => ({ ...f, responsavel: f.responsavel || lerUsuario()?.nome || '' }));
    // Registros feitos sem internet que ainda estão neste aparelho: o relatório sairia incompleto.
    lerPendentes().then((p) => setPendentes(p.filter((x) => x.empresaId === empresaId).length)).catch(() => undefined);
    const id = new URLSearchParams(window.location.search).get('d');
    if (id) abrir(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [empresaId]);
  useEffect(() => { atualizarLista(); }, [atualizarLista]);

  async function buscar(f: Form = form) {
    setAviso(null);
    if (!f.data) return setAviso({ tipo: 'erro', texto: 'Escolha a data.' });
    try {
      setColeta(await api.coletar(empresaId, { data: f.data, dataFim: f.periodo ? f.dataFim : null, local: f.local, responsavel: f.responsavel, so: f.so }));
    } catch (e) { setAviso({ tipo: 'erro', texto: (e as Error).message }); }
  }

  async function abrir(id: string) {
    try {
      const d = await api.ver(empresaId, id);
      carregar(d);
      const f: Form = { data: d.data, periodo: !!d.dataFim, dataFim: d.dataFim ?? '', local: d.local ?? '', responsavel: d.responsavel, so: d.soDoResponsavel };
      setForm(f); await buscar(f);
      window.history.replaceState(null, '', `?d=${id}`);
      document.getElementById('dc-editor')?.scrollIntoView({ behavior: 'smooth' });
    } catch (e) { setAviso({ tipo: 'erro', texto: (e as Error).message }); }
  }

  function carregar(d: DiarioCampo) {
    setDiario(d); setIncluir(d.incluir); setComp(d.complementos);
    setFotosInsp(Object.fromEntries(d.fotos.filter((f) => f.origem === 'INSPECAO').map((f) => [`${(f as { inspecaoId: string }).inspecaoId}:${f.n}`, f.legenda])));
    setLegendasProprias(Object.fromEntries(d.fotos.filter((f) => f.origem === 'DIARIO').map((f) => [f.n, f.legenda])));
  }

  function novo() {
    setDiario(null); setColeta(null); setIncluir(TODAS); setComp({}); setFotosInsp({}); setLegendasProprias({});
    setForm({ data: hoje(), periodo: false, dataFim: '', local: '', responsavel: lerUsuario()?.nome || '', so: false });
    window.history.replaceState(null, '', window.location.pathname);
  }

  const dados = (): DadosDiario => {
    const proprias: FotoDiarioTela[] = (diario?.fotos ?? []).filter((f) => f.origem === 'DIARIO').map((f) => ({ origem: 'DIARIO', n: f.n, legenda: legendasProprias[f.n] ?? '' }));
    const deInspecao: FotoDiarioTela[] = Object.entries(fotosInsp).filter(([, v]) => v !== undefined).map(([k, legenda]) => { const [inspecaoId, n] = k.split(':'); return { origem: 'INSPECAO', inspecaoId, n: Number(n), legenda: legenda ?? '' }; });
    return { data: form.data, dataFim: form.periodo && form.dataFim ? form.dataFim : null, local: form.local || null, responsavel: form.responsavel, soDoResponsavel: form.so, incluir, complementos: comp, fotos: [...proprias, ...deInspecao] };
  };

  async function salvar(silencioso = false): Promise<DiarioCampo | null> {
    if (form.responsavel.trim().length < 2) { setAviso({ tipo: 'erro', texto: 'Informe o profissional responsável.' }); return null; }
    try {
      const d = diario ? await api.salvar(empresaId, diario.id, dados()) : await api.criar(empresaId, dados());
      carregar(d); window.history.replaceState(null, '', `?d=${d.id}`); atualizarLista();
      if (!silencioso) setAviso({ tipo: 'ok', texto: 'Rascunho salvo. Você pode voltar e terminar depois.' });
      return d;
    } catch (e) { setAviso({ tipo: 'erro', texto: (e as Error).message }); return null; }
  }

  async function emitir() {
    setOcupado(true);
    try {
      const d = await salvar(true);
      if (!d) return;
      salvarArquivo(await api.pdf(empresaId, d.id, pendentes), `Diario-de-campo-${d.data}.pdf`);
      carregar(await api.ver(empresaId, d.id)); atualizarLista();
      setAviso({ tipo: 'ok', texto: 'PDF emitido e guardado no Arquivo da empresa. As versões anteriores continuam lá.' });
    } catch (e) {
      if ((e as Error).message !== VOLTOU_PARA_CORRIGIR) setAviso({ tipo: 'erro', texto: (e as Error).message });
    } finally { setOcupado(false); }
  }

  async function enviarFotos(arquivos: FileList | null) {
    if (!arquivos?.length) return;
    const d = diario ?? (await salvar(true));
    if (!d) return;
    try {
      const blobs = await Promise.all([...arquivos].map((a) => reduzirFoto(a)));
      carregar(await api.enviarFotos(empresaId, d.id, blobs));
    } catch (e) { setAviso({ tipo: 'erro', texto: (e as Error).message }); }
  }

  async function excluir(id: string) {
    if (!confirm('Excluir este diário? Os PDFs já emitidos continuam no Arquivo da empresa.')) return;
    try { await api.excluir(empresaId, id); if (diario?.id === id) novo(); atualizarLista(); setAviso({ tipo: 'ok', texto: 'Diário excluído.' }); }
    catch (e) { setAviso({ tipo: 'erro', texto: (e as Error).message }); }
  }

  const proprias = useMemo(() => (diario?.fotos ?? []).filter((f) => f.origem === 'DIARIO'), [diario]);
  const mudar = (p: Partial<Form>) => { setForm((f) => ({ ...f, ...p })); setColeta(null); };

  if (!empresa) return <main className="p-10">{aviso ? <Aviso tipo="erro">{aviso.texto}</Aviso> : 'Carregando…'}</main>;

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6 md:p-10">
      <div>
        <Link href={`/?empresa=${empresaId}`} className="inline-flex min-h-[44px] items-center text-sm font-semibold text-primary">← Voltar</Link>
        <h1 className="mt-2 text-2xl font-semibold text-primary sm:text-3xl">Diário de Campo SST</h1>
        <p className="text-text/60">{empresa.razaoSocial}</p>
        <p className="mt-2 text-sm text-text/70">O relatório do dia sai do que você já registrou: DDS, APR, PT, inspeções, entregas de EPI, treinamentos e plano de ação. Você só completa o que o sistema não tem como saber.</p>
      </div>

      {pendentes > 0 && (
        <Aviso tipo="erro">Este aparelho ainda tem {pendentes} registro(s) feito(s) sem internet para enviar. Eles não entram no relatório até serem enviados. <Link href="/campo" className="font-semibold underline">Abrir o Modo campo e enviar</Link></Aviso>
      )}
      {aviso && <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>}

      <div id="dc-editor" />
      <Cartao titulo={diario ? `Diário de ${br(diario.data)}${diario.versao ? ` · versão ${diario.versao} emitida` : ' · rascunho'}` : 'Gerar relatório do dia'}
        acao={diario ? <Botao variante="secundario" onClick={novo}>Novo diário</Botao> : undefined}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo id="dc-data" type="date" rotulo={form.periodo ? 'Data inicial' : 'Data'} required value={form.data} onChange={(e) => mudar({ data: e.target.value })} />
          {form.periodo
            ? <Campo id="dc-fim" type="date" rotulo="Data final" value={form.dataFim} onChange={(e) => mudar({ dataFim: e.target.value })} />
            : <div className="flex items-end"><button type="button" className="min-h-[44px] text-sm font-semibold text-primary underline" onClick={() => mudar({ periodo: true })}>Fazer de um período (até 31 dias)</button></div>}
          <div>
            <Campo id="dc-local" rotulo="Unidade ou local (opcional)" list="dc-locais" placeholder="Vazio = a empresa toda" value={form.local} onChange={(e) => mudar({ local: e.target.value })} />
            <datalist id="dc-locais">{locais.map((l) => <option key={l} value={l} />)}</datalist>
          </div>
          <Campo id="dc-resp" rotulo="Profissional responsável" required value={form.responsavel} onChange={(e) => mudar({ responsavel: e.target.value })} />
        </div>
        <label className="mt-3 flex min-h-[44px] items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1" checked={form.so} onChange={(e) => mudar({ so: e.target.checked })} />
          <span>Só os registros feitos por este responsável (DDS, APR, PT, inspeções e treinamentos com o nome dele)</span>
        </label>
        <div className="mt-3 flex flex-wrap gap-2">
          <Botao onClick={() => buscar()}>{coleta ? 'Buscar de novo' : 'Buscar registros do dia'}</Botao>
          {form.periodo && <Botao variante="secundario" onClick={() => mudar({ periodo: false, dataFim: '' })}>Voltar para um dia</Botao>}
        </div>

        {coleta && (
          <div className="mt-5 space-y-5">
            <div>
              <h3 className="text-sm font-semibold text-primary">O que entra no relatório</h3>
              <p className="text-xs text-text/60">Desmarque o que não quiser no PDF. O número é o que o sistema achou {coleta.umDia ? `em ${br(coleta.inicio)}` : `de ${br(coleta.inicio)} a ${br(coleta.fim)}`}.</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                {PARTES.map((p) => {
                  const n = p.conta(coleta.contagem);
                  return (
                    <label key={p.id} className={`flex min-h-[44px] items-center justify-between gap-2 rounded-card border px-3 py-2 text-sm ${incluir.includes(p.id) ? 'border-primary/40 bg-primary/5' : 'border-border bg-white'}`}>
                      <span className="flex items-center gap-2"><input type="checkbox" checked={incluir.includes(p.id)} onChange={(e) => setIncluir(e.target.checked ? TODAS.filter((x) => x === p.id || incluir.includes(x)) : incluir.filter((x) => x !== p.id))} />{p.nome}</span>
                      <strong className={n ? 'text-primary' : 'text-text/40'}>{n}</strong>
                    </label>
                  );
                })}
              </div>
              {coleta.acoesDeRelatoFora > 0 && <p className="mt-2 text-xs text-text/60">{coleta.acoesDeRelatoFora} ação(ões) que vieram de relatos dos trabalhadores não entram sozinhas no diário, para proteger quem relatou.</p>}
            </div>

            <details className="rounded-card border border-border bg-white p-3 text-sm">
              <summary className="cursor-pointer font-semibold text-primary">Ver o que o sistema achou</summary>
              <ul className="mt-2 space-y-1 text-text/80">
                {[...coleta.registros.dds.map((x) => `DDS: ${x.titulo}`), ...coleta.registros.aprs.map((x) => x.titulo), ...coleta.registros.pts.map((x) => x.titulo),
                  ...coleta.registros.inspecoes.map((x) => `Inspeção: ${x.titulo} (${x.local})`), ...coleta.registros.epis.map((x) => `EPI: ${x.quantidade} ${x.epi} para ${x.pessoas} pessoa(s)`),
                  ...coleta.registros.treinamentos.map((x) => `Treinamento: ${x.titulo}`), ...coleta.registros.acoesAbertas.map((x) => `Ação aberta: ${x.descricao}`),
                  ...coleta.registros.acoesFeitas.map((x) => `Ação concluída: ${x.descricao}`)].map((t, i) => <li key={i}>• {t}</li>)}
                {!Object.values(coleta.contagem).some(Boolean) && <li>Nada registrado no período. Você ainda pode fazer o diário só com os campos abaixo.</li>}
              </ul>
            </details>

            <div>
              <h3 className="text-sm font-semibold text-primary">Fotos</h3>
              <p className="text-xs text-text/60">Marque as fotos das inspeções que vão para o relatório e, se quiser, mude a legenda. Você também pode tirar fotos só para o diário (até 10).</p>
              {coleta.fotosDisponiveis.length > 0 && (
                <ul className="mt-2 grid gap-3 sm:grid-cols-3">
                  {coleta.fotosDisponiveis.map((f) => {
                    const k = `${f.inspecaoId}:${f.n}`; const marcada = fotosInsp[k] !== undefined;
                    return (
                      <li key={k} className={`rounded-card border p-2 ${marcada ? 'border-primary/50 bg-primary/5' : 'border-border bg-white'}`}>
                        <FotoProtegida carregar={fotoDeInspecao(empresaId, f.inspecaoId, f.n)} alt={f.legenda || f.titulo} />
                        <label className="mt-2 flex min-h-[36px] items-center gap-2 text-xs"><input type="checkbox" checked={marcada} onChange={(e) => setFotosInsp({ ...fotosInsp, [k]: e.target.checked ? f.legenda : undefined })} />Usar no relatório</label>
                        <p className="text-[11px] text-text/60">{f.titulo}</p>
                        {marcada && <input aria-label="Legenda da foto" className="mt-1 w-full rounded-card border border-border px-2 py-1 text-xs" value={fotosInsp[k] ?? ''} placeholder={f.legenda || "Legenda"} onChange={(e) => setFotosInsp({ ...fotosInsp, [k]: e.target.value })} />}
                      </li>
                    );
                  })}
                </ul>
              )}
              {diario && proprias.length > 0 && (
                <ul className="mt-3 grid gap-3 sm:grid-cols-3">
                  {proprias.map((f) => (
                    <li key={`p${f.n}`} className="rounded-card border border-primary/50 bg-primary/5 p-2">
                      <FotoProtegida carregar={fotoDoDiario(empresaId, diario.id, f.n, diario.atualizadoEm)} alt={`Foto ${f.n + 1} do diário`} />
                      <input aria-label="Legenda da foto" className="mt-2 w-full rounded-card border border-border px-2 py-1 text-xs" value={legendasProprias[f.n] ?? ''} placeholder="Legenda" onChange={(e) => setLegendasProprias({ ...legendasProprias, [f.n]: e.target.value })} />
                      <button type="button" className="mt-1 min-h-[32px] text-xs font-semibold text-danger underline" onClick={async () => { if (!confirm('Tirar esta foto do diário?')) return; try { carregar(await api.removerFoto(empresaId, diario.id, f.n)); } catch (e) { setAviso({ tipo: 'erro', texto: (e as Error).message }); } }}>Excluir foto</button>
                    </li>
                  ))}
                </ul>
              )}
              <label className="mt-3 inline-flex min-h-[44px] cursor-pointer items-center rounded-card border border-border bg-white px-4 text-sm font-semibold text-primary">
                + Tirar ou escolher fotos
                <input type="file" accept="image/*" multiple capture="environment" className="sr-only" onChange={(e) => { enviarFotos(e.target.files); e.target.value = ''; }} />
              </label>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-primary">O que só você sabe</h3>
              {COMPLEMENTOS.map(([k, rotulo, dica]) => (
                <div key={k}>
                  <AreaTexto id={`dc-${k}`} rotulo={rotulo} placeholder={dica} value={comp[k] ?? ''} onChange={(e) => setComp({ ...comp, [k]: e.target.value })} />
                  {k === 'efetivo' && !comp.efetivo && coleta.sugestaoEfetivo ? (
                    <button type="button" className="mt-1 min-h-[32px] text-xs font-semibold text-primary underline" onClick={() => setComp({ ...comp, efetivo: `${coleta.sugestaoEfetivo} trabalhadores participaram dos DDS do dia` })}>Usar {coleta.sugestaoEfetivo} (pessoas nos DDS do dia)</button>
                  ) : null}
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2 border-t border-border pt-4">
              <Botao onClick={emitir} disabled={ocupado}>{diario?.versao ? 'Emitir nova versão do PDF' : 'Revisar e emitir PDF'}</Botao>
              <Botao variante="secundario" onClick={() => salvar()}>Salvar rascunho</Botao>
              {diario && <button type="button" className="min-h-[44px] px-2 text-sm font-semibold text-danger" onClick={() => excluir(diario.id)}>Excluir diário</button>}
            </div>
            {pendentes > 0 && <p className="text-xs text-warning">O PDF vai sair com o aviso de que {pendentes} registro(s) deste aparelho ainda não foram enviados.</p>}
          </div>
        )}
      </Cartao>

      <Cartao titulo="Diários anteriores">
        <div className="grid gap-3 sm:grid-cols-3">
          <Campo id="dc-de" type="date" rotulo="De" value={filtro.de} onChange={(e) => setFiltro({ ...filtro, de: e.target.value })} />
          <Campo id="dc-ate" type="date" rotulo="Até" value={filtro.ate} onChange={(e) => setFiltro({ ...filtro, ate: e.target.value })} />
          <Campo id="dc-fresp" rotulo="Responsável" value={filtro.responsavel} onChange={(e) => setFiltro({ ...filtro, responsavel: e.target.value })} />
        </div>
        {!lista.length ? <p className="mt-3 text-sm text-text/60">Nenhum diário {filtro.de || filtro.ate || filtro.responsavel ? 'com esse filtro' : 'ainda'}.</p> : (
          <ul className="mt-3 divide-y divide-border rounded-card border border-border">
            {lista.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                <div>
                  <p className="font-semibold">{br(d.data)}{d.dataFim ? ` a ${br(d.dataFim)}` : ''} · {d.local || 'Empresa toda'}</p>
                  <p className="text-xs text-text/60">{d.responsavel} · {d.versao ? `versão ${d.versao}, emitida em ${quando(d.emitidoEm!)}` : `rascunho salvo em ${quando(d.atualizadoEm)}`}</p>
                </div>
                <div className="flex gap-2">
                  <Botao variante="secundario" onClick={() => abrir(d.id)}>Abrir</Botao>
                  <button type="button" className="min-h-[44px] px-2 text-sm font-semibold text-danger" onClick={() => excluir(d.id)}>Excluir</button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs text-text/60">Os PDFs emitidos ficam no <Link href={`/empresas/${empresaId}/arquivo`} className="font-semibold text-primary underline">Arquivo da empresa</Link>, em Operação diária, com todas as versões.</p>
      </Cartao>
    </main>
  );
}

// Funções estáveis para carregar a foto (não recarrega a cada tecla digitada na legenda).
const cacheFotos = new Map<string, () => Promise<string>>();
function fotoDeInspecao(empresaId: string, inspecaoId: string, n: number) {
  const k = `i:${empresaId}:${inspecaoId}:${n}`;
  if (!cacheFotos.has(k)) cacheFotos.set(k, () => fotoInspecao(empresaId, inspecaoId, n));
  return cacheFotos.get(k)!;
}
function fotoDoDiario(empresaId: string, id: string, n: number, versao: string) {
  const k = `d:${empresaId}:${id}:${n}:${versao}`;
  if (!cacheFotos.has(k)) cacheFotos.set(k, () => api.foto(empresaId, id, n));
  return cacheFotos.get(k)!;
}
