import { offerUndo } from "../toast/toast-store";
import { noteFirstStep } from "../welcome/first-steps-store";
import { computed, shallowRef, watch } from "vue";
import { AppConfig } from "../../adapters/ee2/config";
import {
  isValidFilterName,
  type LootFilterSourceResponse,
} from "@ipc/ext/loot-filter";
import {
  fetchFilterSource,
  writeFilter,
} from "../../adapters/host/loot-filter-client";
import { useToolStorage } from "../../adapters/host/tool-storage";
import { applyBuildAdjust } from "../../core/loot-filter/build-adjust";
import { applyBuildGear } from "../../core/loot-filter/build-gear";
import { buildCatalog, catalogTier } from "../../core/loot-filter/catalog";
import { applyCustomSounds } from "../../core/loot-filter/custom-sounds";
import {
  applyCuratedDrops,
  listCuratableDrops,
} from "../../core/loot-filter/curated-drops";
import { applyOverrides, withBaseMove } from "../../core/loot-filter/customize";
import {
  applyMapIcons,
  SUBJECT_SHAPES,
  type MapSubject,
  type MinimapShape,
} from "../../core/loot-filter/map-icons";
import { applyUniformFontSize } from "../../core/loot-filter/font-size";
import {
  DEFAULT_MIN_DIVINE,
  hiddenByFilter,
  protectMarketItems,
  type MarketTargets,
} from "../../core/loot-filter/market-protection";
import { parseFilter } from "../../core/loot-filter/parse-filter";
import { listResaleBases } from "../../core/loot-filter/resale-bases";
import { applyPersonalHighlights } from "../../core/loot-filter/personal-highlights";
import { serializeFilter } from "../../core/loot-filter/serialize";
import { applyStrictness } from "../../core/loot-filter/strictness";
import type {
  BuildFilter,
  FilterBlock,
  FilterDocument,
  CuratedDrop,
  FilterOverrides,
  FilterStyleId,
  HighlightStyleId,
  MarketProtection,
  PersonalHighlights,
  StrictnessLevel,
  TierOverride,
  VisualOverride,
} from "../../core/loot-filter/types";
import { defineExtStore } from "../stores/define-ext-store";

export const DEFAULT_FILTER_NAME = "Overgrim";

const DEFAULT_OVERRIDES: FilterOverrides = {
  version: 1,
  strictness: 2,
  style: "default",
  tiers: {},
  moves: [],
};

interface LoadedSource {
  doc: FilterDocument;
  meta: Omit<LootFilterSourceResponse, "text">;
}

/** Escolhas do usuário, salvas no perfil (`tool-storage`). */
export const overrides = useToolStorage<FilterOverrides>(
  "loot-filter",
  DEFAULT_OVERRIDES,
);
/** Nome do arquivo no jogo, sem `.filter`. */
export const filterName = computed({
  get: () => overrides.value.name ?? DEFAULT_FILTER_NAME,
  set: (name: string) => update({ name }),
});

let autoSaveTimer: ReturnType<typeof setTimeout> | undefined;
const store = defineExtStore("loot-filter", {
  scope: "app",
  state: () => ({
    source: shallowRef<LoadedSource | null>(null),
    loading: shallowRef(false),
    loadError: shallowRef<string | null>(null),
    /** Resultado da última gravação, manual ou automática, para a tela mostrar. */
    saveState: shallowRef<SaveState>({ kind: "idle" }),
  }),
  onReset: () => clearTimeout(autoSaveTimer),
  stored: ["loot-filter"],
});
const { source } = store;
export const { loading, loadError, saveState } = store;

/** Filtro SOFT do estilo, como veio (sem rigor nem ajustes). */
export const sourceDoc = computed(() => source.value?.doc ?? null);

/** Base carregada (estilo, commit e de onde veio). */
export const sourceMeta = computed(() => source.value?.meta ?? null);

function baselineAtStrictness(level: StrictnessLevel): FilterDocument | null {
  const loaded = source.value;

  if (!loaded) {
    return null;
  }

  const currentOverrides = overrides.value;
  const strict = applyStrictness(loaded.doc, level);
  const classes =
    currentOverrides.build?.hideUnused === false
      ? []
      : (currentOverrides.build?.weaponClasses ?? []);
  const built = classes.length ? applyBuildAdjust(strict, classes) : strict;
  const sized =
    currentOverrides.uniformFont === false
      ? built
      : applyUniformFontSize(built);
  // Antes dos ajustes à mão: a forma escolhida num tier vale mais que a do assunto.
  return currentOverrides.mapIcons
    ? applyMapIcons(sized, currentOverrides.mapShapes)
    : sized;
}

