import type { Severity, UserModOverride, WaystonePreset } from "./types";

/** Escolhas do usuário para o waystone, guardadas na config do EE2. */
export interface WaystoneSettings {
  /** `null` = nenhum preset de dano (só o base). */
  damagePresetId: string | null;
  defensePresetId: string | null;
  overrides: UserModOverride[];
}

export const DEFAULT_WAYSTONE_SETTINGS: WaystoneSettings = {
  damagePresetId: null,
  defensePresetId: null,
  overrides: [],
};

/**
 * Lê as configurações salvas. Nunca falha: um valor inválido (config antiga,
 * edição manual errada) volta ao padrão, campo a campo, para não travar o widget.
 */
export function readWaystoneSettings(raw: unknown): WaystoneSettings {
  if (typeof raw !== "object" || raw === null) {
    return { ...DEFAULT_WAYSTONE_SETTINGS, overrides: [] };
  }

  const obj = raw as Record<string, unknown>;
  return {
    damagePresetId: stringOrNull(obj.damagePresetId),
    defensePresetId: stringOrNull(obj.defensePresetId),
    overrides: Array.isArray(obj.overrides)
      ? obj.overrides.filter(isValidOverride)
      : [],
  };
}

/** Presets ativos: o base (sempre) e os escolhidos que existirem. */
export function selectActivePresets(
  all: WaystonePreset[],
  settings: WaystoneSettings,
): WaystonePreset[] {
  const chosen = new Set([settings.damagePresetId, settings.defensePresetId]);
  return all.filter(
    (preset) => preset.axis === "base" || chosen.has(preset.id),
  );
}

function stringOrNull(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function isValidOverride(value: unknown): value is UserModOverride {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const obj = value as Record<string, unknown>;
  const severities: unknown[] = [1, 2, 3] satisfies Severity[];
  return (
    typeof obj.statRef === "string" &&
    ["deadly", "warning", "ignore"].includes(obj.decision as string) &&
    (obj.severity === undefined || severities.includes(obj.severity))
  );
}

/** Escolha no editor de overrides: `preset` remove o override e volta ao que os presets dizem. */
export type OverrideChoice = UserModOverride["decision"] | "preset";

/**
 * Devolve a lista de overrides com a escolha aplicada ao stat (sem mutar a original).
 * A severidade só vale para `warning`; nas outras decisões ela é descartada.
 */
export function applyOverrideChoice(
  overrides: UserModOverride[],
  statRef: string,
  choice: OverrideChoice,
  severity?: Severity,
): UserModOverride[] {
  const rest = overrides.filter((override) => override.statRef !== statRef);

  if (choice === "preset") {
    return rest;
  }

  const next: UserModOverride = { statRef, decision: choice };

  if (choice === "warning" && severity !== undefined) {
    next.severity = severity;
  }

  return [...rest, next];
}
