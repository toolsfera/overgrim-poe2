# Padrão visual

Uma tela nova se monta com as peças abaixo. O que muda entre telas é o conteúdo, não o desenho.

## Estrutura da janela

Toda janela do painel usa `AppView` na raiz: ela traz o cabeçalho, a superfície e o respiro. Cada coisa tem um lugar:

| Lugar     | O que vai                                                                                     | Nunca                       |
| --------- | --------------------------------------------------------------------------------------------- | --------------------------- |
| `header`  | `AppWindowBanner` com o nome, de quem são os dados e, em `actions`, os atalhos da janela      | Aviso longo, segundo título |
| `toolbar` | O que muda o conteúdo: peça, abas, filtros e busca, na mesma fileira quando couber            | Texto de explicação         |
| corpo     | A decisão primeiro, depois o conteúdo. Dicas e fontes no fim                                  | Título que repete a aba     |
| `aside`   | O que se consulta enquanto lê: a ficha do escolhido. `aside="before"` sobe em janela estreita | Ação principal              |
| `footer`  | Só controles, presos à vista                                                                  | Dicas                       |

A lateral abre a partir de 64rem de largura da janela. `sized` dá à janela solta a medida padrão.
Caixa dentro de caixa: no máximo um fundo por nível, sem contorno. O contorno marca a escolhida ou um aviso.

## Os quatro desenhos

Uma janela nova começa por um destes. Misturar dois numa tela só, apenas em abas diferentes.

| Desenho            | Estrutura                                                                         | Peças                                                                                          |
| ------------------ | --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Escolher e decidir | Lista de um lado; do outro, arte e nome, resposta, comparação e próximos passos   | `AppMasterDetail`, `AppSelectableRow`, `AppDetailHeader`, `AppCompareCard`                     |
| Catálogo           | Busca, filtros, tabela enxuta e a ficha ao lado; estreito, a ficha sobe do rodapé | `AppCatalogLayout` com `use-catalog.ts`, `AppDetailHeader`, `AppKeyValueList`                  |
| Roteiro            | O que fazer agora no alto; depois, uma faixa por etapa                            | `AppNextActionBanner`, `AppTopicBand` com `progress`, `AppChecklistStep`, `AppCompletionCheck` |
| Ajuste             | Uma faixa por assunto, a prévia ao lado e o salvar no rodapé                      | `AppTopicBand`, `AppSection` (em Configurações)                                                |

- **Superfície:** cada parte é um `.ext-part` (ou uma das peças acima) com `--ext-surface`, `--ext-pad-part` e `--ext-space-3` entre
  uma e outra. `data-tone="mine|goal|care|soft"` diz de quem é a parte. Sem contorno e sem linha.
- **Respiro da janela:** `--ext-frame-pad` da moldura pintada até o conteúdo, `--ext-window-pad` em volta da janela e `--ext-space-3` depois do cabeçalho. O número que resume a tela (as defesas,
  no Verificador) fica no alto, de ponta a ponta, não na lateral.
- **Aba e conteúdo são uma peça só:** a cor da aba escolhida continua numa faixa por cima do conteúdo (`BuildCheckerReport.vue`).
- **`AppNextActionBanner` é um só por tela.** Leva o próximo passo, onde se está ou o que falta.
- **Quadros da mesma janela** (Ctrl+D): cada um com `ColumnTitle` numa faixa cheia, sobre o fundo escuro, com um vão entre eles. O preço
  desce a altura toda à esquerda, porque os anúncios precisam dela; à direita, a build em cima (60% ou mais) e o craft preso embaixo. A janela ocupa a altura toda da tela.
- **Anúncios primeiro** (Ctrl+D, depois da busca): a estimativa vira uma linha e, se não couberem uns 15 anúncios, os mods recolhem.
- **Janela com `AppWindowBanner`:** o recuo é `--ext-window-pad`, o mesmo que o cabeçalho sangra. Com outro, o título sai cortado.
- **Etapas de um caminho** (atos, capítulos): `AppStageTabs` no alto, com o nome ou o progresso de cada uma.
- **Poucos números que contam a história:** `AppKeyFigures`. Rótulo e valor em lista: `AppKeyValueList`.
- **Coisas do mesmo tipo lado a lado:** `AppCardGrid`, ou o fundo `--ext-cell` na sua lista. Cada item tem caixa, figura, nome e o que faz: nomes
  soltos em colunas não dizem onde um termina. Se todos têm os mesmos campos, é tabela, com o nome de cada coluna no alto.
