'use client';

import { useEffect, useState } from 'react';
import { Botao, Campo, Selecao } from '@/components/ui';
import type { AmbienteGhe, DadosGhe, FuncaoGhe } from '@/lib/api';
import { carregarCbo, cboPeloNome, formatarCbo, procurarCbo, soDigitos, type ResultadoCbo, type TabelaCbo } from '@/lib/cbo';

// Cadastro do GHE por setor e função (NR-01, 1.5.7.3.2), com a ficha do ambiente do setor.
// O GHE nunca é de uma pessoa só: quem tem a mesma função entra nele sozinho.

const EDIFICACOES = ['Sala fechada em prédio de alvenaria', 'Galpão de alvenaria', 'Galpão aberto de estrutura metálica', 'Galpão pré-moldado', 'Contêiner', 'Área externa', 'Canteiro de obra', 'Veículo'];
const PISOS = ['Cerâmica', 'Porcelanato', 'Concreto', 'Concreto com pintura epóxi', 'Vinílico', 'Terra', 'Asfalto', 'Madeira'];
const PAREDES = ['Alvenaria pintada', 'Alvenaria com azulejo', 'Divisórias', 'Chapa metálica', 'Sem paredes (aberto)', 'Vidro'];
const COBERTURAS = ['Laje', 'Laje com forro', 'Telha metálica', 'Telha de fibrocimento', 'Telha cerâmica', 'Sem cobertura'];
const PES_DIREITOS = ['2,8 m', '3 m', '4 m', '6 m', '8 m', '10 m ou mais'];

// O GHE é montado em etapas: 1. Grupo (nome, código, unidade, setor e ambiente) e 2. Equipe (funções, atividades,
// máquinas e produtos). As exposições (riscos) e a conferência ficam no próprio GHE depois de salvo.
export type ParteGhe = 'novo' | 'grupo' | 'equipe';

type Props = {
  chave: string; // "novo" ou o id do GHE: deixa os ids dos campos únicos
  parte?: ParteGhe; // novo: as duas etapas em sequência; grupo ou equipe: só aquela etapa de um GHE já salvo
  inicial?: DadosGhe;
  cargos: string[]; // funções já cadastradas nos colaboradores, como sugestão
  digitarQuantidade?: boolean; // pede quantos trabalham em cada função
  quantidadeObrigatoria?: boolean; // GHE sem colaborador cadastrado: a quantidade é que vai para o PGR e o PCMSO
  textoBotao: string;
  salvar: (dados: DadosGhe) => Promise<boolean>;
  cancelar?: () => void;
  unidades?: string[]; // estabelecimentos da empresa: viram a lista do campo Unidade
};

const vazio = (): FuncaoGhe => ({ nome: '', cbo: '', atividades: '' });

