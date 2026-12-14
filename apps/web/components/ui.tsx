'use client';

import { useEffect, useRef, useState } from 'react';
import { CampoAjuda, Ajuda } from './CampoAjuda';
import { Icone, NomeIcone } from './Icone';
import { ajudaDoCampo } from '@/lib/ajudaCampos';
import { VOLTOU_PARA_CORRIGIR } from '@/lib/previa';
import { emPortugues } from '@/lib/erros-pt';

export function Cartao({ titulo, children, id, acao }: { titulo: string; children: React.ReactNode; id?: string; acao?: React.ReactNode }) {
  return (
    <section id={id} className="rounded-card border border-border bg-white p-4 shadow-sm sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{titulo}</h2>
        {acao}
      </div>
      {children}
    </section>
  );
}

type CampoProps = React.InputHTMLAttributes<HTMLInputElement> & { id: string; rotulo: string; ajuda?: Ajuda; dica?: string; icone?: NomeIcone };

// Ícone que aparece dentro do campo, pelo tipo, quando a tela não escolhe um.
function iconePadrao(type?: string): NomeIcone {
  if (type === 'email') return 'envelope';
  if (type === 'password') return 'cadeado';
  if (type === 'tel') return 'telefone';
  if (type === 'date' || type === 'datetime-local' || type === 'month' || type === 'time') return 'calendario';
  if (type === 'number') return 'numero';
  if (type === 'search') return 'lupa';
  return 'caneta';
}

// O "?" usa a ajuda da tela, se houver; senão busca o mesmo texto da Base de Conhecimento (lib/ajudaCampos.ts).
// Campo obrigatório ganha um asterisco vermelho ao lado do nome.
export function Rotulo({ htmlFor, rotulo, ajuda, obrigatorio }: { htmlFor: string; rotulo: string; ajuda?: Ajuda; obrigatorio?: boolean }) {
  const texto = ajuda ?? ajudaDoCampo(htmlFor, rotulo);
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-[15px] font-semibold text-primary">
      {rotulo}
      {obrigatorio && <span className="ml-0.5 text-danger" title="Obrigatório" aria-label="obrigatório">*</span>}
      {texto && <CampoAjuda titulo={rotulo} ajuda={texto} />}
    </label>
  );
}

// Escolher arquivo sempre em português do Brasil. O botão nativo do navegador segue a língua do computador
// (ex.: "Escolher ficheiro" no Chrome de Portugal, "Choose file" no inglês).
export function EscolherArquivo({ id, className, onChange, ...input }: Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'>) {
  const [nome, setNome] = useState('');
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    // Quando o formulário é limpo (form.reset()), o nome mostrado também volta ao início.
    const form = ref.current?.form;
    if (!form) return;
    const limpar = () => setNome('');
    form.addEventListener('reset', limpar);
    return () => form.removeEventListener('reset', limpar);
  }, []);
  return (
    <span className={`inline-flex max-w-full flex-wrap items-center gap-2 text-sm ${className ?? ''}`}>
      <input ref={ref} id={id} type="file" className="sr-only" {...input}
        onChange={(e) => { const f = e.target.files; setNome(f && f.length ? (f.length > 1 ? `${f.length} arquivos escolhidos` : f[0].name) : ''); onChange?.(e); }} />
      <button type="button" onClick={() => ref.current?.click()} disabled={input.disabled}
        className="rounded-card border border-primary/40 bg-white px-3 py-2 font-semibold text-primary hover:border-primary disabled:opacity-50">
        Escolher arquivo
      </button>
      <span className="min-w-0 truncate text-text/70">{nome || 'Nenhum arquivo escolhido'}</span>
    </span>
  );
}

type Validavel = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

// Mensagem do navegador sempre em português do Brasil e no tom do sistema (o navegador usa a língua do computador).
export function mensagemDoCampo(el: Validavel): string {
  const v = el.validity;
  const input = el as HTMLInputElement;
  if (v.valueMissing) return el instanceof HTMLSelectElement ? 'Escolha uma opção.' : input.type === 'file' ? 'Escolha um arquivo.' : 'Preencha este campo.';
  if (v.typeMismatch) return input.type === 'email' ? 'Digite um e-mail válido, como nome@empresa.com.br.' : 'Confira o que foi digitado.';
  if (v.tooShort) return `Escreva pelo menos ${input.minLength} caracteres.`;
  if (v.tooLong) return `Use no máximo ${input.maxLength} caracteres.`;
  if (v.rangeUnderflow) return `O menor valor aceito é ${input.min}.`;
  if (v.rangeOverflow) return `O maior valor aceito é ${input.max}.`;
  if (v.stepMismatch) return 'Use um número inteiro ou com menos casas decimais.';
  if (v.badInput) return 'Digite só números.';
  if (v.patternMismatch) return input.title || 'Confira o formato do que foi digitado.';
  return el.validationMessage;
}

