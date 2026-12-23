# Para agentes de IA

- **Saiu patch do jogo:** siga `.claude/skills/atualizar-patch/ROTEIRO.md`.
- **Como o código é dividido:** `docs/dev/ARCHITECTURE.md`. O nosso fica em `renderer/src/ext`, `main/src/ext`
  e `ipc/ext`; arquivo do Exiled Exchange 2 só ganha gancho marcado com `[ext]`.
- **Tela nova:** `docs/dev/DESIGN.md`.
- **`.specs/` e `docs/` são locais**, fora do git, com exceção de `docs/dev`. Nunca as adicione a um commit nem
  ligue um arquivo público a elas.
- **Antes de entregar**, da pasta `renderer`: `npx vitest run`, `npx vitest run --root ../tests/main-ext`,
  `npm run check-types`, `npx eslint src/ext --ext .ts,.vue`.
