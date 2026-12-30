# Arquitetura e convenções

Este documento orienta como o código é organizado e escrito. Ele vale para todo código novo
deste projeto; o código herdado do EE2 segue as convenções do próprio upstream.

## 1. Princípios

1. **Isolar o nosso código do upstream.** O fork é sincronizado com o EE2, então cada linha
   alterada em arquivo do upstream é um conflito em potencial. As features novas moram em pastas
   próprias (`ext/`); nos arquivos do upstream entram apenas pontos de integração pequenos e comentados
   (`// [ext] registra widget de build checker`).
2. **Domínio puro no centro, I/O nas bordas** (ports & adapters). Regras de negócio não importam
   Electron, Vue, `fetch` nem `fs`. Elas recebem dados e devolvem dados.
3. **Testável sem o jogo.** Todo parser e toda regra é testada com fixtures de texto real
   (itens copiados com Ctrl+C, arquivos de build, respostas de API gravadas), em EN e PT-BR.
4. **Um dono para cada recurso compartilhado.** Uma única fila/limitador para a trade API, um único
   cliente HTTP por serviço externo.
5. **Legibilidade acima de esperteza.** Nomes do domínio do jogo (`Waystone`, `PlannedSlot`, `DangerHit`),
   funções pequenas, sem abstração antes do segundo uso.

## 2. Como o EE2 está organizado

| Pasta                            | O que é                                                                                                                                                                                         |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `main/`                          | Processo principal do Electron: hotkeys, clipboard, janelas de overlay, bandeja, leitura do `Client.txt`, servidor local que faz proxy das chamadas HTTP do renderer.                           |
| `renderer/`                      | UI em Vue 3 + Tailwind. Parser de itens (`src/parser`), widgets (`src/web/*`), price check e trade (`src/web/price-check`), map-check e item-check (`src/web/map-check`, `src/web/item-check`). |
| `ipc/`                           | Tipos dos eventos trocados entre main e renderer (via WebSocket local).                                                                                                                         |
| `renderer/public/data/<idioma>/` | Dados do jogo por idioma (`stats.ndjson`, `items.ndjson`, `client_strings.js`). Inclui `pt`.                                                                                                    |
| `dataParser/`                    | Pipeline em Python que gera os dados a cada patch.                                                                                                                                              |
| `docs/`                          | Site de documentação do EE2 (VitePress).                                                                                                                                                        |

No EE2, a lógica de negócio (parser, price check, chamadas à trade API) roda no **renderer**; o main
cuida do sistema operacional e faz proxy das requisições. O nosso código segue o mesmo desenho.

## 3. Organização de pastas do addon

Todo código novo fica em pastas `ext/` **dentro** das árvores do upstream. Assim os aliases, o build
e os testes do upstream já enxergam o código, sem precisar mudar nenhuma configuração dele.

```
overgrim-poe2/
├── main/src/ext/                     # Código novo do processo principal (arquivos, processos)
│   ├── http/                         #   roteador de /ext-api/ no servidor do EE2 + guarda de origem
│   ├── ai-command/                   #   executa o comando de IA configurado (stdin/stdout, timeout, sem shell)
│   └── build-files/                  #   lista e observa as pastas de builds (PoB e do jogo)
│
├── renderer/src/ext/                 # Código novo da UI e do domínio
│   ├── core/                         # Domínio puro em TypeScript, sem dependência de runtime
│   │   ├── shared/                   #   leitura validada de JSON, faixas de nível, tipos comuns
│   │   ├── build-plan/               #   .build.json do jogo: parser, marcação, Stat Priority, etapa por nível
│   │   ├── waystone/                 #   perigo, valor e veredito; leitura de presets e pesos
│   │   ├── build-checker/            #   regras de fundamentos e diff contra a referência
│   │   ├── pricing/                  #   montagem de buscas de trade a partir de prioridades
│   │   ├── ai/                       #   pedido e leitura da tradução de notas
│   │   └── settings/                 #   reexporta ipc/ext/addon-settings.ts
│   ├── adapters/                     # Ligação com o EE2 e com serviços externos
│   │   ├── ee2/                      #   fachada: tudo o que a interface usa das telas do EE2
│   │   ├── ee2-item/                 #   ParsedItem do EE2 → entradas do core (ex.: WaystoneInput)
│   │   ├── ee2-config/               #   onde as configurações do addon ficam na config do EE2
│   │   ├── ee2-data/                 #   consultas aos dados do EE2 (ex.: mods de waystone)
│   │   ├── ext-data/                 #   carrega os JSONs de public/ext-data
│   │   ├── storage/                  #   progresso em arquivo, lido antes das telas (profile-storage.ts)
│   │   ├── poe-ninja/                #   preços rápidos, histórico, perfis públicos
│   │   └── host/                     #   chamadas às rotas /ext-api/ do main (IA, arquivos)
│   ├── ui/                           # Componentes Vue das features novas
│   │   ├── theme/                    #   design tokens, molduras SVG, fontes livres (+ LICENSES.md)
│   │   ├── components/               #   peças `App*`: ui, feedback, data-display e patterns
│   │   ├── layouts/                  #   AppOverlayShell (o overlay), AppView (a janela) e a moldura
│   │   ├── composables/              #   o que várias telas usam: ordenação, espera, busca salva
│   │   ├── stores/                   #   defineExtStore e o que zera ao trocar de personagem, liga ou build
│   │   ├── i18n/{pt,en}/             #   textos, um arquivo por assunto
│   │   ├── settings/                 #   seções novas da janela de configurações
│   │   ├── build-checker/
│   │   └── waystone/
│   ├── dev/                          # Bancada: cola o texto de um item e vê os componentes
│   └── test-support/                 # Helpers de teste (fixtures, dados empacotados)
│
├── renderer/public/ext-data/         # JSONs padrão do addon, empacotados no app
│   ├── waystone/presets/*.json       #   base, damage-*, defense-*
│   ├── waystone/weights.json         #   pesos dos scores e limiares do veredito
│   ├── build-checker/rules.json      #   limiares das regras de fundamentos
│   └── pricing/rare-estimate.json    #   pesos da estimativa local de raros (tier × tag, afixos livres)
│
├── ipc/ext/                          # Contratos lidos pelos dois processos: configurações, rotas /ext-api/
├── tests/main-ext/                   # Testes do main/src/ext (main não tem test runner; usa o Vitest do renderer)
├── fixtures/                         # Dados reais para testes
│   ├── items/{en,pt}/                #   texto de Ctrl+C por tipo de item
│   ├── pob/                          #   XMLs e códigos de builds do PoB
│   ├── build-plans/<site>/           #   .build.json por site de origem
│   └── api/                          #   respostas gravadas (trade, poe.ninja)
├── docs/dev/                         # Como o código é feito: este arquivo, o padrão visual e os formatos
└── .github/README.md                 # README do fork (o GitHub o exibe no lugar do README do upstream)
```

### Pontos de integração com o upstream

Lista completa do que tocamos fora de `ext/`. Cada um é marcado com `// [ext]` no código.

