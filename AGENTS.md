# Para agentes de IA

- **Antes de qualquer mudança:** leia `docs/dev/FLUXO.md`. Spec, branch, pull request, versão e capturas do site seguem
  esse caminho. Nada de commit direto na `main`, e entrar na `main` não lança versão.
- **Sempre numa branch só, sem git worktree:** trabalhe direto na pasta principal do repositório e continue na mesma branch em uso até o dono pedir outra. Nunca crie worktrees em Temp nem em outra pasta, nem abra branches paralelas sem pedido explícito.
- **Lançar uma versão:** só a pedido do dono, com `.claude/skills/lancar-versao/SKILL.md`.
- **Saiu patch do jogo:** siga `.claude/skills/atualizar-patch/ROTEIRO.md`.
- **Como o código é dividido:** `docs/dev/ARCHITECTURE.md`. O nosso fica em `renderer/src/ext`, `main/src/ext`
  e `ipc/ext`; arquivo do Exiled Exchange 2 só ganha gancho marcado com `[ext]`.
- **Tela nova:** `docs/dev/DESIGN.md`. Todo estado vazio ou sem resultados usa `<ExtEmptyState>` (relíquia contextual em `public/images/ext/empty/`, frase de clima, orientação e CTA; memes só ocasionalmente) e barras horizontais usam altura uniforme via `--ext-control` ou `--ext-control-sm`.
- **`.specs/` e `docs/` são locais**, fora do git, com exceção de `docs/dev`. Nunca as adicione a um commit nem
  ligue um arquivo público a elas.
- **Testar com o app no Windows:** rode `npm run dev` na raiz para usar uma cópia do perfil instalado.
  Use `npm run dev -- zero` para a primeira abertura e `npm run dev -- upgrade "pasta do backup"` para migração.
  O roteiro fica em `npm run dev -- --help` e em [DEVELOPING.md](DEVELOPING.md#how-to-develop).
  Quando o dono preferir operar o desktop, indique o comando, o caminho do checkout e os passos no jogo.
- **Overlay em dev (uma vez só, ao terminar):** não fique abrindo e fechando o app durante as edições. Quando terminar todas as alterações, garanta o app aberto a partir da pasta principal (`npm run dev` — reiniciando uma única vez se já estava rodando e o HMR recarregou ou quebrou o overlay) e confira nos processos e no log do Electron que o overlay abriu corretamente e sem erros de console (`Overlay console:error`, além do `DEV MODE` esperado).
- **Durante o trabalho**, só os testes do que mudou: `npx vitest run <pasta ou nome>` (`docs/dev/FLUXO.md`, passo 3).
- **Ao fechar a implementação**, uma vez, da pasta `renderer`: `npx vitest run`, `npx vitest run --root ../tests/main-ext`,
  `npm run check-types`, `npx eslint src/ext --ext .ts,.vue`.
