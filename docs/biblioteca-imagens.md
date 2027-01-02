# Biblioteca de imagens do Safety Nexo

Imagens profissionais para treinamentos, DDS, SIPAT, campanhas, cartilhas e integração.
Ficam dentro do próprio site (sem custo de armazenamento extra) e só aparecem para os clientes depois da revisão técnica.

## Onde fica cada coisa

| O quê | Onde |
|---|---|
| Arquivos das imagens (WebP, até 1600 px) | `apps/web/public/biblioteca/<norma>/<id>.webp` |
| Catálogo (norma, tema, uso, slide, situação, pedido, quem aprovou) | `apps/web/lib/biblioteca-imagens.json` |
| Funções para buscar imagem por slide, uso, norma e tema | `apps/web/lib/bibliotecaImagens.ts` |
| Lista de todos os slides e o visual de cada um hoje | `docs/biblioteca-imagens-inventario.csv` (gerar de novo com `node scripts/imagens/inventario.cjs`) |
| Colocar imagem gerada como "em revisão" | `scripts/imagens/registrar.py` |
| Aprovar ou recusar | `scripts/imagens/aprovar.py` |

Nome do arquivo: `<treinamento>-s<slide>-<assunto>`, por exemplo `nr01-s03-riscos-padaria`.
Uma imagem pode servir a vários slides e a vários usos (campo `slides` e campo `usos`).

## Situações

1. **aguardando-geracao**: o pedido (prompt) está escrito no catálogo, a imagem ainda não existe.
2. **em-revisao**: a imagem foi gerada. Aparece só na prévia do ADM (`/material?previa=imagens`), lado a lado com o slide de hoje.
3. **aprovada**: aparece para todos os clientes. A foto própria da consultoria, quando existe, continua na frente.
4. **recusada**: não aparece em lugar nenhum. Fica no catálogo como histórico.

## Revisão técnica antes de aprovar

- EPI certo para a tarefa, bem colocado (jugular do capacete, protetor auricular, luva do tipo certo, cinto com talabarte no ponto certo).
- Máquina com proteção, sinalização e cores conforme NR-12 e NR-26.
- Nada que ensine o jeito errado sem dizer que é errado (se for o exemplo do "Nunca faça", a legenda tem que dizer).
- Sem texto inventado dentro da imagem, sem marca de empresa, sem rosto de pessoa real.
- Sem cara de desenho infantil.

## Fluxo para criar ou atualizar um treinamento

1. Claude monta ou revisa o conteúdo do treinamento pela norma vigente (slides, roteiro, prova, ficha).
2. Claude marca quais slides precisam de imagem e escreve o pedido de cada uma no catálogo (`aguardando-geracao`).
3. Geração: no computador do Rodrigo, pelo Codex com a assinatura ChatGPT Plus (ver abaixo). Nada é gerado quando o cliente abre a aula.
4. Claude pega as imagens, roda `registrar.py` (otimiza e marca `em-revisao`) e abre um PR.
5. Cleude ou Rodrigo conferem na prévia `/material?previa=imagens` (site oficial, entrando como ADM).
6. Aprovadas: `aprovar.py` e o PR é juntado. Recusadas: Claude reescreve o pedido e gera de novo.

## Geração com o Codex (assinatura ChatGPT Plus)

Pela documentação oficial da OpenAI (learn.chatgpt.com/docs/pricing e /docs/image-generation, conferida em 02/01/2027):
o plano Plus inclui o Codex no CLI, e a geração de imagem do Codex (modelo gpt-image-2) entra no mesmo limite de uso,
gastando de 3 a 5 vezes mais que uma mensagem comum. O plano Free não tem geração de imagem no Codex.
Passando do limite, o Codex para até o limite renovar; **não comprar créditos** e **não usar chave de API** (essas têm cobrança).

Precisa, no computador do Rodrigo (Windows):

1. Node.js 18.18 ou mais novo.
2. `npm install -g @openai/codex` (instala o Codex CLI oficial).
3. `codex login` e entrar com a conta do ChatGPT (abre o navegador; a senha não passa pelo Claude).

Comando para gerar uma imagem (PowerShell, dentro de uma pasta só para imagens; aspas simples por causa do `$`):

```powershell
cd C:\Claude\imagens-safety-nexo
codex exec --sandbox workspace-write '$imagegen <pedido do catálogo>. Salve o resultado como <id>.png nesta pasta.'
```

**Resultado do piloto (02/01/2027, notebook do Rodrigo, Codex CLI 0.180.0, login pelo ChatGPT Plus):**
no modo automático (`codex exec`) a ferramenta de imagem não apareceu e o Codex só ofereceu o caminho com `OPENAI_API_KEY` (API paga).
Nada foi gerado e nada foi cobrado. Sem chave de API, os caminhos sem custo extra são: testar o `codex` interativo, com o Rodrigo na frente da tela,
ou gerar no próprio ChatGPT (site ou app, dentro do limite do Plus) e salvar o arquivo em `C:\Claude\Criação Site\imagens-safety-nexo` com o nome do `id`.
Daí em diante o Claude pega o arquivo, roda `registrar.py` e liga ao slide.

O plugin `openai/codex-plugin-cc` não é necessário para imagens: ele serve para o Codex revisar código ou assumir tarefas dentro do Claude Code.
