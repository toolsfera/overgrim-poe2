# Padrão visual

Uma tela nova se monta com as peças abaixo. O que muda entre telas é o conteúdo, não o desenho.

## Peças com opções

`ipc/ext/pieces.ts` lista as peças que o usuário troca em Configurações → Skins → Peças: ícones,
botão principal, linhas das tabelas, cantos, peças do Verificador, cabeçalho,
espaço, arte dos itens e títulos. A escolha vale para o app inteiro e aparece na hora.

Para criar uma peça ou uma opção:
1. uma linha em `PIECES`;
2. o desenho em `renderer/src/ext/ui/theme/pieces.css`, pelo atributo `data-ext-<peça>`;
3. o nome em `settings.pieces` (`pt.ts` e `en.ts`).

As cores saem dos tokens da skin (`--ext-gold`, `--ext-glow`...). Nenhuma opção fixa um tom.

## Tamanho dos controles

Cada nível é menor que o de cima. Os números ficam só em `theme/tokens.css`; tela nenhuma fixa os seus.

| Nível | Altura | Lados | Letra | Tokens |
| --- | --- | --- | --- | --- |
| Título da tela | | | 1.25rem | `--ext-text-title` |
| Título de seção ou caixa | | | 1.125rem | `--ext-text-box` |
| 1. Aba de tela (`<ExtTabs nav>`) | 2.25rem | 0.875rem | 1rem | `--ext-nav*` |
| 2. Opção (`ExtTabs`), etiqueta e botão principal | 2rem | 0.75rem | 0.875rem | `--ext-option*` |
| 3. Botão, campo e lista suspensa | 1.75rem | 0.625rem | 0.875rem | `--ext-control*` |
| 4. Pequeno (`sm`) e opções nas janelas soltas | 1.5rem | 0.5rem | 0.8125rem | `--ext-control-sm*` |

O botão principal tem a altura do nível 2, com 1rem dos lados e letra de 1rem. A letra das opções é igual
à dos botões porque é a comum, que já parece maior que o versalete.

## O que usar

- **Ícone:** `<ExtIcon name="..." />`. Glifo novo entra em `ui/icons/glyphs.ts`, nos dois estilos. Os ícones de fonte das telas do EE2 são trocados por fora,
  em `ui/icons/ee2-icons.ts`.
- **Botão:** `ExtButton`. `variant="primary"` é a ação da janela, uma só por tela.
- **Tabela:** `<table class="ext-table">` (`theme/table.css`). Número e preço levam `ext-table__num`,
  título de grupo `ext-table__group`, linha escolhida `data-on`. Preço sempre na última coluna.
- **Trocar de tela dentro da janela:** `<ExtTabs nav>`, o mais forte.
- **Escolher uma opção:** `ExtTabs`.
- **Escolher pela arte:** `.ext-pieces` com `.ext-piece`; a faixa de estado é `.ext-piece__state`
  (`data-tone="good|warn|bad"`).
- **Escolher a peça** (`crafting/PiecePicker.vue`, em Runas, Essências, Bases, Mods por base e Filtro de
  loot → Build): um cartão comprido por grupo e todas as peças que couberem, clicáveis, as vestidas
  primeiro. Com o mouse em cima, as que sobraram abrem por cima do conteúdo, cada uma embaixo do
  cartão do grupo dela, que cresce como uma caixa só (borda grossa só embaixo); a fileira não se mexe.
- **Mouse em cima e escolhida:** o mouse muda só a borda, em bronze. Borda e texto dourados são só da
  escolhida (`.ext-piece`, `.ext-chip`).
- **Escolher um item, gema ou busca:** `.ext-chip`, ícone e nome.
- **Perguntar à IA:** `ContextualAi`. O botão é um `ExtButton` sem margem: o espaço em volta e o que
  acontece com a linha quando ela abre são da tela que o usa.
- **Comparar ganhos:** `build-checker/ImpactRow.vue`: arte, nome, barra de um tom só e a porcentagem escrita,
  sempre nas mesmas colunas. Dourado soma, vermelho tira. Zero é "não muda o dano", nunca "inútil".
- **Fixo sobre o jogo:** widget sem a flag `invisible-on-blur`, com `keep-size` e alças
  (`leveling/WidgetXpTracker.vue`, `build-checker/WidgetGemSteps.vue`). Só mostra, porque o mouse passa
  direto para o jogo. O botão do canto (`hud/HudSwitch.vue`) isola esses widgets para arrumar a tela.
- **Abrir mais:** `ExtFold`, nunca `<details>` direto.
- **Tudo que abre e fecha tem a flecha:** para baixo fechado, para cima aberto, girando no clique. `ExtButton` e `ExtFold` já
  fazem isso com `aria-expanded`. Em botão próprio: `<ExtIcon name="chevron-down" class="ext-chevron" />` dentro dele.
- **Lista fora de tabela:** `.ext-list` (segue a opção "Linhas das tabelas").
- **Caixa:** borda `--ext-line`, fundo `--ext-well` e um respiro pronto: `--ext-pad-box` (conteúdo),
  `--ext-pad-row` (linha ou número) ou `--ext-pad-chip`. Destaque é a borda inteira, nunca só um lado.
- **Título:** `--ext-text-box` em seção e caixa, `--ext-text-hero` no nome em destaque.
- **Ícone com texto que pode quebrar:** `.ext-line`. O alinhamento já vem do `ExtIcon`.
- **Número do personagem:** `ExtStat`. Só fica colorido o que está abaixo do alvo.
- **Marcar como feito na linha:** `ExtTick`, vazio até marcar.
- **Tirar ou apagar algo:** faça na hora e chame `offerUndo(<o que>, <como voltar>)` (`toast/toast-store.ts`): o aviso
  traz "Desfazer" por 5 segundos. Numa lista que se mexe, a linha espera no lugar (`gem-swaps-store.ts`).
- **Ficha de um assunto** (chefe, mecânica): `endgame/sheet.css`, com `StepList` de um lado e `ItemPrices` do outro.
  O próximo passo de uma lista leva o fundo âmbar; só um por tela.
- **Urgência (Verificador):** a cor cobre o cartão. Vermelho em no máximo três peças (`urgentSlots`) e nas
  defesas longe do alvo, barra âmbar no resto a trocar, e o que está bom recua com `--ext-dim`. "Buscar no
  mercado" é um botão comum, na linha do título.

## Regras

- Melhorar o desenho **nunca tira informação**: comparações, motivos e alternativas ficam. O usuário
  recusou versões simplificadas das telas.
- Janelas de preço, widgets por cima do jogo, menu, gemas, skins e Filtro de loot são referência de
  gosto. Podem mudar, desde que a essência e os detalhes fiquem.
- Caixa ou faixa em vez de linha separando. Sem barra colorida na lateral de caixa.
- Cor só quando muda uma decisão. O que está em dia fica neutro.

`ui/design.test.ts` falha quando uma tela foge disso.