// Erro aparece embaixo do próprio campo (e não no balão do navegador) e some quando a pessoa corrige.
function useErroCampo<E extends Validavel>(onInvalid?: React.FormEventHandler<E>) {
  const [erro, setErro] = useState('');
  return {
    erro,
    limpar: (el: E) => { if (erro && el.validity.valid) setErro(''); },
    aoInvalidar: (e: React.FormEvent<E>) => {
      onInvalid?.(e);
      e.preventDefault();
      const el = e.currentTarget;
      setErro(mensagemDoCampo(el));
      // Só o primeiro campo com problema recebe o foco, como o navegador faria.
      if (el.form?.querySelector('input:invalid, select:invalid, textarea:invalid') === el) { el.focus(); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    },
  };
}
const ErroCampo = ({ id, erro }: { id: string; erro: string }) => (erro ? <p id={`${id}-erro`} role="alert" className="mt-1 text-xs font-semibold text-danger">{erro}</p> : null);

// Campo de preencher no padrão do sistema: nome grande em cima, ícone do lado, borda forte e brilho verde ao clicar.
// Campo de senha ganha o olhinho para mostrar ou esconder o que foi digitado.
export function Campo({ id, rotulo, ajuda, dica, className, icone, type, onInvalid, onInput, ...input }: CampoProps) {
  const [mostrar, setMostrar] = useState(false);
  const { erro, limpar, aoInvalidar } = useErroCampo<HTMLInputElement>(onInvalid);
  const senha = type === 'password';
  if (type === 'file') {
    return (
      <div className={className}>
        <Rotulo htmlFor={id} rotulo={rotulo} obrigatorio={input.required} />
        <div className="rounded-card border-2 border-dashed border-primary/40 bg-white p-3"><EscolherArquivo id={id} onInvalid={aoInvalidar} onInput={(e) => { limpar(e.currentTarget); onInput?.(e); }} {...input} /></div>
        <ErroCampo id={id} erro={erro} />
        {dica && <p className="mt-1 text-xs text-text/60">{dica}</p>}
      </div>
    );
  }
  return (
    <div className={className}>
      <Rotulo htmlFor={id} rotulo={rotulo} ajuda={ajuda} obrigatorio={input.required} />
      <div className="relative">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-primary/70">
          <Icone nome={icone ?? iconePadrao(type)} className="h-5 w-5" />
        </span>
        <input id={id} type={senha && mostrar ? 'text' : type} className={`campo-sn com-icone w-full ${senha ? 'com-olho' : ''}`}
          aria-invalid={erro ? true : undefined} aria-describedby={erro ? `${id}-erro` : undefined}
          onInvalid={aoInvalidar} onInput={(e) => { limpar(e.currentTarget); onInput?.(e); }} {...input} />
        {senha && (
          <button type="button" onClick={() => setMostrar((v) => !v)} aria-label={mostrar ? 'Esconder a senha' : 'Mostrar a senha'} title={mostrar ? 'Esconder a senha' : 'Mostrar a senha'}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-primary/70 hover:bg-primary/10 hover:text-primary">
            <Icone nome={mostrar ? 'olhoFechado' : 'olho'} className="h-5 w-5" />
          </button>
        )}
      </div>
      <ErroCampo id={id} erro={erro} />
      {dica && <p className="mt-1 text-xs text-text/60">{dica}</p>}
      {/* No celular o exemplo comprido não cabe dentro do campo: aparece inteiro logo abaixo. */}
      {!dica && typeof input.placeholder === 'string' && input.placeholder.length > 30 && (
        <p className="mt-1 text-xs text-text/50 sm:hidden">{input.placeholder}</p>
      )}
    </div>
  );
}

type SelecaoProps = React.SelectHTMLAttributes<HTMLSelectElement> & { id: string; rotulo: string; ajuda?: Ajuda };

export function Selecao({ id, rotulo, ajuda, className, children, onChange, onInvalid, ...select }: SelecaoProps) {
  const { erro, limpar, aoInvalidar } = useErroCampo<HTMLSelectElement>(onInvalid);
  // No celular a opção escolhida pode ser maior que a caixa: o texto inteiro aparece logo abaixo.
  const ref = useRef<HTMLSelectElement>(null);
  const [escolhida, setEscolhida] = useState('');
  useEffect(() => {
    const el = ref.current;
    const texto = el?.options[el.selectedIndex]?.text ?? '';
    if (texto !== escolhida) setEscolhida(texto);
  });
  return (
    <div className={className}>
      <Rotulo htmlFor={id} rotulo={rotulo} ajuda={ajuda} obrigatorio={select.required} />
      <select id={id} ref={ref} className={`campo-sn w-full`} aria-invalid={erro ? true : undefined} aria-describedby={erro ? `${id}-erro` : undefined}
        onInvalid={aoInvalidar} onChange={(e) => { setEscolhida(e.target.options[e.target.selectedIndex]?.text ?? ''); limpar(e.currentTarget); onChange?.(e); }} {...select}>
        {children}
      </select>
      <ErroCampo id={id} erro={erro} />
      {escolhida.length > 30 && <p className="mt-1 text-xs text-text/70 sm:hidden">{escolhida}</p>}
    </div>
  );
}

type AreaTextoProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & { id: string; rotulo: string; ajuda?: Ajuda; dica?: string };

// Campo de texto que cresce com o que é escrito: no celular o texto inteiro fica à vista, sem cortar.
export function AreaTexto({ id, rotulo, ajuda, dica, className, onInput, onInvalid, rows = 2, ...area }: AreaTextoProps) {
  const { erro, limpar, aoInvalidar } = useErroCampo<HTMLTextAreaElement>(onInvalid);
  const crescer = (el: HTMLTextAreaElement | null) => {
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + 4}px`;
  };
  return (
    <div className={className}>
      <Rotulo htmlFor={id} rotulo={rotulo} ajuda={ajuda} obrigatorio={area.required} />
      <textarea id={id} rows={rows} ref={crescer} className={`campo-sn block w-full resize-y leading-snug`}
        aria-invalid={erro ? true : undefined} aria-describedby={erro ? `${id}-erro` : undefined} onInvalid={aoInvalidar}
        onInput={(e) => { crescer(e.currentTarget); limpar(e.currentTarget); onInput?.(e); }} {...area} />
      <ErroCampo id={id} erro={erro} />
      {dica && <p className="mt-1 text-xs text-text/60">{dica}</p>}
    </div>
  );
}

// Card com número grande e cor clarinha: ok (verde), nao (vermelho), pendente (amarelo) e total (azul).
export type TomCard = 'ok' | 'nao' | 'pendente' | 'total';
const TONS: Record<TomCard, { fundo: string; texto: string; icone: NomeIcone }> = {
  ok: { fundo: 'card-ok', texto: 'text-[#15803D]', icone: 'check' },
  nao: { fundo: 'card-nao', texto: 'text-[#B91C1C]', icone: 'alerta' },
  pendente: { fundo: 'card-pendente', texto: 'text-[#B45309]', icone: 'relogio' },
  total: { fundo: 'card-total', texto: 'text-[#1D4ED8]', icone: 'grafico' },
};
export const classeCard = (tom: TomCard) => TONS[tom].fundo;

export function CardNumero({ tom, valor, rotulo, detalhe, icone, children }: { tom: TomCard; valor: React.ReactNode; rotulo: string; detalhe?: React.ReactNode; icone?: NomeIcone; children?: React.ReactNode }) {
  const t = TONS[tom];
  return (
    <div className={`rounded-xl p-4 ${t.fundo}`}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-text/60">{rotulo}</p>
        <span className={t.texto}><Icone nome={icone ?? t.icone} className="h-5 w-5" /></span>
      </div>
      <p className={`mt-1 text-3xl font-bold ${t.texto}`}>{valor}</p>
      {children}
      {detalhe && <p className="mt-1 text-sm text-text/70">{detalhe}</p>}
    </div>
  );
}

// Trava de clique duplo: o botão de enviar ignora um segundo clique logo em seguida,
// e o botão com ação demorada fica desligado até ela terminar. Assim nada é gravado duas vezes.
export function Botao({ variante = 'primario', className = '', onClick, disabled, ...botao }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variante?: 'primario' | 'secundario' }) {
  const [ocupado, setOcupado] = useState(false);
  const ultimo = useRef(0);
  const estilo =
    variante === 'primario'
      ? 'bg-primary text-white hover:opacity-90'
      : 'border border-border bg-white text-text hover:border-primary';
  const envia = (botao.type ?? 'submit') === 'submit';
  return (
    <button className={`rounded-card px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50 ${estilo} ${className}`} disabled={disabled || ocupado} aria-busy={ocupado || undefined}
      onClick={(e) => {
        if (envia) {
          const agora = Date.now();
          if (agora - ultimo.current < 1500) { e.preventDefault(); return; }
          ultimo.current = agora;
        }
        const r = (onClick as ((ev: typeof e) => unknown) | undefined)?.(e);
        if (r instanceof Promise) { setOcupado(true); r.finally(() => setOcupado(false)); }
      }}
      {...botao} />
  );
}

export function Aviso({ tipo, children }: { tipo: 'erro' | 'ok' | 'info'; children: React.ReactNode }) {
  // Quem voltou da pré-visualização para corrigir não fez nada errado: não mostra como erro.
  if (children === VOLTOU_PARA_CORRIGIR) return null;
  const cor = tipo === 'erro' ? 'border-danger text-danger' : tipo === 'ok' ? 'border-success text-success' : 'border-border text-text/70';
  // Erro em texto passa pela troca de mensagens em inglês (navegador, código) por português.
  const texto = tipo === 'erro' && typeof children === 'string' ? emPortugues(children) : children;
  return <p className={`rounded-card border bg-white px-4 py-3 text-sm ${cor}`}>{texto}</p>;
}
