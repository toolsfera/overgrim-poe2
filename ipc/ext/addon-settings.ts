/**
 * Contrato compartilhado: o renderer grava estas configurações na config do EE2 e o
 * processo main as lê do arquivo salvo (ex.: o comando de IA). Código puro, sem dependências.
 *
 * Configurações gerais do addon (o que não é do waystone, que mora no map-check).
 * Ficam na config do EE2 numa chave própria; ver adapters/ee2-config/addon-settings.ts.
 *
 * Tudo aqui é escolha do usuário (SPEC D10). Valores de produto que não são escolha
 * dele (limiares, pesos) ficam nos JSONs de public/ext-data/.
 */
import type { EnglishNames } from "./game-language";
import { readPieces, type Pieces } from "./pieces";
import { DEFAULT_SKIN_ID, isSkinId, type SkinId } from "./skins";

export const TEXTURE_OPACITY_LIMITS = { min: 0, max: 40 } as const;

/** Tempo do fade com que janelas, abas e avisos aparecem. */
export const FADE_LIMITS = { min: 0, max: 500 } as const;

/** Respiro entre as janelas do overlay e a borda do monitor, em px, nos quatro lados. */
export const EDGE_PADDING_LIMITS = { min: 0, max: 200 } as const;

export interface AppearanceSettings {
  /** Tema visual ativo (paleta, banners, emblema, molduras e memes). */
  skin: SkinId;
  /** Molduras ornamentais pintadas (cantos, brasão, laterais e rodapé) nas janelas soltas. */
  ornateFrames: boolean;
  /** Opacidade (0 a 40%) da textura de fundo da skin nos painéis do addon. */
  textureOpacity: number;
  /** Duração do fade ao abrir, em ms. 0 = sem fade. */
  fadeMs: number;
  /** Respiro entre as janelas do overlay e a borda do monitor, em px, nos quatro lados. */
  edgePadding: number;
  /** Variação escolhida de cada peça visual (ícones, botão principal, tabelas). */
  pieces: Pieces;
}

/** O addon só tem textos nestes dois. */
export type AppLanguage = "pt" | "en";

export interface AddonSettings {
  ai: AiCommandSettings;
  buildChecker: BuildCheckerSettings;
  priceCheck: PriceCheckSettings;
  trade: TradeSettings;
  guides: GuideSettings;
  gameSearch: GameSearchSettings;
  lookup: LookupSettings;
  /** Atalho do "Antes e depois": copia o item sob o mouse como um passo do craft. */
  craftLog: LookupSettings;
  /** Janela de preço sozinha; a tecla do EE2 abre tudo junto. */
  priceOnly: LookupSettings;
  /** Atalho que esconde os widgets que ficam sobre o jogo com o overlay fechado. */
  hideWidgets: LookupSettings;
  /** Atalho que deixa a faixa de experiência clicável sem abrir o overlay inteiro. */
  xpEdit: LookupSettings;
  /** Atalho "Estou usando esta peça": o item sob o mouse entra na build carregada. */
  wornItem: LookupSettings;
  /** Acende no baú as peças com mods que o guia pede. */
  buildSearch: LookupSettings;
  layout: LayoutSettings;
  appearance: AppearanceSettings;
  /** Baixar sozinho os dados do jogo quando sai um patch. */
  autoGameData: boolean;
  /** Verificar e baixar atualizações do app sozinho (instala ao sair ou com um clique). */
  autoUpdate: boolean;
  /** Abrir o Overgrim automaticamente junto com o Windows. */
  startWithWindows: boolean;
  /** O tour de apresentação já foi visto (ou pulado): não abre mais sozinho. */
  tourSeen: boolean;
  /** Passou pelas boas-vindas. Quem já usava o app não as vê. */
  welcomeSeen: boolean;
  /** O cartão "Primeiros passos", ligado pelas boas-vindas até terminar ou ser dispensado. */
  firstSteps: boolean;
  /** Idioma dos textos do addon; `null` segue o do Windows. O dos itens é `config.language`. */
  appLanguage: AppLanguage | null;
  /** O idioma dos itens acompanha o do jogo sozinho. */
  autoGameLanguage: boolean;
  /** O jogo mostra em inglês os nomes de itens ou de habilidades; acompanha `autoGameLanguage`. */
  englishNames: EnglishNames;
}

