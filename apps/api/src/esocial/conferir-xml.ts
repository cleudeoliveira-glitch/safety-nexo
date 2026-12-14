// Conferência do XML do evento antes de assinar e antes de enviar.
// Não substitui o validador do governo: confere a estrutura e os formatos dos campos pelos tipos
// dos Esquemas XSD S-1.3 (datas, CPF, CNPJ, UF, horas, Id do evento, campos vazios e obrigatórios).
// Assim um erro de digitação aparece aqui, em português, e não volta como rejeição do eSocial.

export type No = { nome: string; attrs: Record<string, string>; filhos: No[]; texto: string };

const UFS = new Set(['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO']);
// Padrão TS_Id do XSD: "ID" + tpInsc + inscrição com 14 posições + AAAAMMDDHHMMSS + sequencial de 5 dígitos.
const ID_EVENTO = /^ID\d[A-Z0-9]{12}\d{21}$/;
const LEIAUTE = 'v_S_01_03_00';

// Lê o XML gerado pelo sistema. Devolve null se as marcas não fecham.
export function lerXml(xml: string): No | null {
  const corpo = xml.replace(/<\?xml[^>]*\?>/, '').trim();
  const raiz: No = { nome: '#', attrs: {}, filhos: [], texto: '' };
  const pilha: No[] = [raiz];
  const marca = /<(\/?)([A-Za-z_][\w:.-]*)((?:\s+[\w:.-]+\s*=\s*"[^"]*")*)\s*(\/?)>|([^<]+)/g;
  let pos = 0;
  for (let m = marca.exec(corpo); m; m = marca.exec(corpo)) {
    if (m.index !== pos) return null; // sobrou algo que não é marca nem texto
    pos = marca.lastIndex;
    const topo = pilha[pilha.length - 1];
    if (m[5] !== undefined) { topo.texto += m[5]; continue; }
    const [, fecha, nome, atributos, auto] = m;
    if (fecha) {
      if (topo.nome !== nome || pilha.length === 1) return null;
      pilha.pop();
      continue;
    }
    const attrs: Record<string, string> = {};
    for (const a of atributos.matchAll(/([\w:.-]+)\s*=\s*"([^"]*)"/g)) attrs[a[1]] = a[2];
    const no: No = { nome, attrs, filhos: [], texto: '' };
    topo.filhos.push(no);
    if (!auto) pilha.push(no);
  }
  if (pos !== corpo.length || pilha.length !== 1 || raiz.filhos.length !== 1) return null;
  return raiz.filhos[0];
}

const todos = (no: No, nome: string): No[] => [...(no.nome === nome ? [no] : []), ...no.filhos.flatMap((f) => todos(f, nome))];
const filho = (no: No | undefined, caminho: string) => caminho.split('/').reduce<No | undefined>((n, p) => n?.filhos.find((f) => f.nome === p), no);

function dataValida(t: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) return false;
  const d = new Date(`${t}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === t;
}
const horaValida = (t: string) => /^([01]\d|2[0-3])[0-5]\d$/.test(t);

// Formato de cada campo pelo nome (tipos do XSD S-1.3).
const FORMATOS: { campos: string[]; ok: (t: string) => boolean; diz: string }[] = [
  { campos: ['cpfTrab', 'cpfResp'], ok: (t) => /^\d{11}$/.test(t), diz: 'precisa ter 11 números' },
  { campos: ['cnpjLab'], ok: (t) => /^\d{14}$/.test(t), diz: 'precisa ter 14 números' },
  { campos: ['tpAmb'], ok: (t) => t === '1' || t === '2', diz: 'precisa ser 1 (produção) ou 2 (produção restrita)' },
  { campos: ['tpInsc'], ok: (t) => /^[1-4]$/.test(t), diz: 'tem valor inválido' },
  { campos: ['uf', 'ufCRM', 'ufOC'], ok: (t) => UFS.has(t), diz: 'não é uma UF válida' },
  { campos: ['cep'], ok: (t) => /^\d{8}$/.test(t), diz: 'precisa ter 8 números' },
  { campos: ['codMunic'], ok: (t) => /^\d{7}$/.test(t), diz: 'precisa ter os 7 números do código IBGE' },
  { campos: ['hrAcid', 'hrAtendimento'], ok: horaValida, diz: 'não é uma hora válida (HHMM)' },
  { campos: ['hrsTrabAntesAcid'], ok: (t) => /^\d{2}[0-5]\d$/.test(t), diz: 'precisa estar em HHMM' },
  { campos: ['codCID'], ok: (t) => /^[A-Z]\d{2,3}$/.test(t), diz: 'não é um CID válido' },
  { campos: ['nrCRM'], ok: (t) => /^\d{1,10}$/.test(t), diz: 'precisa ter só números (até 10)' },
  { campos: ['indRetif'], ok: (t) => t === '1' || t === '2', diz: 'tem valor inválido' },
];
// Campos de data: começam com "dt" (dtAso, dtExm, dtAcid, dtIniAfast...).
const ehData = (nome: string) => /^dt[A-Z]/.test(nome);
// Datas que não podem estar no futuro.
const SEM_FUTURO = new Set(['dtAso', 'dtExm', 'dtAcid', 'dtAtendimento', 'dtExame', 'dtObito', 'ultDiaTrab']);

// O que cada evento precisa ter, no mínimo.
const OBRIGATORIOS: Record<string, string[]> = {
  evtMonit: ['ideEvento', 'ideEmpregador', 'ideVinculo/cpfTrab', 'exMedOcup/tpExameOcup', 'exMedOcup/aso/dtAso', 'exMedOcup/aso/resAso', 'exMedOcup/aso/exame', 'exMedOcup/aso/medico/nmMed'],
  evtExpRisco: ['ideEvento', 'ideEmpregador', 'ideVinculo/cpfTrab', 'infoExpRisco/dtIniCondicao', 'infoExpRisco/infoAmb', 'infoExpRisco/infoAtiv/dscAtivDes', 'infoExpRisco/agNoc/codAgNoc', 'infoExpRisco/respReg/cpfResp'],
  evtCAT: ['ideEvento', 'ideEmpregador', 'ideVinculo/cpfTrab', 'cat/dtAcid', 'cat/tpAcid', 'cat/tpCat', 'cat/codSitGeradora', 'cat/localAcidente/tpLocal', 'cat/parteAtingida/codParteAting', 'cat/agenteCausador/codAgntCausador'],
  evtAfastTemp: ['ideEvento', 'ideEmpregador', 'ideVinculo/cpfTrab', 'infoAfastamento'],
  evtToxic: ['ideEvento', 'ideEmpregador', 'ideVinculo/cpfTrab', 'ideVinculo/matricula', 'toxicologico/dtExame', 'toxicologico/cnpjLab', 'toxicologico/codSeqExame', 'toxicologico/nmMed'],
  evtExclusao: ['ideEvento', 'ideEmpregador', 'infoExclusao/tpEvento', 'infoExclusao/nrRecEvt'],
};
const EVENTO_DO_TIPO: Record<string, string> = {
  'S-2220': 'evtMonit', 'S-2240': 'evtExpRisco', 'S-2210': 'evtCAT', 'S-2230': 'evtAfastTemp', 'S-2221': 'evtToxic', 'S-3000': 'evtExclusao',
};

// Devolve a lista de problemas, em português. Lista vazia = XML conferido.
export function conferirXml(tipo: string, xml: string, hoje = new Date()): string[] {
  const erros: string[] = [];
  const raiz = lerXml(xml);
  if (!raiz) return ['o XML está mal formado (alguma marca não fecha)'];
  if (raiz.nome !== 'eSocial') return ['o XML não começa pelo grupo eSocial'];
  const esperado = EVENTO_DO_TIPO[tipo];
  const evento = raiz.filhos.find((f) => f.nome !== 'Signature' && f.nome !== 'ds:Signature');
  if (!evento || (esperado && evento.nome !== esperado)) return [`o XML não é de um ${tipo}`];
  const ns = raiz.attrs.xmlns ?? '';
  if (!ns.endsWith(`/schema/evt/${evento.nome}/${LEIAUTE}`)) erros.push(`a versão do leiaute não é a ${LEIAUTE}`);
  if (!ID_EVENTO.test(evento.attrs.Id ?? '')) erros.push('o Id do evento não segue o padrão do eSocial');

  for (const caminho of OBRIGATORIOS[evento.nome] ?? []) {
    if (!filho(evento, caminho)) erros.push(`falta o campo ${caminho.split('/').pop()}`);
  }
  const nrInsc = filho(evento, 'ideEmpregador/nrInsc')?.texto ?? '';
  if (!/^\d{8}$/.test(nrInsc)) erros.push('o CNPJ do empregador (raiz com 8 números) está errado');

  const hojeTxt = new Date(hoje.getTime() - 3 * 3600_000).toISOString().slice(0, 10);
  const visitar = (no: No) => {
    const t = no.texto.trim();
    if (!no.filhos.length) {
      if (!t) erros.push(`o campo ${no.nome} está vazio`);
      else {
        for (const f of FORMATOS) if (f.campos.includes(no.nome) && !f.ok(t)) erros.push(`o campo ${no.nome} (${t}) ${f.diz}`);
        if ((ehData(no.nome) || no.nome === 'ultDiaTrab') && !dataValida(t)) erros.push(`a data ${no.nome} (${t}) não é válida`);
        else if (SEM_FUTURO.has(no.nome) && t > hojeTxt) erros.push(`a data ${no.nome} (${t}) está no futuro`);
      }
    }
    no.filhos.forEach(visitar);
  };
  evento.filhos.forEach(visitar);

  // nrInsc do local (CNPJ completo) aparece em outros grupos com 14 números.
  for (const n of todos(evento, 'nrInsc')) if (n !== filho(evento, 'ideEmpregador/nrInsc') && !/^\d{14}$/.test(n.texto.trim())) erros.push('o CNPJ do local precisa ter 14 números');
  return [...new Set(erros)];
}
