---
name: lancar-versao
description: Prepara e monta uma versão nova do Overgrim no GitHub, com instalador, portátil e notas. Use quando pedirem para lançar, publicar ou preparar uma versão ou release do app.
---

O caminho completo, da spec à publicação, está em `docs/dev/FLUXO.md`. Para lançar, siga na ordem:

1. Confira que não há nada sem commit e que os testes passam (`AGENTS.md`).
2. Leia o que está em "Unreleased" no `CHANGELOG.md` e compare com os commits desde a última versão.
   Complete o que faltar, em inglês, do ponto de vista de quem joga.
   Escreva o principal em `renderer/src/ext/dev/release/news/next.json`, em pt e en: até 40 linhas curtas, o que a
   pessoa ganhou e não como foi feito. É o que aparece na página de atualizações do site e na descrição da release no
   GitHub, que sai sempre em português e em inglês, em lista.
3. Sugira o número: o do meio sobe com novidade (0.2.0), o último só com correção (0.1.1).
4. Rode `node renderer/src/ext/dev/showcase/captures.mjs check`. Com imagem velha, refaça as capturas do site antes
   (`docs/dev/FLUXO.md`, passo 6).
5. Numa branch `release/X.Y.Z`, rode o `prepare` e faça o commit.
6. Peça a confirmação da pessoa antes do push, do merge e de rodar o Addon Release.
7. Quando o rascunho sair, confira se tem os cinco arquivos (instalador, portátil, `blockmap`, `latest.yml` e `SHA256SUMS.txt`) e as notas certas, e mostre o link.

Nunca publique o rascunho: quem mantém o projeto testa no jogo e clica em "Publish release".