/** Painel com abas onde as janelas grandes do addon abrem, em vez de soltas. */
export interface LayoutSettings {
  dock: boolean;
  dockSide: "left" | "right";
  /** O painel ocupa a largura livre da tela; arrastar a borda dele desliga. */
  dockFill: boolean;
  /**
   * Sem `dockFill`: largura mínima do painel, em % da tela. Abas de tabela larga abrem
   * mais largas que isso (ver dock-store).
   */
  dockWidth: number;
  /**
   * Painel solto pelo usuário: canto superior esquerdo em % da tela. `null` = preso
   * na lateral `dockSide`.
   */
  dockPos: { x: number; y: number } | null;
  /**
   * Shift+Space pausa o jogo: manda Esc ao jogo ao abrir o overlay e outro ao voltar
   * para ele. Só pausa jogando solo (o menu do Esc do PoE2).
   */
  pauseGame: boolean;
}

export const DOCK_WIDTH_LIMITS = { min: 25, max: 95 } as const;

/** Motor de IA opcional: um programa que lê o pedido no stdin e responde no stdout. */
export interface AiCommandSettings {
  enabled: boolean;
  /** Executável, ex.: `claude` ou um caminho completo. */
  command: string;
  /** Argumentos, um por item. Sem shell: nada é interpretado. */
  args: string[];
  timeoutSeconds: number;
  /** Traduzir as notas dos guias para o idioma da UI. */
  translateNotes: boolean;
}

export interface BuildCheckerSettings {
  /** Pasta de builds do Path of Building. Vazio = pasta padrão do PoB. */
  pobFolder: string;
  /** Pasta dos `.build.json` do jogo. Vazio = pasta padrão em Documentos. */
  gameBuildPlansFolder: string;
  /** Modelo de build que serve de guia enquanto não há build nem guia escolhido. Vazio = nenhum. */
  template: string;
}

export interface PriceCheckSettings {
  /** Mostrar preço rápido e histórico do poe.ninja. */
  showNinjaPrice: boolean;
  /** Mostrar a estimativa local para raros. */
  showRareEstimate: boolean;
  /** Mostrar a posição de únicos no ranking de mercado e o destino sugerido. */
  showUniqueRank: boolean;
  /** Mostrar o tier de cada mod, o teto do nível do item e a qualidade do roll. */
  showModTiers: boolean;
  /** Mostrar o que uma peça inacabada pode virar se for craftada (Ctrl+E). */
  showPotential: boolean;
  /** Abre qualidade e "antes e depois" junto da janela de preço. */
  showSideViews: boolean;
  /**
   * Botão que viaja ao refúgio do vendedor no Próximo upgrade. Desligado por padrão: usa
   * uma rota do site do trade que a GGG não documenta para apps.
   */
  travelToHideout: boolean;
  /** Reações com humor ("memes") na estimativa: quase perfeito, corrompido etc. */
  funReactions: boolean;
  /** Ctrl+D e Alt+D numa janela estreita, só com a decisão, os mods que importam e o preço. */
  compact: boolean;
}

export interface TradeSettings {
  /**
   * Contato enviado no User-Agent das chamadas à API de trade, como a GGG pede.
   * Vazio = sem contato (D13: definido antes do lançamento).
   */
  userAgentContact: string;
}

export interface GuideSettings {
  /** Buscas salvas por guia (`essences`, `omens`...), na ordem em que foram salvas. */
  savedSearches: Record<string, string[]>;
}

export interface GameSearchSettings {
  /** Liga e desliga de uma vez os atalhos das buscas salvas. */
  hotkeysEnabled: boolean;
  /** Buscas do jogo salvas pelo jogador, com nome, na ordem em que foram salvas. */
  saved: SavedGameSearch[];
}