- **Texto corrido** usa a largura da janela: resumo de um lado e detalhes do outro quando cabe, nunca uma coluna estreita com metade vazia.
- **Célula que vale por várias linhas** (`rowspan`) não acende com o mouse: passaria da linha apontada.
- **Tabela em janela estreita:** `ext-table--stack`, com `data-label` em cada célula.

## O que falta para a tela funcionar

Quem acabou de instalar não tem build, guia nem log. A tela nunca fica vazia nem manda para outro lugar sem botão. As peças ficam em
`ui/missing/`:

| Falta              | Peça         | Quando                                                                           |
| ------------------ | ------------ | -------------------------------------------------------------------------------- |
| Build              | `NeedsBuild` | A janela não tem o que mostrar sem ela: diz o que se ganha e abre a janela certa |
| Build, só um extra | `BuildHint`  | A ficha funciona, mas diria mais com ela                                         |
| Log do jogo        | `LogOff`     | Diz o que o log traz e liga ali mesmo (`game-log.ts` é o único que liga)         |

Enquanto a primeira leitura não acaba (`buildPending`), aparece o `AppLoader`: a tela só diz que falta quando sabe que falta. O loader
anda mesmo com as animações desligadas no Windows, porque parado parece travado.

Pendência de quem está começando é neutra. Vermelho é só para erro.

## Caixa por cima de tudo

`AppModal`: título com a arte da skin, conteúdo que rola, rodapé fixo com o botão principal. Esc, o X e um clique fora fecham. O erro de um
campo aparece embaixo dele, nunca só no rodapé.

## Configurações

Uma página por assunto, em `settings/settings-pages.ts`: ícone, a frase embaixo do título e as opções que a busca acha. Opção nova entra
na lista `finds` da página dela. Cada seção grava só o que é dela, por `use-addon-section.ts`. O porquê de um liga e desliga vai num
`<small>` dentro dele.

## Peso dos botões

| Peso          | Uso                                                                              | Quantos             |
| ------------- | -------------------------------------------------------------------------------- | ------------------- |
| `cta`         | O que se veio fazer na tela: buscar no mercado, salvar no jogo, iniciar a sessão | Um à vista por tela |
| `primary`     | A ação de uma seção: comprar a base da ficha, fixar na tela, copiar o nome       | Um por seção        |
| sem `variant` | Secundário: abre, troca, volta. Neutro, sem a cor da skin                        | À vontade           |
| `ghost`       | Atalho e utilidade: ícone de linha, atualizar, fechar, limpar                    | À vontade           |
| `danger`      | Apaga algo de verdade                                                            | Só na confirmação   |

**Contorno fino é sempre claro:** `--ext-edge` parado e `--ext-edge-on` sob o mouse e na escolhida, também na moldura das janelas. A cor da skin (`--ext-bronze`) só entra em fundo; vermelho em volta é só aviso de erro. Se tudo tem contorno, nada chama.
A peça "Botão principal" das skins desenha o `cta`.

## Peças com opções

`ipc/ext/pieces.ts` lista as peças que o usuário troca em Configurações → Skins → Peças: ícones,
botão principal, linhas das tabelas, cantos, peças do Verificador, cabeçalho,
espaço, arte dos itens e títulos. A escolha vale para o app inteiro e aparece na hora.

Para criar uma peça ou uma opção:

1. uma linha em `PIECES`;
2. o desenho em `renderer/src/ext/ui/theme/pieces.css`, pelo atributo `data-ext-<peça>`;
3. o nome em `settings.pieces` (`i18n/pt/settings.ts` e `i18n/en/settings.ts`).

As cores saem dos tokens da skin (`--ext-gold`, `--ext-glow`...). Nenhuma opção fixa um tom.

### Skin clara

`mode: "light"` em `core/skins/skins.ts` põe `data-ext-mode="light"` no `<html>` e na amostra; `theme/light.css` troca o que na escura sai de preto.

