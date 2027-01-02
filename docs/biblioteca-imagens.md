# Biblioteca de imagens dos treinamentos

Imagens profissionais nos slides dos treinamentos, geradas no ChatGPT (dentro do limite da assinatura, sem API paga),
importadas de uma vez por ZIP e liberadas aos clientes só depois da revisão técnica.

## Passo a passo

1. **Pedidos**: `docs/pedidos-imagens-treinamentos.md` tem um pedido por slide, com o nome do arquivo de cada imagem
   (`nr01-s03.png` = treinamento `nr01`, slide 3). Para gerar de novo depois de mudar os slides:
   `node scripts/imagens/pedidos.cjs > docs/pedidos-imagens-treinamentos.md`.
2. **Gerar**: colar os pedidos no ChatGPT e salvar cada imagem com o nome indicado.
3. **Importar**: entrar como ADM da plataforma em `/material?previa=imagens` e escolher o ZIP (ou as imagens soltas).
   O sistema liga cada imagem ao slide pelo nome. Se o nome não bater, a imagem aparece com miniatura para você escolher o treinamento e o slide à mão, ou deixar de fora.
   Antes de subir, cada imagem é reduzida no navegador para no máximo 1600 px, em WebP, para ficar leve.
4. **Revisar**: no treinamento, a prévia mostra o slide como está hoje e o slide com a imagem nova.
   Botões: Aprovar e usar neste slide, Recusar, Excluir e Mudar para outro slide.
5. **Aprovada**: passa a aparecer para todos os clientes naquele slide. A aprovada anterior do mesmo slide sai e fica como recusada, para histórico.
   A foto própria da consultoria, quando existe, continua na frente.

Nomes aceitos: `nr01-s03.png`, `NR01-S03 (2).PNG`, `nr13-caldeira-s07.jpg`, `nr01_slide_4.webp`.

## Revisão técnica antes de aprovar

- EPI certo para a tarefa e bem colocado (jugular do capacete, protetor auricular, luva do tipo certo, cinto com talabarte no ponto certo).
- Máquina com proteção, sinalização e cores conforme a NR-12 e a NR-26.
- Nada que ensine o jeito errado sem dizer que é errado.
- Sem texto inventado dentro da imagem, sem marca de empresa, sem rosto de pessoa real.
- Sem cara de desenho infantil.

## Onde fica

| O quê | Onde |
|---|---|
| Tabela | `ImagemBiblioteca` (material, slide, situação, quem revisou) |
| Arquivos | Supabase Storage, pasta `biblioteca-imagens` (disco no uso local) |
| API | `apps/api/src/biblioteca-imagens` (ler as aprovadas: qualquer usuário; importar e revisar: só o ADM) |
| Tela | `apps/web/app/material/page.tsx` e `components/ImportarImagensZip.tsx` |
| Nome do arquivo → slide | `apps/web/lib/bibliotecaImagens.ts` (`lerNomeArquivo`) |
| Lista de todos os slides | `docs/biblioteca-imagens-inventario.csv` (`node scripts/imagens/inventario.cjs`) |

## Codex (verificado em 02/01/2027)

A documentação da OpenAI diz que o Plus inclui geração de imagem no Codex. No notebook do Rodrigo (Windows, Codex CLI 0.180.0,
login pelo ChatGPT Plus), o recurso `image_generation` aparece ligado, mas a ferramenta não fica disponível, nem no modo automático
nem no interativo. O Codex só oferece o caminho pago, com `OPENAI_API_KEY`. Há relatos abertos do mesmo problema no Windows
(openai/codex #19133, #61532 e #36832). Se a OpenAI corrigir, o Codex pode salvar as imagens com os mesmos nomes numa pasta, e o ZIP entra do mesmo jeito.