/** Filtro com rigor e build aplicados, antes dos ajustes manuais (referência da aba Personalizar). */
export const baseline = computed(() =>
  baselineAtStrictness(overrides.value.strictness),
);

/** Avalia outro rigor com o estilo e os ajustes atuais, sem selecionar esse nível. */
export function documentAtStrictness(
  level: StrictnessLevel,
): FilterDocument | null {
  const base = baselineAtStrictness(level);

  if (!base) {
    return null;
  }

  const settings = overrides.value;
  return applyHighlights(applyOverrides(base, settings).doc);
}

/** Itens que este rigor esconderia, com os ajustes atuais e sem a proteção. */
export function hiddenItemsAt(level: StrictnessLevel, targets: MarketTargets) {
  const base = baselineAtStrictness(level);
  return hiddenByFilter(
    base ? applyOverrides(base, overrides.value).doc : undefined,
    targets,
  );
}

function applyHighlights(doc: FilterDocument): FilterDocument {
  const settings = overrides.value;
  const personal = applyPersonalHighlights(
    applyCuratedDrops(doc, settings.curatedDrops, settings.highlightStyles),
    settings.personalHighlights,
    settings.highlightStyles,
  );
  const original = sourceDoc.value;

  if (!original) {
    return personal;
  }

  const { build, tiers } = settings;
  const geared = applyBuildGear(personal, original, build, tiers);
  // Um tier que o usuário escondeu em Personalizar vale mais que a build.
  const built = build?.showUniques
    ? protectMarketItems(
        geared,
        original,
        { bases: build.uniques },
        (block) => tiers[block.key]?.visible === false,
      )
    : geared;
  const market = settings.marketProtection;
  return market && market.league === AppConfig()?.leagueId
    ? protectMarketItems(built, original, market)
    : built;
}

const customized = computed(() => {
  const base = baseline.value;

  if (!base) {
    return null;
  }

  return applyOverrides(base, overrides.value);
});

export const curatableDrops = computed(() =>
  customized.value ? listCuratableDrops(customized.value.doc) : [],
);

/** Bases com valor de venda que o filtro já destaca sozinho, neste rigor. */
export const resaleBases = computed(() =>
  customized.value ? listResaleBases(customized.value.doc) : [],
);

/** Filtro final, com os destaques pessoais, e as chaves que sumiram da base. */
export const generated = computed(() => {
  const result = customized.value;
  return (
    result && {
      ...result,
      doc: applyHighlights(result.doc),
    }
  );
});

export const catalog = computed(() =>
  customized.value ? buildCatalog(customized.value.doc) : [],
);

/** Texto do `.filter` final, com o crédito ao NeverSink no topo. */
export const generatedText = computed(() => {
  const result = generated.value;
  const meta = source.value?.meta;

  if (!result || !meta) {
    return "";
  }

  const doc =
    overrides.value.customSounds === false
      ? result.doc
      : applyCustomSounds(result.doc);
  return creditHeader(meta.sha) + serializeFilter(doc);
});

function creditHeader(sha: string | null): string {
  return [
    "# Generated by Overgrim from NeverSink's PoE2 loot filter (MIT License).",
    "# Original filter: https://github.com/NeverSinkDev/NeverSink-Filter-for-PoE2",
    `# Base commit: ${sha ?? "bundled copy"}`,
    "",
    "",
  ].join("\n");
}

/** Carrega a base do estilo salvo (ou do pedido). Sem rede, o main cai no cache ou na cópia embutida. */
export async function loadSource(style = overrides.value.style) {
  loading.value = true;
  loadError.value = null;
  const result = await fetchFilterSource(style);
  loading.value = false;

  if (result.isErr()) {
    loadError.value = result.error.code;
    return;
  }

  const { text, ...meta } = result.value;
  source.value = { doc: parseFilter(text), meta };
}

function update(patch: Partial<FilterOverrides>) {
  overrides.value = { ...overrides.value, ...patch };
}

export function setStrictness(level: StrictnessLevel) {
  update({ strictness: level });
}

export async function setStyle(style: FilterStyleId) {
  update({ style });
  await loadSource(style);
}