/** Busca geral nos guias ("Consulta"). */
export interface LookupSettings {
  /** Atalho no formato do EE2 ("Ctrl + Space") que foca o overlay já na busca. */
  hotkey: string | null;
}

/** De que aba a busca saiu: diz onde ela serve. */
export const GAME_SEARCH_PLACES = ["waystone", "vendor", "builder"] as const;
export type GameSearchPlace = (typeof GAME_SEARCH_PLACES)[number];

export interface SavedGameSearch {
  name: string;
  text: string;
  /** Atalho no formato do EE2 ("Ctrl + F1"); cola a busca na caixa do jogo. */
  hotkey: string | null;
  /** Termos do montador, quando a busca saiu dele, para editar depois. */
  terms?: BuilderTerm[];
  /** As guardadas antes de existir este campo não têm. */
  place?: GameSearchPlace;
}

/**
 * Termo do montador livre. `text` é texto puro; `regex` vai como foi digitado;
 * `stat` guarda a referência em inglês do EE2, para o texto sair no idioma do jogo.
 */
export interface BuilderTerm {
  kind: "text" | "regex" | "stat";
  /** "precisa ter", "um destes" ou "não pode ter". */
  role: "all" | "any" | "none";
  value: string;
  /** Só para `stat`: valor mínimo do número. */
  min?: number;
}

export const GAME_SEARCH_LIMITS = {
  saved: 30,
  name: 40,
  text: 500,
  terms: 30,
  value: 200,
} as const;

export const SAVED_SEARCH_LIMITS = { perGuide: 20, length: 100 } as const;

export const AI_TIMEOUT_LIMITS = { min: 5, max: 600 } as const;

export function codexArgs(model: string, effort: "low" | "medium" | "high") {
  return [
    "exec",
    "-m",
    model,
    "-c",
    `model_reasoning_effort=${effort}`,
    "-s",
    "read-only",
    "--skip-git-repo-check",
    "--ephemeral",
    "--color",
    "never",
  ] as const;
}

/**
 * Num argumento, é trocado pelo pedido inteiro e o stdin fica vazio. Serve para CLIs
 * que não leem o pedido do stdin (ex.: o Antigravity, `agy --print {prompt}`).
 */
export const AI_PROMPT_PLACEHOLDER = "{prompt}";

/** Claude Code em modo não interativo: lê o stdin, sem ferramentas e sem gravar sessão. */
export function claudeArgs(model: string, effort: "low" | "medium" | "high") {
  return [
    "-p",
    "--model",
    model,
    "--effort",
    effort,
    "--tools",
    "",
    "--no-session-persistence",
    "--output-format",
    "text",
  ] as const;
}

/**
 * Gemini pelo Antigravity CLI (`agy`): o Gemini CLI antigo não aceita mais contas
 * pessoais. O `agy` não lê o stdin, então o pedido vai no argumento. Sem `--mode plan`:
 * nele os modelos grandes escrevem um plano em arquivo em vez de responder.
 */
export function antigravityArgs(model: string) {
  return [
    "--model",
    model,
    "--sandbox",
    "--print",
    AI_PROMPT_PLACEHOLDER,
  ] as const;
}

export type AiProvider = "codex" | "claude" | "gemini";

/** Programa de cada provedor e a página oficial que ensina a instalar e entrar na conta. */
export const AI_PROVIDERS: Record<
  AiProvider,
  { command: string; name: string; installUrl: string }
> = {
  claude: {
    command: "claude",
    name: "Claude Code",
    installUrl: "https://code.claude.com/docs/en/setup",
  },
  gemini: {
    command: "agy",
    name: "Antigravity (Gemini)",
    installUrl: "https://antigravity.google",
  },
  codex: {
    command: "codex",
    name: "Codex CLI",
    installUrl: "https://developers.openai.com/codex/cli",
  },
};

/** Provedor de um comando, pelo nome do executável (aceita caminho e extensão). */
export function aiProviderOf(command: string): AiProvider | undefined {
  const name = command
    .trim()
    .split(/[\\/]/)
    .pop()
    ?.replace(/\.(exe|cmd|bat|ps1)$/i, "")
    .toLowerCase();
  return (Object.keys(AI_PROVIDERS) as AiProvider[]).find(
    (id) => AI_PROVIDERS[id].command === name,
  );
}