export function FormGhe({ chave, parte = 'novo', inicial, cargos, digitarQuantidade, quantidadeObrigatoria, textoBotao, salvar, cancelar, unidades = [] }: Props) {
  const [setor, setSetor] = useState(inicial?.setor ?? '');
  const [nome, setNome] = useState(inicial?.nome ?? '');
  const [codigo, setCodigo] = useState(inicial?.codigo ?? '');
  const [unidade, setUnidade] = useState(inicial?.unidade ?? '');
  const [passo, setPasso] = useState<1 | 2>(1); // só no GHE novo
  const mostrarGrupo = parte === 'grupo' || (parte === 'novo' && passo === 1);
  const mostrarEquipe = parte === 'equipe' || (parte === 'novo' && passo === 2);
  const [funcoes, setFuncoes] = useState<FuncaoGhe[]>(inicial?.funcoes?.length ? inicial.funcoes : [vazio()]);
  const [amb, setAmb] = useState<AmbienteGhe>(inicial?.ambiente ?? {});
  const [enviando, setEnviando] = useState(false);
  // CBO: a tabela oficial só carrega quando a pessoa chega na etapa das funções.
  const [cbo, setCbo] = useState<TabelaCbo | null>(null);
  const [cboCarregado, setCboCarregado] = useState(false);
  // Texto que a CBO colocou em "O que essa função faz", por função. Se a pessoa não mexeu, um CBO novo troca o texto.
  const [textoDaCbo, setTextoDaCbo] = useState<Record<number, string>>({});
  useEffect(() => {
    if (!mostrarEquipe || cboCarregado) return;
    carregarCbo().then((t) => { setCbo(t); setCboCarregado(true); });
  }, [mostrarEquipe, cboCarregado]);

  // Quando o CBO fica completo, preenche a descrição oficial da função (e o nome, se estiver vazio).
  // O que a pessoa escreveu do jeito dela nunca é trocado.
  function mudarCbo(i: number, valor: string) {
    const r = procurarCbo(cbo, valor);
    setFuncoes((l) => l.map((f, j) => {
      if (j !== i) return f;
      const nova = { ...f, cbo: valor };
      if (!r.achou) {
        if (r.motivo === 'sem-descricao' && !f.nome.trim() && r.titulo) nova.nome = r.titulo;
        return nova;
      }
      const atual = (f.atividades ?? '').trim();
      if (!atual || atual === textoDaCbo[i]) nova.atividades = r.descricao;
      if (!f.nome.trim() && r.titulo) nova.nome = r.titulo;
      if (soDigitos(valor).length === 6) nova.cbo = formatarCbo(valor);
      return nova;
    }));
    if (r.achou) setTextoDaCbo((m) => ({ ...m, [i]: r.descricao }));
  }

  const mudarFuncao = (i: number, campo: keyof FuncaoGhe, valor: string | number | null) => setFuncoes((l) => l.map((f, j) => (j === i ? { ...f, [campo]: valor } : f)));
  const a = (campo: keyof AmbienteGhe) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setAmb((x) => ({ ...x, [campo]: e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value }));
  const id = (c: string) => `${c}-${chave}`;

  async function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    if (parte === 'novo' && passo === 1) { setPasso(2); return; }
    setEnviando(true);
    const ok = await salvar({
      setor: setor.trim(),
      nome: nome.trim() || undefined,
      codigo: codigo.trim(),
      unidade: unidade.trim(),
      funcoes: funcoes.filter((f) => f.nome.trim()).map((f) => ({ nome: f.nome.trim(), cbo: f.cbo?.trim() || undefined, atividades: f.atividades?.trim() || undefined, quantidade: f.quantidade ?? undefined })),
      ambiente: amb,
    });
    setEnviando(false);
    if (ok && !inicial) { setSetor(''); setNome(''); setCodigo(''); setUnidade(''); setFuncoes([vazio()]); setAmb({}); setPasso(1); }
  }

  return (
    <form onSubmit={enviar} className="space-y-5">
      {parte === 'novo' && (
        <p className="text-sm font-semibold text-primary">
          Etapa {passo} de 4 · {passo === 1 ? 'Grupo: nome, setor e ambiente' : 'Equipe: funções, atividades, máquinas e produtos'}
          <span className="block text-xs font-normal text-text/60">Depois de salvar, você cadastra as exposições (etapa 3) e confere tudo (etapa 4).</span>
        </p>
      )}
      {mostrarGrupo && (<>
      <div className="grid gap-4 md:grid-cols-2">
        <Campo id={id('gn')} rotulo="Nome do GHE (opcional)" value={nome} onChange={(e) => setNome(e.target.value)}
          placeholder={inicial ? '' : 'Em branco, fica "GHE 01 · Setor"'} dica={inicial ? undefined : 'Deixe em branco para o sistema numerar sozinho.'} />
        <Campo id={id('gc')} rotulo="Código (opcional)" value={codigo} onChange={(e) => setCodigo(e.target.value)} placeholder="Ex.: GHE-03" maxLength={30}
          dica="Se você usa código, ele aparece na frente do nome nos documentos." />
        <div>
          <Campo id={id('gu')} rotulo="Unidade (opcional)" value={unidade} onChange={(e) => setUnidade(e.target.value)} placeholder={unidades.length ? 'Escolha o local ou escreva' : 'Ex.: Matriz, Filial Campinas, Obra Rua A'}
            list={unidades.length ? id('gu-lista') : undefined} dica={unidades.length ? 'Os locais cadastrados em Dados e responsáveis aparecem na lista.' : undefined} />
          {unidades.length > 0 && <datalist id={id('gu-lista')}>{unidades.map((u) => <option key={u} value={u} />)}</datalist>}
        </div>
        <Campo id={id('gs')} rotulo="Setor" required value={setor} onChange={(e) => setSetor(e.target.value)} placeholder="Ex.: Administrativo, Produção, Soldagem" />
      </div>
      </>)}

      {mostrarEquipe && (
      <fieldset className="rounded-card border border-border p-4">
        <legend className="px-1 text-sm font-semibold text-primary">Funções deste GHE</legend>
        <p className="mb-3 text-xs text-text/60">O GHE é formado por funções, não por pessoas. Quem tiver uma destas funções entra no GHE sozinho.</p>
        <datalist id={id('cargos')}>{cargos.map((c) => <option key={c} value={c} />)}</datalist>
        <div className="space-y-4">
          {funcoes.map((f, i) => (
            <div key={i} className="grid gap-3 border-b border-border/60 pb-4 last:border-0 last:pb-0 md:grid-cols-4">
              <Campo id={id(`gf-nome-${i}`)} rotulo="Função" required={i === 0} list={id('cargos')} value={f.nome} onChange={(e) => mudarFuncao(i, 'nome', e.target.value)} placeholder="Ex.: Soldador" className="md:col-span-2" />
              <Campo id={id(`gf-cbo-${i}`)} rotulo="CBO" value={f.cbo ?? ''} onChange={(e) => mudarCbo(i, e.target.value)} placeholder="Ex.: 7243-15" inputMode="numeric" />
              {digitarQuantidade && (
                <Campo id={id(`gf-qtd-${i}`)} rotulo="Quantos trabalham nesta função" type="number" min={0} inputMode="numeric" required={!!quantidadeObrigatoria && !!f.nome.trim()}
                  value={f.quantidade ?? ''} onChange={(e) => mudarFuncao(i, 'quantidade', e.target.value === '' ? null : Math.max(0, Math.floor(Number(e.target.value))))}
                  placeholder="Ex.: 4" dica={quantidadeObrigatoria ? "Só o número. Sai no PGR e no PCMSO sem nome de ninguém." : "Este GHE já tem colaboradores cadastrados, então o sistema conta por eles. Pode deixar em branco."} />
              )}
              <div className="flex items-end">
                {funcoes.length > 1 && (
                  <button type="button" className="text-sm text-danger hover:underline" onClick={() => { setFuncoes((l) => l.filter((_, j) => j !== i)); setTextoDaCbo({}); }}>Tirar esta função</button>
                )}
              </div>
              <AvisoCbo resultado={procurarCbo(cbo, f.cbo ?? '')} carregado={cboCarregado} cbo={f.cbo ?? ''}
                textoEhDaCbo={!!f.atividades?.trim() && f.atividades.trim() === textoDaCbo[i]}
                sugestoes={!soDigitos(f.cbo ?? '') && f.nome.trim().length >= 3 ? cboPeloNome(cbo, f.nome) : []}
                usarCodigo={(codigo) => mudarCbo(i, codigo)}
                apagarTexto={() => { mudarFuncao(i, 'atividades', ''); setTextoDaCbo((m) => ({ ...m, [i]: '' })); }} />
              <AreaFuncao id={id(`gf-ativ-${i}`)} value={f.atividades ?? ''} onChange={(v) => mudarFuncao(i, 'atividades', v)} />
            </div>
          ))}
        </div>
        <Botao type="button" variante="secundario" className="mt-3" onClick={() => setFuncoes((l) => [...l, vazio()])}>+ Outra função</Botao>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <Campo id={id('ga-maquinas')} rotulo="Máquinas e equipamentos que a equipe usa" value={amb.maquinas ?? ''} onChange={a('maquinas')} placeholder="Ex.: Máquina de solda, esmerilhadeira" />
          <Campo id={id('ga-produtos')} rotulo="Produtos que a equipe usa" value={amb.produtos ?? ''} onChange={a('produtos')} placeholder="Ex.: Thinner, desengraxante, gás GLP" />
        </div>
      </fieldset>
      )}

      {mostrarGrupo && (
      <fieldset className="rounded-card border border-border p-4">
        <legend className="px-1 text-sm font-semibold text-primary">Como é o ambiente deste setor</legend>
        <p className="mb-3 text-xs text-text/60">Cada GHE tem o seu ambiente. Escritório e solda não podem ter o mesmo texto no PGR. Escolha uma sugestão ou escreva do seu jeito.</p>
        <div className="grid gap-4 md:grid-cols-2">
          {([
            ['edificacao', 'Tipo de edificação', EDIFICACOES, 'Ex.: Galpão aberto'],
            ['piso', 'Piso', PISOS, 'Ex.: Concreto'],
            ['paredes', 'Paredes', PAREDES, 'Ex.: Alvenaria pintada'],
            ['cobertura', 'Teto ou cobertura', COBERTURAS, 'Ex.: Telha metálica'],
            ['peDireito', 'Pé-direito (altura do teto)', PES_DIREITOS, 'Ex.: 6 m'],
          ] as const).map(([campo, rotulo, opcoes, exemplo]) => (
            <div key={campo}>
              {/* Um toque escolhe; se não for nenhum, escreva no campo. */}
              <Campo id={id(`ga-${campo === 'peDireito' ? 'pedireito' : campo}`)} rotulo={rotulo} value={(amb[campo] as string) ?? ''} onChange={a(campo)} placeholder={`Outro? Escreva aqui. ${exemplo}`} />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {opcoes.map((o) => (
                  <button key={o} type="button" onClick={() => setAmb((x) => ({ ...x, [campo]: x[campo] === o ? '' : o }))}
                    className={`min-h-[40px] rounded-full border px-3 text-sm ${amb[campo] === o ? 'border-primary bg-primary text-white' : 'border-border bg-white hover:border-primary'}`}>{o}</button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <Selecao id={id('ga-iluminacao')} rotulo="Iluminação" value={amb.iluminacao ?? ''} onChange={a('iluminacao')}>
            <option value="">Escolha</option>
            <option value="NATURAL">Natural</option>
            <option value="ARTIFICIAL">Artificial</option>
            <option value="MISTA">Natural e artificial</option>
          </Selecao>
          <Selecao id={id('ga-ventilacao')} rotulo="Ventilação" value={amb.ventilacao ?? ''} onChange={a('ventilacao')}>
            <option value="">Escolha</option>
            <option value="NATURAL">Natural</option>
            <option value="ARTIFICIAL">Exaustor ou ventilador</option>
            <option value="MISTA">Natural e artificial</option>
            <option value="CLIMATIZADA">Ar-condicionado</option>
          </Selecao>
          <Campo id={id('ga-ruido')} rotulo="Ruído de fundo" value={amb.ruidoFundo ?? ''} onChange={a('ruidoFundo')} placeholder="Ex.: Alto, da esmerilhadeira" />
          <div className="flex flex-wrap items-center gap-5 md:col-span-3">
            <label className="flex min-h-[44px] items-center gap-2 text-sm"><input type="checkbox" className="h-6 w-6 accent-primary" checked={!!amb.ceuAberto} onChange={a('ceuAberto')} /> Trabalho a céu aberto</label>
            <label className="flex min-h-[44px] items-center gap-2 text-sm"><input type="checkbox" className="h-6 w-6 accent-primary" checked={!!amb.confinado} onChange={a('confinado')} /> Tem espaço confinado</label>
          </div>
          <Campo id={id('ga-obs')} rotulo="Outros detalhes do ambiente" value={amb.observacoes ?? ''} onChange={a('observacoes')} placeholder="Ex.: Fumaça de solda perto das bancadas" className="md:col-span-3" />
        </div>
      </fieldset>
      )}

      <div className="flex flex-wrap justify-end gap-2">
        {cancelar && <Botao type="button" variante="secundario" onClick={cancelar}>Cancelar</Botao>}
        {parte === 'novo' && passo === 2 && <Botao type="button" variante="secundario" onClick={() => setPasso(1)}>← Voltar ao grupo</Botao>}
        <Botao type="submit" disabled={enviando}>{parte === 'novo' && passo === 1 ? 'Próximo: equipe →' : enviando ? 'Salvando…' : textoBotao}</Botao>
      </div>
    </form>
  );
}

// "O que essa função faz": a descrição da CBO costuma ser longa, então o campo é de várias linhas.
function AreaFuncao({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="md:col-span-4">
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">O que essa função faz</label>
      <textarea id={id} value={value} onChange={(e) => onChange(e.target.value)} rows={value.length > 160 ? 5 : 2}
        placeholder="Ex.: Solda peças de aço com máquina MIG, corta e dá acabamento com esmerilhadeira. Ou digite o CBO que o texto oficial aparece aqui."
        className="campo-sn w-full" />
    </div>
  );
}

// Recado embaixo do CBO: de onde veio o texto, como trocar, ou por que não achou.
function AvisoCbo({ resultado, carregado, cbo, textoEhDaCbo, sugestoes, usarCodigo, apagarTexto }: {
  resultado: ResultadoCbo; carregado: boolean; cbo: string; textoEhDaCbo: boolean;
  sugestoes: { codigo: string; titulo: string }[]; usarCodigo: (codigo: string) => void; apagarTexto: () => void;
}) {
  if (sugestoes.length) {
    return (
      <div className="text-xs text-text/70 md:col-span-4">
        <span>Não sabe o CBO? Toque no certo: </span>
        <span className="mt-1 inline-flex flex-wrap gap-1.5">
          {sugestoes.map((s) => (
            <button key={s.codigo} type="button" onClick={() => usarCodigo(s.codigo)}
              className="min-h-[36px] rounded-full border border-border bg-white px-3 text-sm hover:border-primary">{s.titulo} · {formatarCbo(s.codigo)}</button>
          ))}
        </span>
      </div>
    );
  }
  if (resultado.achou && textoEhDaCbo) {
    return (
      <div className="flex flex-wrap items-center gap-2 rounded-card bg-primary/5 px-3 py-2 text-xs text-text/80 md:col-span-4">
        <span className="min-w-0 flex-1">
          Texto oficial da CBO, família {resultado.familia} ({resultado.tituloFamilia}). Se na empresa a função for diferente, apague e escreva do seu jeito.
        </span>
        <button type="button" onClick={apagarTexto} className="min-h-[36px] rounded-full border border-danger/50 bg-white px-3 text-sm font-semibold text-danger hover:bg-danger/10">Apagar texto da CBO</button>
      </div>
    );
  }
  if (!resultado.achou && resultado.motivo === 'nao-achou') {
    return <p className="text-xs text-warning md:col-span-4">Não achei o CBO {cbo} na tabela oficial. Confira o número na carteira ou no contrato. A descrição você pode escrever.</p>;
  }
  if (!resultado.achou && resultado.motivo === 'sem-descricao') {
    return <p className="text-xs text-text/60 md:col-span-4">A CBO não traz as atividades dessa ocupação. Escreva o que a função faz na empresa.</p>;
  }
  if (!resultado.achou && resultado.motivo === 'sem-tabela' && carregado) {
    return <p className="text-xs text-text/60 md:col-span-4">A descrição automática pelo CBO ainda não está disponível. Escreva o que a função faz.</p>;
  }
  return null;
}