| Arquivo                                                                                                                                                                                             | Para quê                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `renderer/src/web/map-check/MapCheck.vue`                                                                                                                                                           | Renderiza `ext/ui/waystone/WaystoneVerdict.vue` dentro do map-check e passa o aviso de cada linha (`use-waystone-evaluation.ts`)                                                                                                                                                                                                                                                                                                                                                                                                            |
| `renderer/src/web/map-check/MapStatButton.vue`                                                                                                                                                      | Prop `extMark`: etiqueta de perigo do addon (`WaystoneMark.vue`) na linha do mod                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `renderer/src/web/settings/SettingsWindow.vue`                                                                                                                                                      | Página "Addon" (`ext/ui/settings/settings-pages.ts`) no menu geral e no do item-check; título com o nome do addon; com o servidor de desenvolvimento, a página "Desenvolvedor" (`ext/ui/settings/dev-page.ts`)                                                                                                                                                                                                                                                                                                                              |
| `renderer/src/web/i18n.ts`                                                                                                                                                                          | `installExtMessages` no `loadLang`: textos do addon (`ext.*`) existem antes de qualquer componente montar                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `renderer/src/web/price-check/CheckedItem.vue`                                                                                                                                                      | Renderiza `ext/ui/pricing/RareEstimate.vue`, `ext/ui/pricing/ModTiers.vue`, `ext/ui/pricing/UniqueRank.vue` e `ext/ui/pricing/GemGuide.vue` abaixo da tendência de preço; `v-if` da tendência pela opção do poe.ninja                                                                                                                                                                                                                                                                                                                       |
| `renderer/src/web/price-check/trade/TradeItem.vue`                                                                                                                                                  | Nome da moeda do anúncio no idioma da interface (`currencyName` de `ext/ui/i18n.ts`); vendedor com reticências quando não cabe; botão de viajar ao refúgio na última coluna (opção `travelToHideout`)                                                                                                                                                                                                                                                                                                                                       |
| `renderer/src/web/price-check/trade/TradeListing.vue`                                                                                                                                               | Aviso de login do trade ou erro da viagem acima da tabela (`HideoutNotice`), coluna do botão de viagem e nova busca depois do login                                                                                                                                                                                                                                                                                                                                                                                                         |
| `renderer/src/web/price-check/trade/Cache.ts`, `pathofexile-trade.ts`                                                                                                                               | `forgetTradeResults`: descarta os anúncios guardados antes do login, que vieram sem o código da viagem                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `renderer/src/web/price-check/PriceCheckWindow.vue`                                                                                                                                                 | Janela de 42rem (era 28.75rem) para caber a coluna do vendedor; a constante `WINDOW_WIDTH_REM` vale também para a área que segue o mouse                                                                                                                                                                                                                                                                                                                                                                                                    |
| `renderer/src/web/background/Prices.ts`                                                                                                                                                             | Arquivos de preço via `fetchPriceData` (backend próprio, se houver, e fallback no proxy do EE2)                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `main/src/proxy.ts`                                                                                                                                                                                 | Inclui o host de `ipc/ext/price-backend.ts` na lista do proxy quando ele for definido                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `renderer/src/web/Config.ts`                                                                                                                                                                        | Junta os atalhos das buscas do jogo salvas (`gameSearchShortcuts`) e o da busca geral (`lookupShortcuts`) aos atalhos do EE2; fundo do overlay preto (`rgba(0, 0, 0, 0.5)`), com migração única de quem estava no cinza padrão; `defaultConfig` pula widgets "single" sem `initInstance` (tipos que só existem por configs antigas)                                                                                                                                                                                                         |
| `ipc/types.ts`                                                                                                                                                                                      | Campo opcional `focusOverlay` na ação `trigger-event` (atalho da busca geral)                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `main/src/shortcuts/Shortcuts.ts`                                                                                                                                                                   | `trigger-event` com `focusOverlay` foca o overlay antes de avisar a janela                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `renderer/src/web/client-log/client-log.ts`                                                                                                                                                         | Passa cada evento lido do Client.txt para `ext/ui/reference/campaign-live.ts` (campanha ao vivo e progresso da história)                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `renderer/src/main.ts`, `web/settings/general.vue`, `web/price-check/PriceCheckWindow.vue`, `main/src/AppTray.ts`                                                                                   | Idioma do addon separado do idioma do jogo (ver Dois idiomas)                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `renderer/src/web/background/Leagues.ts`                                                                                                                                                            | Liga padrão escolhida pelo nome (`ext/core/league/current-league.ts`), não pela posição na lista                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `renderer/src/web/overlay/OverlayWindow.vue`                                                                                                                                                        | Monta `ext/ui/lookup/ExtOverlayHooks.ts` (sem tela), que abre a "Procurar tudo" no atalho                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `renderer/src/web/overlay/widget-registry.ts`                                                                                                                                                       | Registra os widgets do build checker (`ext-build-checker`), do ranking de únicos (`ext-unique-ranking`), de essências (`ext-essences`), de presságios (`ext-omens`) de runas, núcleos e ídolos (`ext-augments`) o gerador de busca do jogo (`ext-game-search`) mods por base (`ext-mods-by-base`), bases (`ext-bases`), gemas (`ext-gems`), campanha (`ext-campaign`), campanha ao vivo (`ext-campaign-now`), história (`ext-lore`), a busca geral (`ext-lookup`) e o filtro de loot (`ext-loot-filter`); todos aparecem no menu de widgets |
| `main/src/server.ts`                                                                                                                                                                                | `addExtRoutes` (rotas `/ext-api/`) com a janela de login do trade (`openTradeLogin`), o motor do PoB (`PobEngine`) e exclusão desse prefixo do servidor de arquivos estáticos; cache do filtro de loot em `userData/apt-data/loot-filter`; pastas dos sons próprios do filtro (`ext-data/loot-filter/sounds`), copiados para `Overgrim/` ao gravar                                                                                                                                                                                          |
| `main/src/server.ts`, `renderer/src/ext/ui/dock/ExtDock.vue`                                                                                                                                        | Avisos do projeto (`AppNoticeStore`): escritos no painel do site, publicados na branch `status` por `project-status.yml` e lidos do GitHub, como os dados do jogo                                                                                                                                                                                                                                                                                                                                                                           |
| `main/src/RemoteLogger.ts`, `main/src/main.ts`, `renderer/src/main.ts`, `web/settings/about.vue`                                                                                                    | Log em arquivo por dia, erro de tela no log e "Fale com a gente" (`main/src/ext/feedback`, `ui/feedback`). O endereço do site é `FEEDBACK_URL`, em `ipc/ext/feedback.ts`; com `null` o botão some. Para testar em dev: `FEEDBACK_DEV_URL`                                                                                                                                                                                                                                                                                                   |
| `renderer/vite.config.mts`                                                                                                                                                                          | Proxy de `/ext-api` para o main no modo dev; plugins da aba Desenvolvedor (`ext/dev/devtools/vite-plugin.ts`)                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `renderer/ext-dev.html` (arquivo novo)                                                                                                                                                              | Entrada só de desenvolvimento para a bancada `ext/dev/`; não entra no build                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `main/electron-builder.yml`                                                                                                                                                                         | Identidade própria (appId, productName, nome do pacote → pasta de userData separada da do EE2), `publish` neste repo e arte do instalador NSIS                                                                                                                                                                                                                                                                                                                                                                                              |
| `main/build/icons/*`, `renderer/public/icon.{png,ico}` (binários)                                                                                                                                   | Ícones do addon, gerados por `main/build/ext-brand/generate.mjs` (arte original, sem assets da GGG). Em merge do upstream, ficar com os nossos                                                                                                                                                                                                                                                                                                                                                                                              |
| `main/src/RemoteLogger.ts`                                                                                                                                                                          | Em dev, repete cada linha do log no terminal                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `main/src/AppTray.ts`, `main/src/windowing/OverlayWindow.ts`, `renderer/index.html`, `web/overlay/LoadingAnimation.vue`, `web/price-check/PriceCheckWindow.vue`, `web/library/settings-library.vue` | Nome exibido do app (`ipc/ext/brand.ts`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `LICENSE`, `.github/ISSUE_TEMPLATE/*`, `.github/FUNDING.yml` (removido)                                                                                                                             | Créditos do fork na licença; formulários de issue deste repo no lugar dos do EE2. Em merge do upstream, ficar com os nossos. Os arquivos de comunidade (`.github/README*.md`, `NOTICE.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `CHANGELOG.md`, `.github/pull_request_template.md`) são novos                                                                                                                                                                                                                            |
| `renderer/tailwind.config.js`, `renderer/src/web/App.vue`, `web/price-check/trends/PriceTrend.vue`                                                                                                  | Paleta `gray` quente (bronze escuro) no lugar do cinza azulado do EE2, para todas as janelas combinarem com o jogo e com o tema do addon                                                                                                                                                                                                                                                                                                                                                                                                    |
| `renderer/src/web/settings/about.vue`                                                                                                                                                               | Nome, links de releases/issues deste repo e crédito ao EE2 (MIT) no lugar do contato do mantenedor do EE2                                                                                                                                                                                                                                                                                                                                                                                                                                   |

Onde as configurações ficam na config do EE2 (salva inteira como JSON; o `upgradeConfig` dele
preserva chaves desconhecidas):

- `config.ext`: configurações gerais do addon (`core/settings/addon-settings.ts`);
- `widgets[item-check].maps.extWaystone`: presets e overrides de waystone, junto do map-check.

Renderer e main conversam pelas rotas HTTP `/ext-api/` no servidor que o EE2 já tem, e não por
eventos novos no WebSocket: pedido/resposta fica simples e `ipc/types.ts` não muda. As rotas podem
executar programas (IA), então só atendem conexões desta máquina, com o cabeçalho
`x-overgrim-client` (um site no navegador precisaria de um preflight de CORS que nunca é
aprovado) e `Origin` do próprio app; o comando vem sempre da config salva, nunca da requisição.

Widgets novos do addon usam `instances: "multi"`: o usuário os adiciona pelo menu de widgets do EE2
e nenhuma migration da config dele é necessária.

A bancada roda com `npx vite` em `renderer/` e abre `/ext-dev.html`. O `main.ts` dela entra por
`@/web/help/tips` por causa de um ciclo de imports do EE2 (`Config` → `widget-registry` → … →
`help/tips` → `Config`): entrando direto pelo `Config`, o enum `TipsFrequency` ainda não existe
quando o `tips.ts` roda.

### Componentes e tema

O padrão visual e as peças que o usuário troca estão em [DESIGN.md](DESIGN.md).

- **Tela nova monta com `ext/ui/components`** (`AppButton`, `AppInput`, `AppSelect`, `AppSwitch`,
  `AppCheckbox`, `AppTabs`, `AppBadge`, `AppCallout`, `AppWindowBanner`, `AppInsetGroup`, `AppItemSlot`, `AppSort`). O que
  muda entre usos é prop, não CSS. `AppSwitch` liga uma opção na hora; `AppCheckbox` marca itens.
- **O tema carrega uma vez** (`theme/index.css`, em `App.vue`). Componente não importa `tokens.css` nem
  cria token de cor, espaço ou fonte. Os `Ui*` do EE2 usam as mesmas classes de `theme/controls.css`.
- **Listas do mercado são ordenáveis:** `composables/sort.ts` (`useSort`) com `AppSortHeader` em tabela ou
  `AppSort` em cartões. Preços em moedas diferentes comparam por `listingDivines`. Item sem valor fica
  no fim nas duas direções.
- A cena `controls` da vitrine mostra todos os componentes; confira nela ao mexer no tema.

### Limites da GGG para o que o app lê e aperta

Regras em `pathofexile.com/developer/docs` (Third-Party Policy):

- tela e área de transferência: **uma leitura por tecla apertada**. Nada de ficar olhando o que foi
  copiado; use um atalho com a ação `copy-item`, como o "Antes e depois" (`craft-log-hotkey.ts`);
- macro parte do jogador (nunca de timer, arquivo ou tela) e faz uma ação só no jogo.

### Antes e depois (`ext-craft-log`)

`adapters/ee2-item/snapshot-input.ts` tira um retrato do texto copiado, `core/crafting/item-diff.ts`
reconhece a mesma peça, compara e deduz a moeda, e `ui/craft-log/` mostra. Só a cópia avançada
(Ctrl+Alt+C, a dos atalhos do app) traz os mods.

É uma janela aberta pela tecla, como as de preço e de qualidade, e não aparece no menu. Em config
antiga, `adapters/ee2-config/craft-log-window.ts` troca o widget solto por ela.

### Build colada

O campo do Verificador de build aceita link, código do PoB, XML ou o texto de um `.build`
(`core/pob/build-source.ts`). Os sites e os caminhos que o proxy libera ficam em
`ipc/ext/build-links.ts`, na mesma lista do PoB2. Site novo é uma entrada nessa lista.

### Regras de dependência

```
ui  ──►  adapters  ──►  core
 └─────────────────────►  core
```

- `core` não importa nada de fora de `core`: nem `adapters`, nem código do EE2, nem `fs`/`fetch`.
- `adapters` é a única camada que conhece os tipos do EE2 (`ParsedItem`, config) e o IPC.
- `ui` não chama a rede nem o disco diretamente.
- Componentes Vue não contêm regra de negócio.
- `ui` fala com o EE2 só por `adapters/ee2/`: nada de `@/web/` numa tela.
- O ESLint barra quem foge disso (`renderer/eslint.config.mjs`), e `src/ext/architecture.test.ts` confere o resto.

### Estado compartilhado

Estado que mais de um componente usa mora num `*-store.ts` ao lado da tela, com `defineExtStore(id, { scope, state })`.

- `scope` diz quando ele zera sozinho: `character`, `league` ou `build` na troca de cada um. `session` e `app` só zeram
  quando alguém pede (`resetExtStores`).
- O reset volta ao estado inicial na memória. **Nunca** apaga o que está salvo no perfil; liste esses arquivos em `stored`.
- `state` roda de novo a cada reset, então não pode ter efeito. Relógio e variável de módulo vão em `onReset`.
- Nos testes, `resetExtStores("all")` no `beforeEach`. Com o app em dev, a aba Desenvolvedor lista todas.

### Espera, falha e erro

- Dado que vem de fora usa `useAsyncState` e se desenha com `AppAsyncState`: espera, falha com "Tentar de novo" e vazio.
- Erro ao desenhar fica dentro da janela dele: o `AppErrorBoundary`, em `Widget.vue`, mostra o aviso e o resto do overlay segue.

### Rotas do processo principal

Cada assunto tem o seu `routes.ts` em `main/src/ext/<assunto>/`, uma lista de `{ method, path, handle }`. O que `handle`
devolve vira JSON; `undefined` vira 204; para recusar, lance `HttpError(status, código)`. A guarda de origem e o limite do
corpo ficam em `http/router.ts`, iguais para todas.

## 4. Fluxos principais

### Waystone

```
hotkey de item-check (EE2) → ParsedItem
  → adapters/ee2-item: propriedades (pack size, raridade…) + mods (ref do stat, roll)
  → core/waystone: evaluateWaystone(input, presets ativos, ajustes do usuário, pesos)
  → ui/waystone: perigo, valor e veredito (rodar / cuidado / pular)
```

### Build checker

```
Referência: .build.json (pasta do jogo) → core/build-plan → etapa do guia para o nível
Build atual: PoB (colar | pasta) / poe.ninja → core/build-checker
core/build-checker: regras(build) + diff(build, etapa do guia) → Diagnóstico[]
Diagnóstico → core/pricing: busca de trade por slot fraco (a partir das Stat Priorities)
           → trade API pelo fluxo do EE2 (sob demanda)
opcional: Diagnóstico → main/src/ext/ai-command → texto explicativo
```

"O que ajuda" (`ui/build-checker/ImpactView.vue`) usa o motor do PoB instalado. A tela manda o XML da
build e a pergunta para `/ext-api/pob-engine`; `main/src/ext/pob-engine/engine.ts` abre um processo só
para isso (`worker.ts`), que carrega o `lua51.dll` da pasta do PoB com o `koffi` e roda
`public/ext-data/pob-engine/host.lua` (a API de janela, vazia e com as travas de arquivo e processo) e
`queries.lua` (`skills`, `supports`, `mods`, `item`, `swaps`). Nada do PoB é copiado nem distribuído, e a pasta dele é só
lida. A pergunta `item` mede uma peça no lugar de outra: `ui/pricing/ItemImpact.vue` põe os dois números na
faixa do Ctrl+D, com a peça escrita por `core/pob/pob-item-text.ts`. As peças trocadas pelo atalho vão em
`worn` e valem em todas as contas; as trocas de gemas marcadas como feitas (`core/build-checker/gem-swaps.ts`)
vão em `swaps`, e caem quando a build do PoB fica mais nova que a marca. Ao importar, o PoB grava
`poe_api_response.json` antes de a pessoa salvar: `character-import.ts` lê esse arquivo e o motor (`import`)
devolve a build já com o personagem novo. O login do PoB nunca é lido. `swaps` mede as trocas de gemas (`use-swap-gains.ts`), e a lista vem do
que mais rende para o que menos rende. `core/build-checker/impact.ts` escolhe os mods que vale medir e ordena as respostas. Para conferir
com uma build salva: `POB_BUILD_XML=<arquivo> npx vitest run --root ../tests/main-ext pob-engine`, em
`renderer/`.

Na tela (`ui/build-checker/BuildCheckerReport.vue`), as defesas ficam sempre à vista
(`DefenceTiles.vue`, de `defenceReport`) e o resto se divide em duas abas. `GearView.vue` usa
`core/build-checker/gear-report.ts`: cada peça contra a "Stat Priority" do guia, com o estado
(vazia, trocar, melhorar, boa), o próximo passo e os botões. `GemView.vue` usa `guide-hints.ts`:
suportes que faltam, sobram ou não servem (`core/reference/gem-support.ts`).

`ui/reference/ItemClassPicker.vue` é o seletor por ícones de Bases e Mods por base, a partir de
`use-worn-bases.ts` (o que a build veste). Mods por base agrupa as bases que aceitam os mesmos mods
(`core/crafting/base-pools.ts`). A Oficina diagnostica a peça vestida pelo texto do PoB
(`core/crafting/worn-diagnosis.ts`) e responde se vale mexer (`workshop-verdict.ts`).

### Destino do item

```
price check (raro ou único) → valor: veredito da estimativa (raro) ou faixa de mercado (único)
  → core/pricing/item-destination: trade | conferir o preço | bancada | desencantar | ouro
```

Regras do PoE 2 usadas (`DESTINATION_RULES`): a bancada de recuperação rende 1 Lasca do Artífice
por encaixe e destrói as runas encaixadas; com 10% de qualidade ou mais rende 1 moeda de qualidade a
cada 5% (Sucata do Armeiro em armadura, Lima do Ferreiro em arma marcial, Gravador do Arcanista em
arma de conjurador). Desencantar no NPC destrói o item e rende Lascas de Transmutação (mágico),
Lascas Reais (raro) ou Lasca de Chance (único); item normal não desencanta e vai por ouro. As
quantidades de lascas não aparecem porque variam e não há fonte confiável.

A estimativa de raros pesa os mods pela peça (`slotTagWeights` em
`public/ext-data/pricing/rare-estimate.json`), soma combinações conhecidas (vida com duas
resistências, velocidade em botas…) e desconta afixos livres em item de nível baixo, que não rolam
os tiers altos. Os pesos são iniciais e precisam de calibração com preços reais.

### Ranking de únicos

```
dev ou CI: src/ext/dev/market/fetch-unique-market.mjs → poe.ninja (API de economia, 8 tipos de único)
  → public/ext-data/uniques/market-snapshot.json (embutido no app)
app: retrato + preço ao vivo do proxy do EE2 (só na mesma liga) + únicos dos dados do jogo
  → core/uniques/ranking: rankUniques → widget "Ranking de únicos" e linha no price check
```

A documentação da API do poe.ninja pede que apps desktop não chamem os endpoints direto das
máquinas dos usuários, que o User-Agent identifique o app e que ninguém faça polling rápido. Por
isso o app só lê o arquivo embutido e o preço que o EE2 já busca pelo proxy dele. O script faz
8 pedidos em sequência, com pausa; o contato no User-Agent vem da variável `NINJA_UA_CONTACT`
(variável do repositório no CI) e fica vazio por padrão. A API de builds do poe.ninja não é aberta a
terceiros: o ranking usa só preço e número de anúncios.

Ordem: preço de referência (versão não corrompida com mais anúncios) vezes um fator de liquidez,
de 0,4 sem anúncios a 1 com 10 ou mais. Tiers pelo preço ajustado: S ≥ 50 div, A ≥ 5, B ≥ 1,
C ≥ 0,1, D abaixo. A partir de 0,1 div o destino sugerido é o trade (`DEFAULT_RANKING_RULES`).
O workflow de release atualiza o retrato antes do build; se o pedido falhar, sai o que está no repo.

### Essências, presságios, runas e tiers de mods

```
dev: src/ext/dev/game-data/patch.mjs update       (baixa as fontes e chama os geradores; ver ATUALIZAR.md)
     src/ext/dev/game-data/build-crafting-data.mjs --pob <PathOfBuilding-PoE2> --repoe <repoe-fork/poe2>
  → public/ext-data/crafting/essences.json   (essência → mod por classe de item)
  → public/ext-data/crafting/mod-tiers.json  (prefixos e sufixos com nível, pesos e faixas; bases com tags)
  → public/ext-data/crafting/augments.json   (runa, núcleo d'alma, ídolo → efeito e vinculado por peça)
  → public/ext-data/crafting/omens.json      (presságio → texto em inglês do jogo)
  + public/ext-data/crafting/omens.pt.json   (tradução feita à mão, guardando o texto em inglês traduzido)
app: core/crafting/essences    → widget "Essências" (guia numa tabela só, sem seletor)
     core/crafting/omens       → widget "Presságios" (guia numa tabela só, com preço do poe.ninja)
     core/crafting/augments    → widget "Runas, núcleos e ídolos" (tabela só, com preço)
     core/crafting/mod-tiers   → ModTiers no price check de mágicos e raros
```

Fontes: tabelas do Path of Building Community para PoE 2 (licença MIT; dados do jogo © Grinding
Gear Games), lidas por um leitor mínimo de tabelas Lua (`lua-table.mjs`), e o `base_items.json` do
RePoE para PoE 2 (exportação dos arquivos do jogo; dados © Grinding Gear Games) para os presságios.
O commit de cada fonte fica no campo `source` dos JSONs.

**A cada patch:** siga `ATUALIZAR.md` (`patch.mjs update` na pasta `renderer`). O script
regenera os JSONs, lista os presságios novos ou com texto mudado ("tradução pendente") e roda os
testes de crafting; o teste de tradução falha até `omens.pt.json` ser revisado. Enquanto a tradução
de um presságio estiver velha, o guia mostra o texto em inglês do jogo com a marca "em inglês",
nunca uma tradução que não bate mais com o efeito.

- **Essências:** uma linha por essência (família e versão) e uma coluna por grupo de peças
  (`ESSENCE_GUIDE_GROUPS`: armaduras, escudo/foco/aljava, acessórios, armas de ataque e de
  conjurador). Dentro do grupo, peças com o mesmo efeito ficam juntas e a célula diz em qual peça
  cada efeito entra e onde não funciona. As corrompidas vão numa seção à parte. O texto sai no idioma dos dados do EE2, pelo id de trade de cada stat
  (`adapters/ee2-data/crafting-text.ts`); se o stat não existir lá, fica o texto em inglês do PoB.
- **Tiers:** a escada de um mod é o conjunto de mods do mesmo tipo de afixo e mesmos ids de trade
  que rolam na base (peso maior que zero na primeira tag da base que o mod lista), do maior nível
  pedido para o menor: o primeiro é o T1. O tier do item sai da faixa da cópia avançada; sem ela,
  do tier que o jogo informa ou do valor. O teto é o melhor tier cujo nível cabe no nível do item.
  Valores de dois números ("Adiciona # a #") usam a média, como o EE2.
- **Runas, núcleos e ídolos:** do `ModRunes.lua` do PoB. Colunas por grupo de peça
  (`AUGMENT_GROUP_SLOTS`): as chaves genéricas do PoB (`weapon`, `caster`, `armour`) cobrem o
  grupo todo (`armour` vale também para escudos e foco), e peças com efeito diferente ganham linha
  própria. Peça sem linhas herda as do genérico (o PoB guarda só o vinculado dela). A tradução sai
  pelo texto em inglês: números viram `#` e o EE2 acha o stat pela referência
  (`translateStatLine`); "reduced"/"less" usam o texto negado de "increased"/"more", e linhas que o
  PoB quebra em duas são juntadas. O que não acha fica em inglês com a marca "em inglês" (uns 12%).
- **Busca nos guias:** `core/crafting/guide-search.ts` casa cada palavra digitada com o começo de
  uma palavra da linha (sem acento nem caixa; nome no idioma e em inglês, versão, peça e efeito).
  As buscas salvas ficam em `AddonSettings.guides.savedSearches[<guia>]` (até 20 por guia) e são
  gravadas na hora pelo `ui/composables/use-saved-searches.ts`; o componente é `GuideSearch.vue`.
- **Presságios:** agrupados pela moeda que alteram (Orbe Exaltado, Real, do Caos, da Anulação, da
  Alquimia, essências, profanação, Divino, Vaal, da Chance, pedras-guia, Diário da Expedição e o
  resto), pela primeira regra de `omenGroup` que casa com o texto. Nome e ícone vêm dos dados do
  EE2; o preço, do cache do poe.ninja que o EE2 já carrega.

### Gerador de busca do jogo

```
public/ext-data/search/blocks.json   (limite de caracteres, propriedades de pedra-guia, mods de vendedor)
core/search/game-search.ts           (faixas numéricas em regex, trecho que distingue cada linha, montagem)
core/search/search-blocks.ts         (leitura do JSON, buscas salvas por nome)
adapters/ee2-data/search-text.ts     (linha do stat, rótulos e nome da base no idioma dos dados do EE2)
adapters/host/game-search.ts         (cola na caixa de busca do jogo pela ação stash-search do EE2)
ui/search/GameSearchPanel.vue        (uma aba por tipo de busca; o resultado fica preso no pé)
ui/search/WidgetGameSearch.vue       (widget "ext-game-search")
```

A caixa de busca do PoE 2 separa termos por espaço (todos precisam casar), aceita regex dentro de
aspas, `|` como "ou" e `!` no começo para excluir, sem diferença de caixa, no idioma do cliente. O
limite (250) fica no `blocks.json`. Cada linha vira o menor trecho de palavras inteiras (5 letras ou
mais) que não aparece nas outras linhas do mesmo bloco, mais o número: `numberAtLeast(25)` gera
`([3-9]\d|2[5-9]|\d\d\d)`, que casa pelo fim do número porque o jogo procura em qualquer parte do
texto. Pedras-guia usam os rótulos de propriedade do `CLIENT_STRINGS`, o nome da base para o tier e,
para excluir, os mods de perigo das escolhas de build do avaliador (fatais e avisos 2 ou 3 já
marcados). As buscas salvas ficam em `AddonSettings.gameSearch.saved` (até 30, por nome).
Para outro patch, basta editar o `blocks.json` (referências em inglês dos stats, como no EE2).

**Montador livre e atalhos.** `core/search/builder.ts` monta a busca a partir de termos (mod do jogo
com mínimo, texto literal ou regex) com papel "precisa ter" (um termo entre aspas cada), "um destes"
(um termo com `|`) ou "não pode ter" (`"!a|b"`). O mod é escolhido em `adapters/ee2-data/stat-index.ts`,
que indexa as linhas de stat dos dados do EE2 no idioma do jogo (sem os só-pseudo) e guarda a
referência em inglês; o trecho sai único entre todos os stats do jogo. `core/search/tester.ts`
simula a caixa do jogo contra um item colado (Ctrl+C) e diz termo a termo o que casou.
Cada busca salva pode ter atalho: `adapters/host/game-search-hotkeys.ts` gera ações `stash-search`
que o `getConfigForHost` do EE2 junta às dele (ponto [ext] em `web/Config.ts`); o composable
`ui/composables/use-game-searches.ts` grava e chama `pushHostConfig` a cada mudança. Os termos do
montador ficam na busca salva para o "Editar".

### Mods por base

```
core/crafting/mods-by-base.ts         (classes e bases, grupos de mods por base e nível, contagens)
adapters/ee2-data/crafting-text.ts    (tierModText: linha do tier no idioma do EE2, marca o que ficou em inglês)
ui/crafting/ModsByBasePanel.vue       (classe, base, nível; prefixos e sufixos com a escada de tiers)
ui/crafting/mods-by-base-store.ts     (estado compartilhado: base, nível e mods marcados)
ui/crafting/WidgetModsByBase.vue      (widget "ext-mods-by-base")
ui/composables/use-open-widget.ts     (abre ou traz para frente um widget pelo tipo)
```

Usa os mesmos dados de tiers do price check (`mod-tiers.json`, gerado do PoB). Um grupo é o
conjunto de mods com a mesma geração e os mesmos stats; os tiers vêm do maior nível para o menor e
os que pedem nível acima do escolhido ficam apagados. A contagem diz quantos mods (e grupos) podem
sair como prefixo e sufixo naquele nível, que é o que os presságios de lado do Exaltado deixam. No
PoE 2 os pesos exportados são só 0 ou 1, então não há chance por mod nem custo médio.
No price check, "Ver mods da base" (`ui/pricing/ModTiers.vue`) grava base, nível e os hashes dos
mods do item (`itemModHashes`) no store e abre o widget; os grupos que o item tem ficam marcados.

### Guias de consulta (bases, gemas, áreas)

```
dev/game-data/build-reference-data.mjs  (gera public/ext-data/reference/*.json do PoB e do RePoE)
core/reference/bases.ts                 (leitura, colunas por classe, ordenação, variantes rúnicas)
ui/reference/BasesPanel.vue             (tabela por classe; "Mods" abre a base no Mods por base)
ui/reference/bases-store.ts             (classe, ordem e busca, compartilhadas entre janelas)
ui/reference/WidgetBases.vue            (widget "ext-bases")
core/reference/gems.ts                  (leitura, atributo principal, filtros, ordem por tier)
adapters/ee2-data/gem-text.ts           (nome e ícone da gema no EE2; só mostra gemas que o EE2 conhece)
ui/reference/GemsPanel.vue              (habilidade ou suporte, atributo, busca, descrição em inglês)
ui/reference/WidgetGems.vue             (widget "ext-gems")
core/reference/gem-support.ts           (que suporte serve em que habilidade, regra do PoB)
ui/pricing/GemGuide.vue                 (gema no price check: tier, tags, atalhos para o guia)
core/reference/areas.ts                 (áreas por ato, recompensas por área, soma de pontos)
ui/reference/CampaignPanel.vue          (atos com nível, teleporte e recompensa permanente)
ui/reference/WidgetCampaign.vue         (widget "ext-campaign")
```

O chefe, os baús e os outros ícones de cada área vêm de `reference/area-sights.json`, gerado por
`dev/game-data/build-area-sights.mjs` a partir das páginas de área do poe2db, com nomes em inglês e
português. `ui/area/AreaSights.vue` mostra a lista numa linha do painel de experiência. Chefes e raros têm retrato em
`images/ext/sights/heads/<nome em inglês>.webp`; sem ele, aparece o desenho do tipo.

O guia de fim de jogo (`endgame/guide.json`) é escrito à mão: etapas, que mapa abrir e a rota das passivas do Atlas, que cita os nós pelo nome em
inglês. A árvore vem do jogo (`build-atlas-tree.mjs`), e `core/endgame/atlas-tree.ts` calcula o caminho e os pontos de cada passo. O
`guide.test.ts` falha se um patch mudar o custo da rota. Figura e texto das notáveis de ascendência: `build-passive-notes.mjs`.

O jogo não escreve no log que um chefe morreu, mas escreve as falas dele. `core/reference/boss-fights.ts`
usa isso: a fala de morte (`lastWords`, do RePoE) dá certeza; sem ela, quem ouviu duas falas e saiu da
área sem morrer fica como "provavelmente feito". Chefe com recompensa nunca passa disso sozinho, porque
o item dele ainda precisa ser usado. Ao abrir, `loadCampaignHistory` relê o fim do `Client.txt`
(`/ext-api/campaign-log`, 32 MB, sem o chat) e recupera o que o personagem já fez. O que o jogador
desmarca fica anotado e não volta. Baús e chefes mudos não deixam nada no log: só marcação manual.

O resumo do topo do guia (`CampaignOverview.vue`, conta em `core/reference/campaign-overview.ts`) soma os
bônus permanentes e lista os que ficaram em áreas já passadas. O da sessão de mapas
(`ui/map-session/SessionOverview.vue`, `core/reference/session-overview.ts`) junta as sessões encerradas; o
lucro fica separado por moeda e só conta as sessões com lançamento. Os nomes dos mapas vêm de
`reference/map-names.json` (`dev/game-data/build-map-names.mjs`), pelo id do log. Número com título usa
`AppStat` dentro de `<ul class="ext-stats">`.

As batalhas da liga (ids `Conquerors_…`) entram no mesmo arquivo, com ato e nível próprios. Sair vivo de
uma delas depois de 45 s conta como provavelmente vencida.

"Buscar novidades" (`ui/area/SightUpdatePanel.vue`, `core/reference/sight-updates.ts`) manda à IA a lista
de um ato e pede só as diferenças achadas na web. A resposta é recusada sem pesquisa ou sem fonte, cada
mudança é conferida contra a lista, e só entra o que o jogador aceitar. O que foi aceito fica em
`sight-updates` (armazenamento do perfil), por cima dos dados do app.

As áreas vêm do `world_areas.json` do RePoE (ids `G<ato>_...`, repetidas juntadas pelo nome) e as
recompensas permanentes, do `QuestRewards.lua` do PoB. Recompensa de área que não existe mais na
campanha atual (os interlúdios antigos) fica de fora e o gerador lista quais foram. Nomes de área e
de missão ficam em inglês: os dados do EE2 não trazem esses textos.
As gemas vêm de `src/Data/Gems.lua` do PoB e a descrição, de `src/Data/Skills/*.lua` (pelo
`grantedEffectId`). O PoB lista junto habilidades de ascendência e de únicos; o painel mostra só o
que os dados do EE2 têm como gema. O gerador também guarda os tipos de cada habilidade
(`skillTypes`, `minionSkillTypes`) e as regras de cada suporte (`requireSkillTypes`,
`excludeSkillTypes`, em notação pós-fixa com AND, OR e NOT); `gem-support.ts` aplica a mesma regra
de `calcLib.canGrantedEffectSupportActiveSkill` do PoB, só com os tipos da própria gema (sem tipos
que outros suportes acrescentam). O filtro "suportes que servem em" do guia e o price check usam
essa regra. As tags mais comuns têm nome em pt na interface; as outras ficam
como na gema.
Os mods dos únicos (`reference/unique-mods.json`, `core/uniques/unique-mods.ts`) vêm dos textos de
`src/Data/Uniques` do PoB, só a versão atual: variantes "Pre x.y" saem; variantes de escolha (ex.:
os Legados do Sangue Mágico) ficam num bloco "um destes". O ranking de únicos abre os mods de cada
linha e a busca dele também procura pelo texto dos mods, em inglês e no idioma do jogo.

As bases vêm do Path of Building (`src/Data/Bases`), sem as `hidden` (bases só de únicos). O nome
no idioma e o ícone saem dos dados do EE2 pelo nome em inglês; o implícito passa pelo mesmo
tradutor dos tiers e fica marcado "em inglês" quando o EE2 não tem a linha. As variantes rúnicas da
liga (Runeforged, Runemastered) ficam escondidas por padrão. O `patch.mjs update` roda os dois
geradores.

### Campanha ao vivo

```
core/reference/campaign-progress.ts   (status no ato, conta de XP do EE2, bônus do log para recompensa)
adapters/storage/campaign-progress.ts (recompensas pegas por personagem, em arquivo do perfil)
ui/reference/campaign-live.ts         (estado vindo do log: área, nível da área, personagem, marcas)
ui/reference/CampaignNowPanel.vue     (janela compacta: onde está, XP e o que falta no ato)
ui/reference/WidgetCampaignNow.vue    (widget "ext-campaign-now")
```

O `useClientLog` do EE2 chama `handleCampaignLogEvent` a cada linha. `load-zone` traz o id da área
(em minúsculas; as variantes juntadas pelo gerador ficam em `alias`), `level-up` e
`permanent-bonus` trazem o nome do personagem. O nível do personagem é o do próprio `useClientLog`,
o mesmo da janela de XP do EE2, que deixa corrigir à mão. Um bônus permanente ou pontos de troca de
arma marcam a recompensa sozinhos quando dá para saber qual é (texto igual a uma linha da
recompensa; entre iguais, a da área atual ou a primeira que falta no ato). O resto se marca à mão,
na janela ou no guia da campanha, que também destaca a área atual. A leitura do log é opcional no
EE2 (`readClientLog`); a janela explica e tem um botão para ligar.

### História

```
core/lore/lore.ts                       (parser do lore.json: atos, personagens, links e retratos da wiki)
core/lore/unlock.ts                     (o que abre: ato e área mais adiantada na ordem da campanha)
adapters/storage/campaign-furthest.ts   (área mais adiantada por personagem, em arquivo do perfil)
ui/lore/LorePanel.vue                   (janela: um ato por aba, personagens e chefes já encontrados)
ui/lore/WidgetLore.vue                  (widget "ext-lore")
```

Os textos ficam em `public/ext-data/lore/lore.json`, escritos à mão com nossas palavras e marcados
como rascunho até alguém conferir na wiki. Retratos são URLs da wiki carregadas na hora; o parser
recusa qualquer outro host. A cada `load-zone`, `campaign-live.ts` guarda a área mais adiantada do
personagem; um chefe abre quando o personagem chega na área dele, um ato quando chega no ato. A
janela também deixa abrir um ato à mão ("Já passei daqui") ou mostrar tudo, e a Campanha agora mostra
quem tem história na área atual. `namePt` é o nome no jogo em português; as áreas usam os nomes de
`area-sights.json`. No modo detalhado entram os campos `details` e a lista `places` (um texto por área,
que abre quando o personagem chega nela). O PoE 1 fica em `poe1.json` (`core/lore/poe1.ts`).

### Busca geral ("Procurar tudo")

```
core/lookup/lookup.ts                 (índice e ordem: nome exato, começo do nome, palavra do nome, texto)
ui/lookup/use-lookup-index.ts         (monta o índice uma vez com os dados de todos os guias)
ui/lookup/open-in-guide.ts            (filtra o guia escolhido e diz qual widget abrir)
ui/lookup/LookupPanel.vue             (caixa, setas, Enter, Esc e o atalho)
ui/lookup/ExtOverlayHooks.ts          (escuta o atalho no overlay e abre a janela)
ui/lookup/WidgetLookup.vue            (widget "ext-lookup")
adapters/host/lookup-hotkey.ts        (atalho salvo em AddonSettings.lookup.hotkey)
ui/crafting/guide-query-store.ts      (busca de essências, presságios, runas e ranking fora do componente)
```

O atalho vira uma ação `trigger-event` com `focusOverlay`: o processo main foca o overlay e avisa a
janela, que abre (ou cria) a "Procurar tudo" e foca a caixa. Enter grava o nome no estado do guia
(`guideQueries`, `basesState`, `gemsState`, `campaignState`), tira filtros que esconderiam a linha
e abre o widget do guia. Um guia que não carregou só fica fora do índice. A linha escolhida mostra o
que a coisa faz (`LookupRow.lines`), o preço e o carrinho; o texto em português também entra no índice.

### Comprar no trade sem sair da janela

```
core/trade/buy-query.ts        (busca por nome: item, gema, único ou base; só compra imediata)
ui/trade/trade-store.ts        (o que o diálogo mostra: `openTradeDialog`)
ui/trade/use-trade-search.ts   (busca, páginas de 10 e erro; usada pelo diálogo e pelo Próximo upgrade)
ui/trade/TradeDialog.vue       (montado uma vez no OverlayWindow, por cima de tudo)
ui/trade/BuyButton.vue         (o carrinho)
ui/trade/PriceCell.vue         (última coluna de toda tabela: preço e carrinho)
ui/pricing/PriceTag.vue        (preço com o ícone da orb)
```

Um clique faz uma busca; nada repete nem viaja sozinho.

### Janelinhas flutuantes

Os widgets do EE2 `item-search`, `library` e `stash-search` guardam a própria lógica e desenham os
painéis de `ui/floating/` (Preço rápido, Contador de craft e Buscas do baú), com `AppWindowFrame corners-only`.

### Moldura, aviso e fontes

- `ui/layouts/AppWindowFrame.vue` envolve o painel de cada widget do addon com enfeites em SVG
  desenhados para o projeto (sem arte do jogo). O painel guarda a própria borda e rolagem; a
  moldura ocupa 14px em cima e embaixo e 10px dos lados, e os enfeites não pegam o mouse.
- `ui/about/AboutAddon.vue` (seção "Sobre e fontes" da página do addon) mostra o aviso de que o
  addon não é da GGG e a lista de `public/ext-data/about/sources.json`. Cada fonte tem link https,
  licença quando houver e o que alimenta em pt e en; `reviewedAt` diz quando a lista foi revisada.
  O Sobre do EE2 ganha a mesma frase de aviso ([ext] em `web/settings/about.vue`).

## 5. Convenções de código

- **TypeScript estrito** (`strict: true`) em todo código novo. Sem `any`; `unknown` + validação nas bordas.
- **Validação de dados externos** (arquivos do usuário, guias, respostas de API) com os leitores de
  `core/shared/json-reader.ts`, que apontam o caminho exato do campo inválido (`$.mods[2].severity`).
  Sem dependência nova de schema, para não mexer no `package.json` do upstream.
- **Erros esperados** (arquivo inválido, API fora do ar) são `Result` do `neverthrow`, que o EE2 já usa.
  Exceções ficam para bugs.
- **Nomes:** arquivos em `kebab-case`, tipos em `PascalCase`, funções em `camelCase` com verbo
  (`parseBuildPlan`, `evaluateWaystone`). Termos do jogo em inglês, iguais aos dos dados. Componente e layout
  compartilhado começa com `App`. Nome diz o que guarda: nada de `a`, `x` ou `v`.
- **Tela com até 450 linhas.** Passou disso, divida por assunto: contas num `use-*.ts`, uma seção num componente. O estilo vai
  junto do elemento; `:is()` num `<style scoped>` do pai ainda alcança o filho.
- **Textos de UI** sempre via i18n (EN e PT-BR), nunca hardcoded.
- **Formatação e lint:** Prettier e ESLint do upstream, sem regras a menos. As de leitura do addon estão em
  `renderer/eslint.reading.mjs`: chaves sempre, respiro entre blocos, saída cedo no lugar de `else` e até 4 níveis.
- **Comentários e testes em português**; identificadores em inglês. Comentário explica o porquê, curto: `/** */` em cima de
  declaração, `//` na linha de uma armadilha dentro da função.
- **Dependências novas** só com justificativa: cada uma muda o `package-lock.json` do upstream e gera
  conflito em toda sincronização.

## 6. Testes

| Camada         | Tipo                                                            | Ferramenta                              |
| -------------- | --------------------------------------------------------------- | --------------------------------------- |
| `core`         | Unitário com fixtures reais (EN e PT-BR)                        | Vitest do renderer                      |
| JSONs padrão   | Validação estrutural + todo stat citado existe nos dados do EE2 | Vitest                                  |
| `adapters`     | Contrato contra respostas gravadas e itens reais                | Vitest                                  |
| `main/src/ext` | Rotas HTTP reais e processos reais (Node como "programa de IA") | Vitest do renderer em `tests/main-ext/` |
| `ui`           | Componentes críticos                                            | Vitest + Vue Test Utils                 |

- Testes ficam ao lado do código (`*.test.ts`); fixtures compartilhados em `fixtures/`.
- Todo bug de parsing ganha um fixture novo antes da correção.
- CI (`.github/workflows/addon-ci.yml`): testes, tipos, lint, formato e build em todo push na `main`. Lint e formato cobrem
  `renderer/src/ext`, `main/src/ext`, `ipc/ext` e `tests/main-ext`.

## 7. Configurações e tema

- **Uma fonte de verdade para as configurações:** `ipc/ext/addon-settings.ts` define tipos, padrões e a
  leitura tolerante (campo inválido volta ao padrão, nunca trava o app). A página "Addon" da janela de
  configurações do EE2 edita a cópia que a janela salva; Cancelar descarta.
- **Padrão vs. usuário:** os JSONs de `renderer/public/ext-data/` vêm empacotados e nunca são editados no
  lugar. O que o usuário muda (presets escolhidos, overrides por mod) fica na config do EE2 e é
  aplicado por cima do padrão, então os presets podem ser atualizados a cada patch sem apagar os
  ajustes dele.
- **Tema:** componentes só usam tokens (`var(--color-rarity-unique)`), nunca cores ou medidas soltas.
- **Assets:** só arte própria ou de licença livre, com a licença registrada em `ui/theme/LICENSES.md`.

## 8. Dados e versões de patch

- Dados do jogo (stats, mods, bases, traduções) vêm do pipeline do upstream e chegam pela sincronização.
- Dados próprios (presets, pesos, limiares) ficam em `renderer/public/ext-data/`, com o campo `patch`
  indicando para qual patch foram revisados. Os testes quebram se um stat citado sumir dos dados do EE2.

## 9. Sincronização com o upstream

- Remote `upstream` = `https://github.com/Kvan7/exiled-exchange-2`, branch `master`. A nossa é a `main`.
- Os workflows do upstream disparam só na `master`, então não rodam no fork.
- Para sincronizar: `git fetch upstream master && git merge upstream/master`, rodar a CI e resolver os
  conflitos, que devem se limitar aos pontos `// [ext]`.
- **Contribuições de volta ao upstream:** o EE2 não aceita código gerado por agentes (o `AI_POLICY.md`
  dele; o nosso, com o mesmo nome, é outro: no merge, ficar com o nosso). O fluxo é só upstream → fork; não abrimos PRs com código deste projeto lá.

## 10. Commits

Pequenos, cada um compilando e com os testes passando. O título diz o que muda para quem usa.

## Marca e instalador

- Nome em um lugar só no código: `ipc/ext/brand.ts`. No empacotamento: `main/electron-builder.yml`.
- Arte: `node main/build/ext-brand/generate.mjs` (Playwright + Chromium) regenera ícones
  (`.png`, `.ico` com DIB até 64 px e PNG a partir de 128 px, `.icns`) e os BMPs do NSIS
  (`installer-sidebar.bmp` 164×314, `installer-header.bmp` 150×57).
- Instalador: workflow `Addon Release`, que monta e deixa um rascunho de release. Passo a passo em
  `DEVELOPING.md`; notas e versão em `renderer/src/ext/dev/release/release.mjs`.
- Modo dev: pasta de dados própria, `%APPDATA%\Overgrim Dev` (`main/src/ext/user-data.ts`).

## Vitrine 1920×1080

`renderer/ext-showcase.html` (só dev) mostra os componentes reais do addon em cenas de
1920×1080: waystone no item-check do EE2, price check (janela real do EE2) de um único e
de um raro, build checker e configurações. Nas cenas de price check a captura responde o
`/proxy/` do main: poe.ninja real pelo proxy do EE2, ligas reais e ofertas do trade de
**exemplo** (`trade-example.mjs`; a API oficial recusa chamadas automáticas de servidor). Os prints do jogo usados de fundo **não** entram no repo:
`src/ext/dev/showcase/capture.mjs --bg-dir <pasta>` injeta `<cena>.jpg` na hora da captura.
Fonte usada nas revisões: screenshots oficiais 1920×1080 da página do jogo na Steam.

## Modo zoeira (reações na estimativa de raros)

`core/fun/reactions.ts` reconhece situações engraçadas a partir da mesma pontuação da
estimativa (não muda a nota): **quase perfeito** (mods ótimos e 1–2 mods inúteis; a
legenda cita o pior), **perfeito**, **corrompido com afixo livre** e **lixo**. Limiares em
`REACTION_RULES`; legendas em `ui/i18n` (`fun.*`, 3 variações por tipo, escolhidas por
hash dos mods para a mesma peça ter sempre a mesma). Arte original (`ui/fun/LaughingSkull.vue`),
sem imagens de terceiros. Opção `priceCheck.funReactions` (ligada por padrão).

## Diretrizes de UI

Revisão de UI/UX (e de sinais de "AI slop") aplicada em todas as telas do addon:

- Versalete (Fontin SmallCaps) só em títulos e vereditos; frases e listas em Fontin normal (`--ext-font-body`).
- Sem separador `·` entre trechos de texto, sem barra colorida na borda esquerda e sem caixa dentro de caixa.
- Número cru não aparece na tela: o veredito ou a faixa (baixa/média/alta) em palavras, e o número na dica, formatado pelo idioma (`formatNumber`).
- Severidade em palavras (Leve, Moderado, Grave, Mortal), nunca em bolinhas sem legenda.
- Não repetir o que o EE2 já mostra: os avisos do waystone ficam nas próprias linhas do map-check.
- Configuração fica nas configurações; no overlay, só um resumo com "Alterar".
- Aviso fixo vira dica no título; "Carregando…" só aparece depois de 300 ms (`useSlowFlag`).
- Ícones do FontAwesome que o EE2 já usa, não glifos de texto.
- Contraste: texto pequeno com pelo menos 4,5:1 e contorno de campo com 3:1 sobre o painel; foco de teclado visível (`:focus-visible`).
- Animação toca algumas vezes e para; respeita `prefers-reduced-motion`.

## Peça em uso ou guardada

O texto do item não diz se ele está equipado. `core/build-checker/cursor-place.ts` deduz pela posição do
mouse quando o atalho foi apertado: o painel do inventário tem tamanho fixo em relação à altura da tela,
com as peças em uso em cima e a mochila embaixo. `use-item-comparison.ts` cruza isso com a build
carregada: peça da build que está na mochila saiu do personagem e não entra na comparação; peça no corpo
que a build não tem pode entrar nela com um clique (`wearItem`). Sem saber o lugar, vale o que a build diz.

## Digitação e volta ao topo

Duas peças globais, ligadas em `web/App.vue`, valem para todas as telas, as do EE2 incluídas:

- `ui/input-debounce.ts` segura o evento `input` dos campos de texto por 200 ms e o solta uma vez. Enter,
  Esc, sair do campo ou clicar solta na hora. Não crie outro debounce por tela. Enquanto espera, o campo fica
  com `composing`, que o `v-model` do Vue respeita; um campo com `:value` próprio precisa fazer como o
  `AppInput`, senão um redesenho apaga o que foi digitado.
- `ui/components/ui/AppScrollTop.vue` acha a área rolada e mostra a setinha no canto dela.

## Aviso de etapa e respec do guia

`ui/build-checker/stage-step-store.ts` junta o guia (`selectedPlan`, com ou sem build do PoB) e o nível
do log. Gemas: `core/build-plan/stage-step.ts`. Árvore: `core/build-plan/guide-respec.ts`, que só conta
como respec o nó que sai e não volta, e só confia nos nós do PoB importado **depois** do nível da troca.
Os nós vêm de `reference/passives.json` (`dev/game-data/build-passives.mjs`): id do guia, número do PoB,
nomes e vizinhos, para achar o caminho que falta. O cartão fica na faixa ao lado do menu
(`ui/dock/beside-menu.ts`); `stripBox` avisa o painel de abas para começar abaixo dela.

## Nomes de item

Os nomes vêm do EE2 (`public/data/<idioma>/items.ndjson`), e às vezes o jogo renomeia antes dele: aí o Ctrl+D
diz "Item desconhecido". A cada patch, e depois de trazer dados novos do EE2, rode
`node src/ext/dev/game-data/fix-item-names.mjs --cache <pasta vazia>` na pasta `renderer`. Ele acerta todos os
idiomas pelos arquivos do jogo; com `--check`, só lista.

## Nomes de gema

Use sempre `localGemName` (nome do jogo no idioma) e `englishGemName` (o dos guias, para mostrar ao
lado). Nunca mostre o nome em inglês cru nem corte o nome com "…". O que o EE2 não traduz, ou traduz
diferente do jogo, está em `reference/gem-names.pt.json` (`dev/game-data/build-gem-names.mjs`), e um
teste falha se uma gema do guia ficar sem tradução.

`dev/game-data/build-gem-details.mjs` completa o `gems.json` com o que o PoB não traz: o grupo de cada gema
na lista de corte, as que faltam e os acentos, além das descrições em português
(`gem-descriptions.pt.json`). "Espectro" e "Companheiro" não existem nessa lista: `gemToCut` devolve a gema
que se corta ("Vincular Espectro", "Domar a Fera"), e a interface mostra essa.

## Relatório do Verificador

`BuildCheckerReport.vue` tem dois lados (`ReportSwitch.vue`). Equipamento: `GearView.vue` lista as peças e
`GearDetail.vue` mostra uma por vez, na ordem em que se decide: o que visto, o que o guia usa, o que olhar,
alternativas (`core/build-checker/usable-bases.ts`, `use-slot-uniques.ts`, o diagnóstico da Oficina em
`ui/upgrade/use-diagnosis.ts`) e o mercado, que só busca com o clique. Gemas: `GemView.vue` mostra trocas em
pares, montadas e ordenadas por `core/build-checker/gem-steps.ts`.

Diálogo por cima do overlay usa `useLeaveOverlay`: o Esc é tratado no processo principal e não chega à tela
como tecla, então sem isso ele continua aberto na volta.

## Mover janelas

`ui/layout/widget-drag.ts` arrasta a janela inteira pela borda (`Widget.vue`) e, com `movingHud` ligado
(`ui/hud/hud-mode.ts`), por qualquer ponto. Ao soltar, `core/layout/drag-anchor.ts` escolhe em que lado da
tela ela fica presa. `ui/hud/HudSwitch.vue` tem o botão, a grade e o Desfazer (`places-undo.ts`); o Esc sai
só do modo, por `useDialog`. O que fica no jogo pode ser escondido lá com a marca `ext-off-game`, e continua
apagado ao arrumar a tela. O olho da lista de gemas durante o jogo é uma janelinha à parte
(`ui/hud/game-button.ts` e, no main, `ext/windowing/hud-button.ts`), porque o overlay fechado não recebe o
mouse.

## Ímã entre janelas

`ui/layout/window-magnet.ts` ajeita as janelas soltas que só existem com o overlay aberto
(`invisible-on-blur`). A nova vai para o vão mais perto (`core/layout/free-spot.ts`); quando não há vão,
as grandes dividem o espaço em colunas (`split-area.ts`) e as pequenas, que não encolhem, sobem para a
linha do menu. O lugar salvo só muda quando o jogador arrasta; soltar com Alt guarda a flag
`ext-overlap`. Quem ocupa lugar na tela entra em `OCCUPIED_SELECTOR`.

O painel de abas (`ui/dock/ExtDock.vue`) ocupa a largura toda com `layout.dockFill`
(`core/layout/dock-space.ts`): janela baixa fica na fileira do menu e empurra o painel para baixo; para as
outras sobra uma coluna da largura que elas pedem. O ímã publica o que o painel precisa em `looseLayout`.
As abas (`ui/dock/DockTabs.vue`) ficam numa linha só: `core/layout/dock-tabs.ts` tira primeiro o nome da ativa e depois
guarda parte de cada grupo, que abre com o mouse em cima. Dentro da aba a janela é flex em coluna: o bloco com `flex: 1` fica com a sobra de altura.

`appearance.edgePadding` é o respiro até a borda do monitor. As contas do ímã são feitas na tela já sem ele
(`innerScreen`, `innerBox`) e só `give` volta às medidas da tela inteira. O que fica sobre o jogo com o
overlay fechado (faixa de experiência) não usa o respiro.

`AppWindowFrame` desenha os cantos em toda janela e os ornamentos do meio só no lado que encosta na borda do
monitor (`core/layout/frame-edges.ts`, medido em `ui/layouts/use-frame-edges.ts`).

## Qual janela usar

`ui/ai/WindowAdvisor.vue`, no começo da barra do painel de abas, pergunta à IA qual janela responde a uma
dúvida. O pedido leva a lista de janelas com `widget_menu.about.<tipo>` e os assuntos de
`core/ai/window-topics.ts`; a leitura (`window-advice.ts`) descarta tipo que não existe. Com a IA
desligada ou com erro, `matchWindows` procura as palavras nessa mesma lista. Janela nova precisa entrar
nos dois lugares; um teste cobra.

## Fim de jogo e mecânicas da liga

`ui/endgame/` tem as janelas `ext-endgame` (objetivos, chefes, ascendência, dicas) e `ext-league-mechanics`.
Os textos ficam em `public/ext-data/endgame/{endgame,mechanics}.json`, escritos à mão nos dois idiomas:
`[[Origin Core]]` vira o item com ícone e nome do jogo, `*Caer Tarth*` vira destaque. `patch` e `reviewedAt` dizem
quando foram conferidos: rever a cada liga. `core/endgame/endgame.test.ts` cobra que todo item, chefe e arte exista.

O que a pessoa marca fica por personagem, em arquivo do perfil (`adapters/storage/endgame-progress.ts`). O log só
anota áreas visitadas (`visitEndgameZone`, chamado por `campaign-live.ts`), que viram "o log viu você lá", nunca
"feito". Os pontos de ascendência vêm dos nós da build do PoB (`core/endgame/ascendancy.ts`); em `passives.json`,
o terceiro número de cada nó é 1 para notável mais 2 para nó que não custa ponto.

`ui/stash-guide/` é a janela `ext-stash-guide`, sobre `reference/stash.json` no mesmo formato de texto. As contas
(próxima aba, pontos que faltam) ficam em `core/reference/stash.ts`; as abas marcadas são da conta inteira.

## Dados do jogo sem reinstalar

`ext-data/manifest.json` traz a versão do jogo, a data e o hash de cada JSON. `main/src/ext/game-data/store.ts` compara o
do app com o da branch `data` do repositório, baixa só o que mudou para `apt-data/game-data/ready`, confere tudo e troca
quando a tela recarrega ou o app abre. O servidor de arquivos pergunta a `resolve()` antes de servir o que veio com
o app. Dado embutido mais novo sempre vence. Só `.json` passa (`isGameDataFile`).

`installed-game.ts` lê do `Client.txt` a versão instalada (`User agent: PoE poe2_production/tags/1.0.0c`).
Sem o log, vale a versão que o
`project-status.yml` publica junto dos avisos (`latest`). `core/game-data/notice.ts` escolhe o aviso, e `ui/game-data/GameDataNotice.vue` o mostra no alto do painel. Em dev nada
é baixado: a interface vem do Vite, com os dados do repositório.

`dev/game-data/patch.mjs` e a pasta `patch/` cuidam da atualização: passos, comparação, retrato do glossário e do Atlas
(`snapshot.json`) e a ligação de cada texto com o que ele usa (`basis.json`). `vocabulary.json` guarda os nomes fixos que
o código espera nos dados: nome novo ou sumido falha o teste e barra a publicação. `pob-names.mjs` traduz os que só
mudaram na fonte.

## Inspetor da tela

Botão "Inspecionar" no canto de baixo (ou Ctrl+Shift+X), só com o `dev.cmd` rodando. O mouse mostra classes, medidas, o nível de espaço do
tema e o arquivo do componente; o clique prende o elemento para mudar classes e valores, nele ou em todos da mesma classe. Nada vai para o
código: cada mudança fica guardada neste computador, mesmo se a tela recarregar, e "Copiar mudanças" leva todas num JSON com o
arquivo, o elemento, o antes e o depois. As de uma classe inteira voltam a valer ao recarregar; as de um elemento só ficam na lista. Fica em `renderer/src/ext/dev/inspector`, fora do build.

## Aba Desenvolvedor

Configurações → Desenvolvedor, só com o `dev.cmd` rodando. Tudo fica em `dev/devtools`, com textos só em português,
porque `ui/i18n` vai no app instalado.

- `status.mjs` escreve a situação do projeto em JSON: versões, avisos e specs. O que só existe neste computador (git e
  relatório de patch) fica em `local`; `--public` tira essa parte. Mudança que
  quebre quem lê sobe o `STATUS_SCHEMA`.
- `commands.mjs` é a lista do que a aba pode rodar. A tela manda só o id. Nada ali faz push, commit ou publicação.
- `vite-plugin.ts` serve `/__dev/` com as mesmas regras das rotas do addon (`request-guard.ts`), e o build falha se algo
  de `src/ext/dev` entrar no pacote.

Aviso novo: uma entrada em `buildStatus`, com nível `urgent`, `attention` ou `info`, e `ask` quando houver um pedido
pronto para a IA.

## Dois idiomas

`config.language` é o do cliente do jogo: decide os dados dos itens e a leitura deles, e tem os 10 do EE2.
`ext.appLanguage` é o dos textos do addon, em português ou inglês (`adapters/ee2-config/app-language.ts`). O do jogo vem
do `poe2_production_Config.ini` a cada abertura (`followGameLanguage`), a não ser que a pessoa escolha outro à mão.

- Nome que o jogo escreve (item, gema, área, chefe): `gameName` e `gameLocale`, em `ui/game-names.ts`.
- Explicação nossa: `t` ou `localize(texto, locale)`.

Trocar o idioma do jogo recarrega a tela, porque os itens ficam em módulos. Item copiado em outro idioma mostra um botão
que resolve (`ui/language/WrongLanguage.vue`).

## Boas-vindas e primeiros passos

Instalação nova abre a janela de configurações com `ui/welcome/WelcomeScreen.vue` no lugar dela: idiomas, liga e log, e as
duas teclas. Nada é gravado antes do fim; `welcomeSeen` diz que passou (quem já tinha visto o tour não vê). Fechadas no
meio, voltam quando o overlay abrir, antes do tour. `GET /ext-api/game-files` diz o idioma do jogo e se o log foi achado.

`ui/welcome/FirstSteps.vue` fica ao lado do menu depois do tour. O que cada passo já tem sai do estado do app
(`first-steps-store.ts`); preço e filtro são anotados na hora em que acontecem. Passo novo: `core/onboarding/first-steps.ts`.

## Tour de apresentação

`ui/tour/tour-steps.ts` lista os passos na ordem, um por janela; cada um tem título, texto e dica em
`tour-messages.ts` e o que acende: um seletor (`target`) ou a janela que ele abre (`opens`). `TourPages.vue` é a
paginação, por assunto. `sample` mostra conteúdo de mentira (`TourSample.vue`) no que fica sobre o jogo. Janela grande
nova sem passo faz o teste falhar. No menu, o seletor é `data-tour` (categoria, tipo do widget, `add` ou `help`). Passo cujo alvo
não está na tela é pulado. Função nova que o jogador precise conhecer ganha um passo aqui. `tourSeen`
(em `AddonSettings`) impede que ele abra sozinho de novo.

O botão de apoio do menu usa os endereços de `ui/support/support-link.ts`. O QR do Pix é um arquivo
gerado de lá por `dev/support/build-pix-qr.py`; um teste confere o código e se o QR é dele. O do
Buy Me a Coffee (`images/ext/coffee-qr.webp`) é o que o site gera, com margem branca em volta.

A regra completa está em `core/layout/arrange-windows.ts`: mexe só na última que chegou; se não couber,
reencaixa todas; depois divide em colunas; o que sobrar abre em cascata. Nada pode ficar atrás do menu
ou do aviso da build (`covers`). O botão "Organizar janelas" chama `organizeWindows`,
que empilha da mais larga para a mais estreita (`stackByWidth`). A Campanha agora ganha a flag `ext-band`
(`BAND_FLAG`): ocupa a largura toda do topo do espaço livre, com 30% a 50% da altura (`topBand`), e para as
outras vira obstáculo; arrastar tira a flag. O painel de abas tem `z-index: 0`, sempre embaixo das soltas. Salvar as configurações troca os objetos
das janelas: guarde sempre uma função que devolve o de agora, nunca o objeto.

## Fade

Tudo que abre usa a animação `ext-appear` (`ui/theme/controls.css`), com o tempo em `--ext-fade`, vindo de
`appearance.fadeMs` (Configurações → Skins). Janela ou aviso novo que não seja `Widget` entra na lista de
seletores de lá.