export interface AiModelPreset {
  id: string;
  provider: AiProvider;
  /** Rápido, equilibrado ou detalhado: rótulo da opção na tela. */
  tier: "fast" | "balanced" | "deep";
  model: string;
  command: string;
  args: readonly string[];
  timeoutSeconds: number;
}

function preset(
  provider: AiProvider,
  tier: AiModelPreset["tier"],
  model: string,
  args: readonly string[],
  timeoutSeconds: number,
): AiModelPreset {
  const { command } = AI_PROVIDERS[provider];
  return {
    id: `${provider}-${tier}`,
    provider,
    tier,
    model,
    command,
    args,
    timeoutSeconds,
  };
}

export const AI_MODEL_PRESETS: readonly AiModelPreset[] = [
  preset("claude", "fast", "haiku", claudeArgs("haiku", "low"), 90),
  preset("claude", "balanced", "sonnet", claudeArgs("sonnet", "medium"), 120),
  preset("claude", "deep", "opus", claudeArgs("opus", "high"), 240),
  preset(
    "gemini",
    "fast",
    "gemini-4-hydrogen-low",
    antigravityArgs("gemini-4-hydrogen-low"),
    90,
  ),
  preset(
    "gemini",
    "balanced",
    "gemini-helium-medium",
    antigravityArgs("gemini-helium-medium"),
    120,
  ),
  preset(
    "gemini",
    "deep",
    "gemini-4-carbon-high",
    antigravityArgs("gemini-4-carbon-high"),
    240,
  ),
  preset(
    "codex",
    "fast",
    "gpt-6.1-terra",
    codexArgs("gpt-6.1-terra", "low"),
    90,
  ),
  preset(
    "codex",
    "balanced",
    "gpt-6.2-sol",
    codexArgs("gpt-6.2-sol", "medium"),
    120,
  ),
  preset(
    "codex",
    "deep",
    "gpt-6.3-astra",
    codexArgs("gpt-6.3-astra", "high"),
    240,
  ),
];

export const DEFAULT_AI_ARGS = codexArgs("gpt-6.2-sol", "medium");

export function defaultAddonSettings(): AddonSettings {
  return {
    ai: {
      enabled: false,
      // Padrão: Codex CLI em modo não interativo (lê o pedido no stdin), só leitura e
      // sem gravar a sessão. O usuário troca por outro programa nas configurações.
      command: "codex",
      args: [...DEFAULT_AI_ARGS],
      timeoutSeconds: 120,
      translateNotes: false,
    },
    buildChecker: { pobFolder: "", gameBuildPlansFolder: "", template: "" },
    priceCheck: {
      showNinjaPrice: true,
      showRareEstimate: true,
      showUniqueRank: true,
      showModTiers: true,
      showPotential: true,
      showSideViews: true,
      travelToHideout: false,
      funReactions: true,
      compact: false,
    },
    trade: { userAgentContact: "" },
    guides: { savedSearches: {} },
    gameSearch: { hotkeysEnabled: true, saved: [] },
    lookup: { hotkey: null },
    craftLog: { hotkey: "Alt + R" },
    priceOnly: { hotkey: "Ctrl + T" },
    hideWidgets: { hotkey: null },
    xpEdit: { hotkey: "Ctrl + B" },
    tourSeen: false,
    welcomeSeen: false,
    firstSteps: false,
    appLanguage: null,
    autoGameLanguage: true,
    englishNames: { items: false, skills: false },
    autoGameData: true,
    autoUpdate: false,
    startWithWindows: false,
    wornItem: { hotkey: null },
    buildSearch: { hotkey: null },
    layout: {
      dock: true,
      dockSide: "right",
      dockFill: true,
      dockWidth: 36,
      dockPos: null,
      pauseGame: false,
    },
    appearance: {
      skin: DEFAULT_SKIN_ID,
      ornateFrames: true,
      textureOpacity: 14,
      fadeMs: 150,
      edgePadding: 10,
      pieces: readPieces(null),
    },
  };
}

