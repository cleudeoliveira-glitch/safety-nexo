"""Aprova ou recusa uma imagem da biblioteca depois da revisão técnica.

Uso (na raiz do projeto):
  python3 scripts/imagens/aprovar.py <id> aprovada "Cleude de Oliveira" "observação opcional"
  python3 scripts/imagens/aprovar.py <id> recusada "Cleude de Oliveira" "o que estava errado"

Aprovada: passa a aparecer para todos os clientes nos slides ligados a ela.
Recusada: some da prévia; o arquivo pode ser apagado ou gerado de novo com outro pedido.
"""
import json, sys, datetime, pathlib

RAIZ = pathlib.Path(__file__).resolve().parents[2]
CATALOGO = RAIZ / 'apps/web/lib/biblioteca-imagens.json'

if len(sys.argv) < 4 or sys.argv[2] not in ('aprovada', 'recusada'):
    sys.exit(__doc__)
ident, situacao, por = sys.argv[1], sys.argv[2], sys.argv[3]
dados = json.loads(CATALOGO.read_text(encoding='utf-8'))
item = next((i for i in dados['imagens'] if i['id'] == ident), None)
if not item:
    sys.exit(f'Não achei "{ident}" no catálogo.')
if situacao == 'aprovada' and item['situacao'] != 'em-revisao':
    sys.exit('Só dá para aprovar imagem que já foi gerada e está em revisão.')
item['situacao'] = situacao
item['validacao'] = {'por': por, 'data': datetime.date.today().isoformat(), **({'observacao': sys.argv[4]} if len(sys.argv) > 4 else {})}
CATALOGO.write_text(json.dumps(dados, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(f'{ident}: {situacao}.')