- **Branco puro**, com variações de branco entre as camadas. Sem bege e sem cinza lavado. O vermelho é cheio (botão, texto, ícone), nunca uma faixa rosada.
- **Sombra:** `rgb(0 0 0 / calc(0.8 * var(--ext-shade)))`. A clara usa um quarto da força.
- **Fundo tingido por estado:** `color-mix(in srgb, oklch(from var(--tone) var(--ext-tint)) 14%, …)`. Direto da cor do estado, o âmbar vira bege sobre branco.
- **Sobre o jogo e nas dicas:** `--ext-over`. **Contorno de sinal pequeno:** `--ext-halo`.
- **O logo é o Encapuzado em toda skin** (`emblem.webp`): só a moldura em volta dele muda.

## Tamanho dos controles

Cada nível é menor que o de cima. Os números ficam só em `theme/tokens.css`; tela nenhuma fixa os seus.

| Nível                                         | Altura  | Lados    | Letra     | Tokens              |
| --------------------------------------------- | ------- | -------- | --------- | ------------------- |
| Título da tela                                |         |          | 1.25rem   | `--ext-text-title`  |
| Título de seção ou caixa                      |         |          | 1.125rem  | `--ext-text-box`    |
| 1. Aba de tela (`<AppTabs nav>`)              | 2.25rem | 0.875rem | 1rem      | `--ext-nav*`        |
| 2. Opção (`AppTabs`), etiqueta e botão `cta`  | 2rem    | 0.75rem  | 0.875rem  | `--ext-option*`     |
| 3. Botão, campo e lista suspensa              | 1.75rem | 0.625rem | 0.875rem  | `--ext-control*`    |
| 4. Pequeno (`sm`) e opções nas janelas soltas | 1.5rem  | 0.5rem   | 0.8125rem | `--ext-control-sm*` |

O `cta` tem a altura do nível 2, com 1rem dos lados e letra de 1rem. A letra das opções é igual
à dos botões porque é a comum, que já parece maior que o versalete.

## O que usar

- **Ícone:** `<AppIcon name="..." />`. Glifo novo entra em `ui/icons/glyphs.ts`, nos dois estilos. Os ícones de fonte das telas do EE2 são trocados por fora,
  em `ui/icons/ee2-icons.ts`.
- **Botão:** `AppButton`, com os pesos acima.
- **Lista e ficha:** `AppMasterDetail`, com `AppSelectableRow` na lista. Escolhe-se de um lado e lê-se do outro, numa superfície só:
  as partes se separam pelo tom, sem caixa solta. A última parte da ficha ocupa a altura que sobrar. A ficha começa pela arte e
  pelo nome do que foi escolhido, e os títulos de dentro repetem esse nome ("Reforços de Enxame Voraz"). Sem largura, ela desce;
  depois de escolher, chame `reveal()`.
- **Uma coisa contra a outra:** `AppCompareCard`. O que se tem à esquerda, o que se quer à direita, a seta no encontro.
- **Item que dá para comprar ou fazer:** `AppTradeOfferRow`. Preço e carrinho ficam presos na ponta da linha, nunca soltos ao lado do nome.
- **Ordinal:** a fonte do jogo não tem `º` nem `ª`, e o sinal some. Escreva "4 encaixes" ou "quarto".
- **Nome do jogo, um só:** o nome aparece como a pessoa o vê no jogo, sem o inglês ao lado nem na dica. Quem decide é `adapters/ee2-data/shown-names.ts`, pelas opções do jogo; a busca continua achando pelos dois.
- **Abas ou lado a lado:** aba quando se vê uma parte por vez (Ctrl+D, Endgame); lado a lado quando se compara. Botão que abre conteúdo no fim de uma coluna que rola esconde o que abriu: use aba no alto.
- **Motivo ao lado de um item:** uma ou duas palavras em coluna própria ("faltam 32%"), a frase inteira na dica, e nada quando só repete o item.
- **O que abre por cima** tem o fundo escurecido (`box-shadow: var(--ext-scrim)`), como as caixas. Aberto com o mouse, fecha ao sair do que se clica: o vazio em volta não segura (`pointer-events: none`).
- **Loader:** `AppLoader`, sempre no centro do espaço onde aparece, na largura e na altura. O que já está na tela fica enquanto atualiza.
- **Anúncios iguais:** o que varia vira coluna (`core/trade/listing-columns.ts`), com o melhor valor em destaque; o que é igual em todos aparece uma vez.
- **Cuidado numa linha:** `AppAlertIcon`, um ícone amarelo com o motivo na dica. Nada de frase colorida no meio da lista.
- **Troca de gema:** `GemSwapLine` com os textos de `use-gem-line.ts`, ou `GemStepRow` com copiar e "já troquei". Sobre o
  jogo, a habilidade é a faixa pintada de `GemSkillHead` e as trocas dela entram um pouco para dentro, também no Modo Corte. A que sai aponta para a que
  entra, e o nome forte é o da que se procura no jogo. Encaixe tracejado com "+" é lugar livre; com "×", lugar que fica vazio.