/**
 * Lê as configurações salvas. Nunca falha: cada campo inválido ou ausente volta
 * ao padrão, para que uma config antiga ou editada à mão não trave o app.
 */
export function readAddonSettings(raw: unknown): AddonSettings {
  const defaults = defaultAddonSettings();
  const root = asRecord(raw);
  const ai = asRecord(root.ai);
  const buildChecker = asRecord(root.buildChecker);
  const priceCheck = asRecord(root.priceCheck);
  const trade = asRecord(root.trade);
  const guides = asRecord(root.guides);
  const gameSearch = asRecord(root.gameSearch);
  const lookup = asRecord(root.lookup);
  const craftLog = asRecord(root.craftLog);
  const priceOnly = asRecord(root.priceOnly);
  const hideWidgets = asRecord(root.hideWidgets);
  const xpEdit = asRecord(root.xpEdit);
  const wornItem = asRecord(root.wornItem);
  const buildSearch = asRecord(root.buildSearch);
  const layout = asRecord(root.layout);
  const appearance = asRecord(root.appearance);

  return {
    ai: {
      enabled: bool(ai.enabled, defaults.ai.enabled),
      command: str(ai.command, defaults.ai.command),
      args: Array.isArray(ai.args)
        ? ai.args.filter((arg): arg is string => typeof arg === "string")
        : defaults.ai.args,
      timeoutSeconds: clampInt(
        ai.timeoutSeconds,
        AI_TIMEOUT_LIMITS.min,
        AI_TIMEOUT_LIMITS.max,
        defaults.ai.timeoutSeconds,
      ),
      translateNotes: bool(ai.translateNotes, defaults.ai.translateNotes),
    },
    buildChecker: {
      pobFolder: str(buildChecker.pobFolder, defaults.buildChecker.pobFolder),
      gameBuildPlansFolder: str(
        buildChecker.gameBuildPlansFolder,
        defaults.buildChecker.gameBuildPlansFolder,
      ),
      template: str(buildChecker.template, defaults.buildChecker.template),
    },
    priceCheck: {
      showNinjaPrice: bool(
        priceCheck.showNinjaPrice,
        defaults.priceCheck.showNinjaPrice,
      ),
      showRareEstimate: bool(
        priceCheck.showRareEstimate,
        defaults.priceCheck.showRareEstimate,
      ),
      showUniqueRank: bool(
        priceCheck.showUniqueRank,
        defaults.priceCheck.showUniqueRank,
      ),
      showModTiers: bool(
        priceCheck.showModTiers,
        defaults.priceCheck.showModTiers,
      ),
      showPotential: bool(
        priceCheck.showPotential,
        defaults.priceCheck.showPotential,
      ),
      showSideViews: bool(
        priceCheck.showSideViews,
        defaults.priceCheck.showSideViews,
      ),
      travelToHideout: bool(
        priceCheck.travelToHideout,
        defaults.priceCheck.travelToHideout,
      ),
      funReactions: bool(
        priceCheck.funReactions,
        defaults.priceCheck.funReactions,
      ),
      compact: bool(priceCheck.compact, defaults.priceCheck.compact),
    },
    trade: {
      userAgentContact: str(
        trade.userAgentContact,
        defaults.trade.userAgentContact,
      ),
    },
    guides: { savedSearches: readSavedSearches(guides.savedSearches) },
    gameSearch: {
      hotkeysEnabled: bool(gameSearch.hotkeysEnabled, true),
      saved: readGameSearches(gameSearch.saved),
    },
    lookup: {
      hotkey:
        typeof lookup.hotkey === "string" && lookup.hotkey.trim()
          ? lookup.hotkey
          : null,
    },
    priceOnly: {
      hotkey:
        typeof priceOnly.hotkey === "string" && priceOnly.hotkey.trim()
          ? priceOnly.hotkey
          : priceOnly.hotkey === undefined
            ? defaults.priceOnly.hotkey
            : null,
    },
    craftLog: {
      hotkey:
        typeof craftLog.hotkey === "string" && craftLog.hotkey.trim()
          ? craftLog.hotkey
          : craftLog.hotkey === undefined
            ? defaults.craftLog.hotkey // só abre pela tecla: sem ela, sumiria
            : null,
    },
    tourSeen: bool(root.tourSeen, defaults.tourSeen),
    welcomeSeen: bool(
      root.welcomeSeen,
      bool(root.tourSeen, defaults.welcomeSeen),
    ),
    firstSteps: bool(root.firstSteps, defaults.firstSteps),
    appLanguage:
      root.appLanguage === "pt" || root.appLanguage === "en"
        ? root.appLanguage
        : null,
    autoGameLanguage: bool(root.autoGameLanguage, defaults.autoGameLanguage),
    englishNames: {
      items: bool(
        asRecord(root.englishNames).items,
        defaults.englishNames.items,
      ),
      skills: bool(
        asRecord(root.englishNames).skills,
        defaults.englishNames.skills,
      ),
    },
    autoGameData: bool(root.autoGameData, defaults.autoGameData),
    autoUpdate: bool(root.autoUpdate, defaults.autoUpdate),
    startWithWindows: bool(root.startWithWindows, defaults.startWithWindows),
    hideWidgets: {
      hotkey:
        typeof hideWidgets.hotkey === "string" && hideWidgets.hotkey.trim()
          ? hideWidgets.hotkey
          : null,
    },
    xpEdit: {
      hotkey:
        typeof xpEdit.hotkey === "string" && xpEdit.hotkey.trim()
          ? xpEdit.hotkey
          : xpEdit.hotkey === undefined
            ? defaults.xpEdit.hotkey
            : null,
    },
    buildSearch: {
      hotkey:
        typeof buildSearch.hotkey === "string" && buildSearch.hotkey.trim()
          ? buildSearch.hotkey
          : null,
    },
    wornItem: {
      hotkey:
        typeof wornItem.hotkey === "string" && wornItem.hotkey.trim()
          ? wornItem.hotkey
          : null,
    },
    layout: {
      dock: bool(layout.dock, defaults.layout.dock),
      dockSide: layout.dockSide === "left" ? "left" : "right",
      dockFill: bool(layout.dockFill, defaults.layout.dockFill),
      dockWidth: clampInt(
        layout.dockWidth,
        DOCK_WIDTH_LIMITS.min,
        DOCK_WIDTH_LIMITS.max,
        defaults.layout.dockWidth,
      ),
      dockPos: readDockPos(layout.dockPos),
      pauseGame: bool(layout.pauseGame, defaults.layout.pauseGame),
    },
    appearance: {
      skin: isSkinId(appearance.skin)
        ? appearance.skin
        : defaults.appearance.skin,
      ornateFrames: bool(
        appearance.ornateFrames,
        defaults.appearance.ornateFrames,
      ),
      textureOpacity: clampInt(
        appearance.textureOpacity,
        TEXTURE_OPACITY_LIMITS.min,
        TEXTURE_OPACITY_LIMITS.max,
        defaults.appearance.textureOpacity,
      ),
      fadeMs: clampInt(
        appearance.fadeMs,
        FADE_LIMITS.min,
        FADE_LIMITS.max,
        defaults.appearance.fadeMs,
      ),
      edgePadding: clampInt(
        appearance.edgePadding,
        EDGE_PADDING_LIMITS.min,
        EDGE_PADDING_LIMITS.max,
        defaults.appearance.edgePadding,
      ),
      pieces: readPieces(appearance.pieces),
    },
  };
}