export function setTierOverride(key: string, patch: TierOverride) {
  const current = overrides.value.tiers[key] ?? {};
  const next: TierOverride = {
    ...current,
    ...patch,
    visuals:
      patch.visuals === undefined
        ? current.visuals
        : { ...current.visuals, ...patch.visuals },
  };
  update({ tiers: { ...overrides.value.tiers, [key]: next } });
}

/** Mostra ou esconde várias regras de uma vez; devolve os ajustes de antes, para desfazer. */
export function setTiersVisible(keys: readonly string[], visible: boolean) {
  const before = overrides.value.tiers;
  update({
    tiers: {
      ...before,
      ...Object.fromEntries(
        keys.map((key) => [key, { ...before[key], visible }]),
      ),
    },
  });
  return before;
}
export function setTiersOverrides(tiers: Record<string, TierOverride>) {
  update({ tiers });
}

/** O visual sem um campo; vazio vira `undefined`, para não guardar um ajuste que não muda nada. */
function withoutField(
  visuals: VisualOverride | undefined,
  field: keyof VisualOverride,
): VisualOverride | undefined {
  const rest = Object.entries(visuals ?? {}).filter(([key]) => key !== field);
  return rest.length ? (Object.fromEntries(rest) as VisualOverride) : undefined;
}

/** Mudança num editor de visual: campos novos, um campo a tirar, ou tudo de volta. */
export type VisualEdit =
  { set: VisualOverride } | { clear: keyof VisualOverride } | "reset";

function editVisuals(
  current: VisualOverride | undefined,
  edit: VisualEdit,
): VisualOverride | undefined {
  if (edit === "reset") {
    return undefined;
  }

  return "set" in edit
    ? { ...current, ...edit.set }
    : withoutField(current, edit.clear);
}

/** Estilo padrão de uma lista de "Meus destaques". */
export function editHighlightStyle(id: HighlightStyleId, edit: VisualEdit) {
  const styles = overrides.value.highlightStyles;
  update({
    highlightStyles: { ...styles, [id]: editVisuals(styles?.[id], edit) },
  });
}

/** Visual de um drop só. */
export function editDropVisuals(baseType: string, edit: VisualEdit) {
  setCuratedDrops(
    (overrides.value.curatedDrops ?? []).map((drop) =>
      drop.baseType === baseType
        ? { ...drop, visuals: editVisuals(drop.visuals, edit) }
        : drop,
    ),
  );
}

/** Visual de uma base destacada só. */
export function editHighlightVisuals(baseType: string, edit: VisualEdit) {
  const settings = overrides.value.personalHighlights;

  if (!settings) {
    return;
  }

  setPersonalHighlights({
    ...settings,
    entries: settings.entries.map((entry) =>
      entry.baseType === baseType
        ? { ...entry, visuals: editVisuals(entry.visuals, edit) }
        : entry,
    ),
  });
}

/** Tira um campo de visual do ajuste do tier (volta ao do filtro). */
export function clearTierVisual(key: string, field: keyof VisualOverride) {
  const current = overrides.value.tiers[key];

  if (!current?.visuals || !(field in current.visuals)) {
    return;
  }

  const visuals = withoutField(current.visuals, field) ?? {};
  update({
    tiers: { ...overrides.value.tiers, [key]: { ...current, visuals } },
  });
}

/** Desfaz o ajuste do tier e as bases que saíram ou entraram nele. */
export function resetTier(key: string) {
  const { tiers: oldTiers, moves } = overrides.value;
  const tiers = Object.fromEntries(
    Object.entries(overrides.value.tiers).filter(([name]) => name !== key),
  );
  update({
    tiers,
    moves: moves.filter((move) => move.to !== key && move.from !== key),
  });
  offerUndo("tier", () => update({ tiers: oldTiers, moves }));
}

/**
 * Move uma base para outro tier. Mover de novo a mesma base só troca o destino;
 * voltar para o tier original desfaz o movimento.
 */
export function moveBase(baseType: string, from: string, to: string) {
  const block = baseline.value?.items.find(
    (item): item is FilterBlock => item.kind === "block" && item.key === from,
  );
  const native = !!block && catalogTier(block).bases.includes(baseType);
  update({
    moves: withBaseMove(overrides.value.moves, { baseType, from, to }, native),
  });
}

/** Muda parte da build do filtro; `undefined` a tira. */
export function setBuildFilter(patch?: Partial<BuildFilter>) {
  update({
    build: patch && { weaponClasses: [], ...overrides.value.build, ...patch },
  });
}

export function setPersonalHighlights(personalHighlights: PersonalHighlights) {
  update({ personalHighlights });
}