- **Tabela:** `<table class="ext-table">` (`theme/table.css`). Número e preço levam `ext-table__num`,
  título de grupo `ext-table__group`, linha escolhida `data-on`. Preço sempre na última coluna.
  Mouse em cima é `--ext-hover` e escolhida é `--ext-selected`, sempre mais claras que a linha listrada.
- **Trocar de tela dentro da janela:** `<AppTabs nav>`, o mais forte.
- **Escolher uma opção:** `AppTabs`.
- **Escolher pela arte:** `.ext-pieces` com `.ext-piece`; a faixa de estado é `.ext-piece__state`
  (`data-tone="good|warn|bad"`).
- **Escolher a peça** (`crafting/PiecePicker.vue`, em Runas, Essências, Bases, Mods por base e Filtro de
  loot → Build): um cartão comprido por grupo e todas as peças que couberem, clicáveis, as vestidas
  primeiro. Com o mouse em cima, as que sobraram abrem por cima do conteúdo, cada uma embaixo do
  cartão do grupo dela, que cresce como uma caixa só (borda grossa só embaixo); a fileira não se mexe.
- **Mouse em cima e escolhida:** o mouse muda só a borda, para `--ext-edge-on`. Borda e texto dourados são só da
  escolhida (`.ext-piece`, `.ext-chip`).
- **Escolher um item, gema ou busca:** `.ext-chip`, ícone e nome.
- **Perguntar à IA:** `ContextualAi`. O botão é um `AppButton` sem margem: o espaço em volta e o que
  acontece com a linha quando ela abre são da tela que o usa.
- **Comparar ganhos:** `build-checker/ImpactRow.vue`: arte, nome, a porcentagem escrita e um traço fino
  embaixo com o tamanho do ganho, sempre nas mesmas colunas. Dourado soma, vermelho tira. Zero é "não muda o dano", nunca "inútil".
- **Dica** (`ui/tooltip.ts`): como a do jogo, quase preta, filete fraco, cantos retos e texto no meio. Com mais de 4 linhas, à esquerda. Sobre o jogo ela vem de `data-tip`, nunca de `title`, e abre fora da lista. Cartão que abre com o mouse por cima usa a classe `ext-hover-card`, com o mesmo visual: a textura do painel é só das janelas.
- **Faixa sobre o jogo** (`XpThin`): chefes, raros e depois o resto. Chefe e raro têm retrato, e o nome inteiro enquanto couber; o resto é ícone com cartão no mouse. Nada de
  "…". O olho que esconde fica dentro dela, no elemento com `data-hud-corner`. Na cidade, some o que só vale em combate.
- **Fixo sobre o jogo:** widget sem a flag `invisible-on-blur`, com `keep-size` e alças
  (`leveling/WidgetXpTracker.vue`, `build-checker/WidgetGemSteps.vue`). Só mostra, porque o mouse passa
  direto para o jogo. O botão do canto (`hud/HudSwitch.vue`) isola esses widgets para arrumar a tela.
- **Ícone que clica:** a área é toda a folga em volta dele, nunca só o desenho (`AppTradeOfferRow`, `AppCompletionCheck`, X das abas).
- **Janelas abertas** (`dock/DockTabs.vue`): cada aba guarda o lugar dela. "Mais N" abre todas por assunto, na ordem do menu,
  com as fechadas apagadas, e some ao escolher.
- **Marcar uma opção por linha:** uma coluna por opção, com o nome no alto e o botão sempre à vista (`map-check/settings-maps.vue`).
- **Imagem que vem de fora:** guarde se ela carregou ou falhou (`lore/portrait-loads.ts`) e mostre uma arte neutra enquanto isso.
- **Comprar:** sempre na caixa de `trade/TradeDialog.vue` (`openTradeDialog`), nunca no meio da página. O preço vem primeiro na linha.
- **Ação de um item fica à vista.** Botão que só aparece com o mouse em cima parece que não existe.
- **Abrir mais:** `AppCollapsible`, nunca `<details>` direto.
- **Tudo que abre e fecha tem a flecha:** para baixo fechado, para cima aberto, girando no clique. `AppButton` e `AppCollapsible` já
  fazem isso com `aria-expanded`. Em botão próprio: `<AppIcon name="chevron-down" class="ext-chevron" />` dentro dele.