/**
 * Divide a linha de argumentos digitada pelo usuário. Aspas duplas agrupam
 * (`--model "x y"` → `["--model", "x y"]`); não há escapes nem variáveis.
 */
export function splitArgs(line: string): string[] {
  const out: string[] = [];
  const pattern = /"([^"]*)"|(\S+)/g;

  for (const match of line.matchAll(pattern)) {
    out.push(match[1] ?? match[2]);
  }

  return out;
}

/** Inverso de `splitArgs`, para mostrar os argumentos salvos num campo de texto. */
export function joinArgs(args: string[]): string {
  return args
    .map((arg) => (arg === "" || /\s/.test(arg) ? `"${arg}"` : arg))
    .join(" ");
}

/** Só ids simples de guia e textos não vazios, sem repetir, dentro dos limites. */
function readSavedSearches(raw: unknown): Record<string, string[]> {
  const out: Record<string, string[]> = {};

  for (const [guide, list] of Object.entries(asRecord(raw))) {
    if (!/^[a-z][a-z0-9-]*$/.test(guide) || !Array.isArray(list)) {
      continue;
    }

    const seen = new Set<string>();
    const queries: string[] = [];

    for (const item of list) {
      if (typeof item !== "string") {
        continue;
      }

      const query = item.trim().slice(0, SAVED_SEARCH_LIMITS.length);

      if (!query || seen.has(query)) {
        continue;
      }

      seen.add(query);
      queries.push(query);
    }

    if (queries.length) {
      out[guide] = queries.slice(0, SAVED_SEARCH_LIMITS.perGuide);
    }
  }

  return out;
}

