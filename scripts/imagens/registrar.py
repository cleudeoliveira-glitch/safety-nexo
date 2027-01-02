"""Coloca uma imagem gerada na biblioteca do Safety Nexo, já otimizada, como "em revisão".

Uso (na raiz do projeto):
  python3 scripts/imagens/registrar.py <id-do-catalogo> <imagem.png> "<ferramenta usada>"

- Reduz para no máximo 1600 px de largura e salva em WebP (qualidade 82): fica leve e nítida na TV.
- Grava no caminho do campo "arquivo" do catálogo (apps/web/public/biblioteca/...).
- Muda a situação para "em-revisao". O cliente só vê depois de aprovada (scripts/imagens/aprovar.py).
Precisa do Pillow (pip install pillow).
"""
import json, sys, datetime, pathlib
from PIL import Image

RAIZ = pathlib.Path(__file__).resolve().parents[2]
CATALOGO = RAIZ / 'apps/web/lib/biblioteca-imagens.json'

def main():
    if len(sys.argv) < 4:
        sys.exit(__doc__)
    ident, origem, ferramenta = sys.argv[1], pathlib.Path(sys.argv[2]), sys.argv[3]
    dados = json.loads(CATALOGO.read_text(encoding='utf-8'))
    item = next((i for i in dados['imagens'] if i['id'] == ident), None)
    if not item:
        sys.exit(f'Não achei "{ident}" no catálogo. Escreva o pedido no catálogo antes de registrar.')
    destino = RAIZ / 'apps/web/public' / item['arquivo'].lstrip('/')
    destino.parent.mkdir(parents=True, exist_ok=True)
    img = Image.open(origem).convert('RGB')
    if img.width > 1600:
        img = img.resize((1600, round(img.height * 1600 / img.width)), Image.LANCZOS)
    img.save(destino, 'WEBP', quality=82, method=6)
    item['situacao'] = 'em-revisao'
    item['origem'] = {'ferramenta': ferramenta, 'data': datetime.date.today().isoformat()}
    item['validacao'] = None
    CATALOGO.write_text(json.dumps(dados, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'{destino.relative_to(RAIZ)}: {img.width}x{img.height}, {destino.stat().st_size // 1024} KB, em revisão.')

main()