- **Lista fora de tabela:** `.ext-list` (segue a opção "Linhas das tabelas").
- **Caixa:** borda `--ext-line`, fundo `--ext-well` e um respiro pronto: `--ext-pad-box` (conteúdo),
  `--ext-pad-row` (linha ou número) ou `--ext-pad-chip`. Destaque é a borda inteira, nunca só um lado.
- **Callouts e alertas (`AppCallout callout`):** todo callout/alerta usa o mesmo formato com **borda de 50% de
  transparência** (`color-mix(in srgb, var(--ext-callout-tone) 50%, transparent)`) e cor/ícone próprios por
  papel semântico — nunca `--ext-bronze` da skin (na skin Overgrim ele é vermelho e faz uma dica parecer erro):
  `tip` / `muted` (dica/nota) = cinza neutro (`--ext-verdict-tip`) + ícone `tip`;
  `info` (informação/ação neutra) = azul-ardósia (`--ext-verdict-info`) + ícone `info`;
  `good` (sucesso/pronto) = verde (`--ext-verdict-run`) + ícone `check`;
  `warn` (atenção/aviso) = âmbar (`--ext-verdict-caution`) + ícone `warning`;
  `bad` (erro/risco alto) = coral-vermelho (`--ext-verdict-skip`) + ícone `warning` / `corrupted`.
- **Título:** `--ext-text-box` em seção e caixa, `--ext-text-hero` no nome em destaque.
- **Ícone com texto que pode quebrar:** `.ext-line`. O alinhamento já vem do `AppIcon`.
- **Número do personagem:** `AppStat`. Só fica colorido o que está abaixo do alvo.
- **Marcar como feito na linha:** `AppCompletionCheck`, vazio até marcar.
- **Tirar ou apagar algo:** faça na hora e chame `offerUndo(<o que>, <como voltar>)` (`toast/toast-store.ts`): o aviso
  traz "Desfazer" por 5 segundos. Numa lista que se mexe, a linha espera no lugar (`gem-swaps-store.ts`).
- **Ficha de um assunto** (chefe, mecânica): `AppMasterDetail`, com `StepList` de um lado e `ItemPrices` do outro.
- **Estado vazio ou sem resultados:** `<AppEmptyState scene="..." :headline="..." :title="..." :description="...">`
  com CTAs no slot padrão (`components/feedback/AppEmptyState.vue`). Usa pintura de relíquia sombria em
  `public/images/ext/empty/vazio-*.webp` com máscara radial (sem caixa tracejada); novos domínios devem gerar uma
  relíquia própria no mesmo estilo de óleo sombrio sobre pedra molhada. Os memes (`scene="meme"`) entram só de vez em
  quando, nunca como padrão de toda lista vazia.
- **Altura uniforme na mesma barra:** controles, pílulas, chips e botões na mesma faixa horizontal dividem o mesmo
  token oficial de altura (`--ext-control` ou `--ext-control-sm`) — nunca misture alturas soltas nem deixe
  `variant="cta"` mais alto que os irmãos numa faixa: ali ele vai com `small`.
- **Detalhes por grupo e gemas agrupadas:** numa faixa de resumo, o clique em cada grupo abre o popover daquele
  grupo logo abaixo dele (com fundo escurecido), e listas de gemas agrupam suportes sob a habilidade mãe seguindo
  `GemStepsList.vue` / `GemView.vue`.
- **Urgência (Verificador):** cor só nas três peças que vêm primeiro (`urgentSlots`) e nas defesas abaixo do
  alvo. As outras dizem "Trocar" em texto neutro, e o que está bom recua com `--ext-dim`.
- **Resposta (Ctrl+D):** o veredito aparece uma vez, na faixa do topo. As colunas só trazem o motivo. A janela vai até onde o conteúdo vai; com a
  busca recolhida, o craft fica embaixo do preço.

## Tamanhos de tela

