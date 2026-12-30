import { computed, shallowRef, toRaw } from "vue";
import type { Config } from "../../../adapters/ee2/config";
import {
  getAddonSettings,
  setAddonSettings,
} from "../../../adapters/ee2-config/addon-settings";
import {
  getWaystoneSettings,
  setWaystoneSettings,
} from "../../../adapters/ee2-config/waystone-settings";
import type { MapCheckConfig } from "../../../adapters/ee2/map-check";
import { defineExtStore } from "../../stores/define-ext-store";

/**
 * Alterações não salvas da janela de configurações.
 *
 * A janela edita uma cópia da config. Ao abrir, guardamos um retrato dela e um
 * mapa "objeto da cópia -> objeto do retrato", para cada campo comparar o valor
 * atual com o de quando abriu (pontinho laranja) e para saber se há algo a
 * salvar antes de fechar (diálogo).
 */

type Tracking = { clone: Config; snapshotJson: string };

let originals = new WeakMap<object, object>();
const { tracking, pendingChoice } = defineExtStore("unsaved", {
  scope: "session",
  state: () => ({
    tracking: shallowRef<Tracking | null>(null),
    pendingChoice: shallowRef<((choice: UnsavedChoice) => void) | null>(null),
  }),
  onReset: () => {
    originals = new WeakMap();
  },
});

/** Começa (ou recomeça, depois de salvar) a comparar `clone` com o estado atual dele. */
export function startTracking(clone: Config): void {
  const raw = toRaw(clone);
  normalizeExtSettings(raw);
  const snapshot = JSON.parse(JSON.stringify(raw)) as Config;
  originals = new WeakMap();
  mapTree(raw, snapshot);
  tracking.value = { clone, snapshotJson: JSON.stringify(snapshot) };
}

export function stopTracking(): void {
  tracking.value = null;
  originals = new WeakMap();
}

/** Há alguma diferença entre a cópia e o retrato de quando a janela abriu. */
export const hasUnsavedChanges = computed(() => {
  const t = tracking.value;

  if (!t) {
    return false;
  }

  return JSON.stringify(t.clone) !== t.snapshotJson;
});

/**
 * `obj[key]` mudou desde que a janela abriu? `base` é o objeto original a comparar,
 * para quem edita uma cópia própria (ex.: página do addon); sem ele, o original sai
 * do mapa. Objeto que não existia ao abrir (item novo numa lista) conta como mudado.
 */
export function isFieldDirty(
  obj: object | null | undefined,
  key: PropertyKey,
  base?: object | null,
): boolean {
  if (!tracking.value || obj == null) {
    return false;
  }

  const current = (obj as Record<PropertyKey, unknown>)[key];
  const original = base !== undefined ? base : originals.get(toRaw(obj));

  if (original == null) {
    return true;
  }

  return !sameValue(current, (original as Record<PropertyKey, unknown>)[key]);
}

/** Modelo do `_configModelValue` (web/settings/utils.ts) mudou? */
export function isModelDirty(model: unknown): boolean {
  const source = (
    model as {
      extSource?: { obj: object; key: PropertyKey; base?: object | null };
    }
  )?.extSource;
  return source ? isFieldDirty(source.obj, source.key, source.base) : false;
}

/**
 * A lista ganhou, perdeu ou reordenou itens? (Mudança dentro de um item não conta:
 * essa aparece no campo do próprio item.)
 */
export function isListChanged(
  list: readonly unknown[] | null | undefined,
  /** Lista original, quando a página troca o array inteiro (filtrar, arrastar). */
  base?: readonly unknown[] | null,
) {
  if (!tracking.value || list == null) {
    return false;
  }

  const before =
    base !== undefined
      ? base
      : (originals.get(toRaw(list)) as unknown[] | undefined);

  if (!before) {
    return true;
  }

  if (before.length !== list.length) {
    return true;
  }

  return list.some((item, i) =>
    typeof item === "object" && item !== null
      ? originals.get(toRaw(item)) !== before[i]
      : item !== before[i],
  );
}

/** O objeto do retrato que corresponde a `obj` da cópia (ou undefined se é novo). */
export function originalOf<T extends object>(obj: T | null | undefined) {
  if (!tracking.value || obj == null) {
    return undefined;
  }

  return originals.get(toRaw(obj)) as T | undefined;
}

function sameValue(left: unknown, right: unknown): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

/** Percorre cópia e retrato juntos (mesma forma, pois um é JSON do outro). */
function mapTree(live: unknown, snap: unknown): void {
  if (typeof live !== "object" || live === null) {
    return;
  }

  if (typeof snap !== "object" || snap === null) {
    return;
  }

  originals.set(live, snap);

  for (const key of Object.keys(live)) {
    mapTree(
      (live as Record<string, unknown>)[key],
      (snap as Record<string, unknown>)[key],
    );
  }
}

/**
 * As chaves do addon são completadas com os padrões na primeira edição. Fazemos isso
 * antes do retrato, para que mexer e desfazer não pareça uma mudança.
 */
function normalizeExtSettings(config: Config): void {
  setAddonSettings(config, getAddonSettings(config));
  const maps = config.widgets.find(
    (widget) => widget.wmType === "item-check",
  ) as { maps?: MapCheckConfig } | undefined;

  if (maps?.maps) {
    setWaystoneSettings(maps.maps, getWaystoneSettings(maps.maps));
  }
}

// --- Diálogo -------------------------------------------------------------------

export type UnsavedChoice = "save" | "discard" | "back";

export const unsavedDialogOpen = computed(() => pendingChoice.value !== null);

/** Abre o diálogo e espera a escolha. Um pedido novo responde "back" ao anterior. */
export function askUnsavedChoice(): Promise<UnsavedChoice> {
  pendingChoice.value?.("back");
  return new Promise((resolve) => {
    pendingChoice.value = resolve;
  });
}

export function answerUnsaved(choice: UnsavedChoice): void {
  const resolve = pendingChoice.value;
  pendingChoice.value = null;
  resolve?.(choice);
}

/** Cópia nova da config como estava ao abrir (ou no último salvar), para desfazer. */
export function snapshotCopy(): Config | null {
  const t = tracking.value;
  return t ? (JSON.parse(t.snapshotJson) as Config) : null;
}