export function setCuratedDrops(curatedDrops: CuratedDrop[]) {
  update({ curatedDrops });
}

export function setMarketProtection(marketProtection: MarketProtection) {
  update({ marketProtection });
}

/** Itens caros nunca somem. Ligado por padrão. */
export const marketAlways = computed({
  get: () => !overrides.value.marketOff,
  set: (enabled: boolean) =>
    update({ marketOff: !enabled, marketProtection: undefined }),
});

export const marketMinDivine = computed({
  get: () => overrides.value.marketMinDivine ?? DEFAULT_MIN_DIVINE,
  // Mínimo novo, lista nova: a folga de preço só vale entre atualizações.
  set: (min: number) =>
    update({ marketMinDivine: min, marketProtection: undefined }),
});

export function resetAll() {
  const before = overrides.value;
  const {
    style,
    name,
    autoSave,
    uniformFont,
    customSounds,
    mapIcons,
    mapShapes,
  } = overrides.value;
  overrides.value = {
    ...DEFAULT_OVERRIDES,
    style,
    name,
    autoSave,
    uniformFont,
    customSounds,
    mapIcons,
    mapShapes,
  };
  offerUndo("filter", () => (overrides.value = before));
}

export type SaveState =
  | { kind: "idle" }
  | { kind: "saving"; auto: boolean }
  | { kind: "saved"; path: string; at: Date; auto: boolean }
  | { kind: "blocked"; folder: string; appPath: string }
  | { kind: "error"; code: string };

/** Grava no jogo e atualiza `saveState`. */
export async function saveToGame(auto = false): Promise<void> {
  const name = filterName.value.trim();
  const text = generatedText.value;

  if (!text || !isValidFilterName(name)) {
    return;
  }

  saveState.value = { kind: "saving", auto };
  const result = await writeFilter(name, text);

  if (result.isOk()) {
    noteFirstStep("filter");
    saveState.value = {
      kind: "saved",
      path: result.value.path,
      at: new Date(),
      auto,
    };
  } else if (result.error.code === "blocked") {
    saveState.value = {
      kind: "blocked",
      folder: result.error.folder ?? "Documents/My Games/Path of Exile 2",
      appPath: result.error.appPath ?? "Overgrim",
    };
  } else {
    saveState.value = { kind: "error", code: result.error.code };
  }
}

/** Salvamento automático: ligar já grava a versão atual. */
/** Sons próprios do app no lugar dos do jogo (gravados ao lado do `.filter`). */
export const customSounds = computed({
  get: () => overrides.value.customSounds !== false,
  set: (enabled: boolean) => update({ customSounds: enabled }),
});

/** Fonte uniforme no jogo: 28, e 36 nos itens mais raros. */
export const mapIcons = computed({
  get: () => overrides.value.mapIcons === true,
  set: (enabled: boolean) => update({ mapIcons: enabled }),
});
export const mapShapeOf = (subject: MapSubject): MinimapShape =>
  overrides.value.mapShapes?.[subject] ?? SUBJECT_SHAPES[subject];
/** Escolher a forma que já é a do conjunto apaga o ajuste. */
export function setMapShape(subject: MapSubject, shape: MinimapShape) {
  const shapes = { ...overrides.value.mapShapes, [subject]: shape };

  if (shape === SUBJECT_SHAPES[subject]) {
    Reflect.deleteProperty(shapes, subject);
  }

  update({ mapShapes: Object.keys(shapes).length ? shapes : undefined });
}
export const uniformFont = computed({
  get: () => overrides.value.uniformFont !== false,
  set: (enabled: boolean) => update({ uniformFont: enabled }),
});

export const autoSave = computed({
  get: () => overrides.value.autoSave === true,
  set: (enabled: boolean) => {
    update({ autoSave: enabled });

    if (enabled) {
      saveToGame(true).catch(() => undefined);
    }
  },
});

export const AUTO_SAVE_DELAY_MS = 1000;

// Grava 1 s depois da última mudança. Ignora a primeira carga da base (texto vazio
// antes), para abrir o widget não regravar o arquivo do jogo.
watch(generatedText, (text, previous) => {
  if (!overrides.value.autoSave || !text || !previous || text === previous) {
    return;
  }

  clearTimeout(autoSaveTimer);
  autoSaveTimer = setTimeout(() => {
    saveToGame(true).catch(() => undefined);
  }, AUTO_SAVE_DELAY_MS);
});