/** Nome e texto não vazios, cortados nos limites; nome repetido fica o primeiro. */
function readGameSearches(raw: unknown): SavedGameSearch[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  const out: SavedGameSearch[] = [];
  const names = new Set<string>();

  for (const item of raw) {
    const entry = asRecord(item);
    const name = str(entry.name, "").trim().slice(0, GAME_SEARCH_LIMITS.name);
    const text = str(entry.text, "").trim().slice(0, GAME_SEARCH_LIMITS.text);

    if (!name || !text || names.has(name)) {
      continue;
    }

    names.add(name);
    const hotkey =
      typeof entry.hotkey === "string" && entry.hotkey.trim()
        ? entry.hotkey.trim()
        : null;
    const saved: SavedGameSearch = { name, text, hotkey };
    const terms = readBuilderTerms(entry.terms);

    if (terms.length) {
      saved.terms = terms;
    }

    const place = GAME_SEARCH_PLACES.find((id) => id === entry.place);

    if (place) {
      saved.place = place;
    }

    out.push(saved);

    if (out.length >= GAME_SEARCH_LIMITS.saved) {
      break;
    }
  }

  return out;
}

const TERM_KINDS = new Set(["text", "regex", "stat"]);
const TERM_ROLES = new Set(["all", "any", "none"]);

/** Termos com tipo e papel conhecidos e valor não vazio; mínimo só em `stat`. */
export function readBuilderTerms(raw: unknown): BuilderTerm[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  const out: BuilderTerm[] = [];

  for (const item of raw) {
    const entry = asRecord(item);
    const kind = str(entry.kind, "");
    const role = str(entry.role, "");
    const value = str(entry.value, "").slice(0, GAME_SEARCH_LIMITS.value);

    if (!TERM_KINDS.has(kind) || !TERM_ROLES.has(role) || !value.trim()) {
      continue;
    }

    const term: BuilderTerm = {
      kind: kind as BuilderTerm["kind"],
      role: role as BuilderTerm["role"],
      value,
    };

    if (
      kind === "stat" &&
      typeof entry.min === "number" &&
      Number.isFinite(entry.min) &&
      entry.min >= 0
    ) {
      term.min = Math.floor(entry.min);
    }

    out.push(term);

    if (out.length >= GAME_SEARCH_LIMITS.terms) {
      break;
    }
  }

  return out;
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

/** Posição do painel solto; qualquer coisa fora de 0..100 volta a prender na lateral. */
function readDockPos(raw: unknown): LayoutSettings["dockPos"] {
  const pos = asRecord(raw);
  const inRange = (value: unknown): value is number =>
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 100;
  return inRange(pos.x) && inRange(pos.y) ? { x: pos.x, y: pos.y } : null;
}

function bool(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function str(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

function clampInt(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fallback;
  }

  return Math.min(max, Math.max(min, Math.round(value)));
}
