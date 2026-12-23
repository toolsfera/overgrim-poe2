# Para agentes de IA

- **Saiu patch do jogo:** siga `.claude/skills/atualizar-patch/ROTEIRO.md`.
- **Como o código é dividido:** `CONTRIBUTING.md`. O nosso fica em `renderer/src/ext`, `main/src/ext`
  e `ipc/ext`; arquivo do Exiled Exchange 2 só ganha gancho marcado com `[ext]`.
- **Tela nova:** reuse as peças de uma parecida; `renderer/src/ext/ui/design.test.ts` cobra o padrão.
- **`docs/` e `.specs/` são pastas locais**, fora do git. Se existirem, leia (arquitetura e padrão visual estão em
  `docs/addon`), mas nunca as adicione a um commit nem ligue um arquivo público a elas.
- **Antes de entregar**, da pasta `renderer`: `npx vitest run`, `npx vitest run --root ../tests/main-ext`,
  `npm run check-types`, `npx eslint src/ext --ext .ts,.vue`.