O overlay cobre do 4K ao notebook. A escala vertical já sai de `renderer/src/ext/core/layout/screen-scale.ts` (`ROOMY_HEIGHT = 850`, `MIN_SCALE = 0.85`), que encolhe letras e controles abaixo de `850px` de altura. As faixas abaixo orientam a largura das colunas e o colapso de barras em CSS px (já considerando o DPI do Windows):

| Faixa     | Física                         | Windows (DPI)       | CSS px útil                          | Regra de layout                                                                                                                                                                                                                                                                                                                                                                                      |
| --------- | ------------------------------ | ------------------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 4K        | 3840×2160                      | 150%–200% (ou 100%) | 2560×1440 / 1920×1080 (ou 3840×2160) | Folga ampla. Limitar `max-width` da coluna direita (~`440–480px`) e dos grupos do rodapé para nada esticar pela tela inteira.                                                                                                                                                                                                                                                                        |
| Quad HD   | 2560×1440                      | 100%–125%           | 2560×1440 / 2048×1152                | Modo confortável completo: topo, painel principal, coluna direita e rodapé com respiro.                                                                                                                                                                                                                                                                                                              |
| Full HD   | 1920×1080                      | 100%                | 1920×1080                            | Referência principal de desenho e capturas. Comporta as 4 zonas (topo em 1 ou 2 linhas, painel à esquerda, coluna direita ~`420–440px`, barra inferior).                                                                                                                                                                                                                                             |
| 1680      | 1680×1080 / 1680×1050          | 100%                | 1680×1080 / 1680×1050                | 240 px mais estreito que Full HD. Topo compacto em 1 linha (esconde rótulos secundários se faltar largura) e coluna direita em ~`380–400px` para preservar o painel principal (~`1240px`).                                                                                                                                                                                                           |
| Notebooks | 1920×1080 (@125% / @150%) e HD | 100%–150%           | 1536×864, 1366×768, 1280×720         | `scaleFor(height)` reduz até `0.85` abaixo de `850px` de altura. Topo e rodapé sempre em 1 linha compacta (etapa da build vira chip único, sem 2ª faixa fixa). Em largura `<= 1400px`, coluna direita estreita (~`340–360px`) ou alternável sobre o painel quando uma tabela larga (Bases, Augments, Mercado) estiver aberta; grupos do rodapé em pílulas compactas (ícone + título, sem subtítulo). |

Toda tela nova ou rearranjo de overlay deve ser revisado ao menos em `1920×1080`, `1680×1080` e um viewport de notebook (`1366×768` ou `1536×864`).

## Respiro

`padding`, `margin` e `gap` usam só a escala, em `var(--ext-space-N)` ou nas classes `p-N`, `m-N` e `gap-N` do Tailwind:

| Passo | 1   | 2   | 3   | 4   | 5   |
| ----- | --- | --- | --- | --- | --- |
| px    | 4   | 8   | 12  | 16  | 20  |

- **5 é o teto.** Precisa de mais? A tela pede outra divisão, não mais vazio.
- **Medida de desenho não é respiro.** Largura da arte, emenda, seta e tracinho ganham nome numa variável local
  (`--pip-gap: 2px`) e entram por ela.
- A peça "Espaço" muda os passos de uma vez, e por isso medida solta fica para trás.

## Regras

- Melhorar o desenho **nunca tira informação**: comparações, motivos e alternativas ficam. O usuário
  recusou versões simplificadas das telas.
- Janelas de preço, widgets por cima do jogo, menu, gemas, skins e Filtro de loot são referência de
  gosto. Podem mudar, desde que a essência e os detalhes fiquem.
- **Sem linhas para separar contextos (regra fixa do projeto):** NÃO usamos `border-top`, `border-bottom` nem
  `<hr>` para separar contextos, seções ou itens de lista. A quebra visual vem de espaço em `px` / `gap` /
  `margin` ou diferença sutil de superfície (`--ext-panel-raised` / `--ext-well`). Até em tabelas, evitar linhas
  horizontais (preferir `border-spacing` ou faixas sutis).
- **Callouts semânticos:** nunca use `--ext-bronze` / `--ext-gold` fixos em callouts ou avisos; cada tipo usa
  seu token de significado com borda 50% transparente e o ícone correspondente.
- Cor só quando muda uma decisão. O que está em dia fica neutro.

`ui/design.test.ts` falha quando uma tela foge disso.
