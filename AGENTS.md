# Para agentes de IA

- **Antes de qualquer mudança:** leia `docs/dev/FLUXO.md`. Spec, branch, pull request, versão e capturas do site seguem
  esse caminho. Nada de commit direto na `main`, e entrar na `main` não lança versão.
- **Sempre numa branch só, sem git worktree:** trabalhe direto na pasta principal do repositório e continue na mesma branch em uso até o dono pedir outra. Nunca crie worktrees em Temp nem em outra pasta, nem abra branches paralelas sem pedido explícito.
- **Lançar uma versão:** só a pedido do dono, com `.claude/skills/lancar-versao/SKILL.md`.
- **Saiu patch do jogo:** siga `.claude/skills/atualizar-patch/ROTEIRO.md`.
- **Como o código é dividido:** `docs/dev/ARCHITECTURE.md`. O nosso fica em `renderer/src/ext`, `main/src/ext`
  e `ipc/ext`; arquivo do Exiled Exchange 2 só ganha gancho marcado com `[ext]`.
- **Tela nova:** `docs/dev/DESIGN.md`. Todo estado vazio ou sem resultados usa `<ExtEmptyState>` (relíquia contextual em `public/images/ext/empty/`, frase de clima, orientação e CTA; memes só ocasionalmente) e barras horizontais usam altura uniforme via `--ext-control` ou `--ext-control-sm`. Callouts e alertas usam borda de 50% de transparência na cor semântica do papel (`tip` cinza, `info` azul-ardósia, `good` verde, `warn` âmbar, `bad` coral) com ícone próprio — nunca `--ext-bronze`. **NÃO** use `border-top`, `border-bottom` nem `<hr>` para separar contextos, seções ou listas: use espaço em `px`/`gap`/`margin` ou diferença sutil de superfície (até em tabelas, prefira evitar linhas horizontais).
- **Vídeo, imagem, copy ou interface:** antes de criar ou editar, leia o [anti-slop do Estúdio](../estudio/guias/qualidade/anti-slop.md) e consulte só o guia do formato e idioma em uso.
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

## Onde encontrar no app

| Assunto | No Estúdio | No app |
| --- | --- | --- |
| Decidir uma tela, texto ou peça | [Mesa](../estudio/aprovacao/README.md) e [Editorial](../estudio/guias/editorial/README.md) | [Padrão visual](docs/dev/DESIGN.md) |
| Anti-slop, tokens e interação | [Checklist](../estudio/guias/qualidade/anti-slop.md) | [Diretrizes de UI](docs/dev/ARCHITECTURE.md#diretrizes-de-ui) e [tokens do app](renderer/src/ext/ui/theme/tokens.css) |
| Arte, lore e tema | [Identidade](../estudio/guias/identidade/README.md) | [Arte](docs/addon/ARTE.md), [lore](docs/addon/LORE.md), [imagens](renderer/public/images/ext/) |
| Interface, traduções e recursos | [Mapa dos produtos](../estudio/guias/mapa-dos-produtos.md) | [Interface do overlay](renderer/src/ext/ui/), [traduções](renderer/src/ext/ui/i18n/) e [arquitetura](docs/dev/ARCHITECTURE.md) |
| Capturas e demonstração real | [Acervo de vídeo](../estudio/acervo/video/README.md) | [Roteiros de captura](local-assets/skin-overgrim/) e [roteiro da vitrine](../overgrim-site/docs/companion/CAPTURAS.md) |
| Release, privacidade e assinatura | [Referências replicadas](../estudio/referencias/produtos/README.md) | [Fluxo](docs/dev/FLUXO.md), [changelog](CHANGELOG.md), [privacidade](PRIVACY.pt-BR.md) e [assinatura](CODE_SIGNING.md) |
