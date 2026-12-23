# Para agentes de IA

- **Saiu patch do jogo:** siga `.claude/skills/atualizar-patch/ROTEIRO.md`.
- **Como o código é dividido:** `docs/addon/ARCHITECTURE.md`. O nosso fica em `renderer/src/ext`, `main/src/ext`
  e `ipc/ext`; arquivo do Exiled Exchange 2 só ganha gancho marcado com `[ext]`.
- **Tela nova:** `docs/addon/DESIGN.md`.
- **`docs/` e `.specs/` só existem na máquina de quem mantém**, fora do git: nunca as adicione a um commit
  nem ligue um arquivo público a elas. Sem elas, siga o `CONTRIBUTING.md`.
- **Antes de entregar**, da pasta `renderer`: `npx vitest run`, `npx vitest run --root ../tests/main-ext`,
  `npm run check-types`, `npx eslint src/ext --ext .ts,.vue`.
