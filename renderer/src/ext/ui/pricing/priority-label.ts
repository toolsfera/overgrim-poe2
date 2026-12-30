import { translateStatLine } from "../../adapters/ee2-data/crafting-text";
import { pseudoKind } from "../../core/build-plan/slot-priorities";
import type { StatPriority } from "../../core/build-plan/stat-priority";
import { useExtI18n } from "../i18n";

/** Texto de uma linha da "Stat Priority" do guia no idioma do app. */
export function usePriorityLabel() {
  const { t } = useExtI18n();
  return (priority: StatPriority): string => {
    const pseudo = pseudoKind(priority);

    if (pseudo) {
      return t(`quality.pseudo.${pseudo}`);
    }

    // Traduz com um número marcador e devolve o "#" no lugar dele.
    const local = translateStatLine(
      priority.text
        .replace(/^pseudo\s+/i, "")
        .replace(/\s*\(local\)$/i, "")
        .replace(/#/g, "999"),
    );
    return local ? local.replace(/999/g, "#") : priority.text;
  };
}

const FLAT_DAMAGE_PT = /^Adiciona\s+#\s+a\s+#\s+(?:de\s+)?(.+)$/i;
const FLAT_DAMAGE_EN = /^Adds\s+#\s+to\s+#\s+(.+)$/i;

/** O mod sem o número a preencher: "# de vida máxima" vira "Vida máxima". */
export function plainPriority(label: string): string {
  const trimmed = label.trim();
  const flatPt = FLAT_DAMAGE_PT.exec(trimmed);

  if (flatPt) {
    const rest = flatPt[1].trim();
    return `${rest.charAt(0).toUpperCase()}${rest.slice(1)} (fixo)`;
  }

  const flatEn = FLAT_DAMAGE_EN.exec(trimmed);

  if (flatEn) {
    return `Flat ${flatEn[1].trim()}`;
  }

  const text = trimmed
    .replace(/\s+(?:de\s+)?#\s+(?:a|to)\s+#(?:\s+(?:de|to))?\s+/gi, " ")
    .replace(
      /^\+?(?:#|\(?[\d.,]+(?:-[\d.,]+)?\)?)%?\s+(?:(?:de|do|da|à|ao|a|to)\s+)?/i,
      "",
    )
    .replace(/\s+(?:em|by)\s+\+?(?:#|\(?[\d.,]+(?:-[\d.,]+)?\)?)%?$/i, "")
    .replace(/\s*\+?#%?\s+(?:(?:de|do|da|à|ao|a)\s+)?/g, " ")
    .replace(/\s*#%\s*/g, " ")
    .replace(/\s*#\s*/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();

  if (!text) {
    return "";
  }

  return text.charAt(0).toUpperCase() + text.slice(1);
}

export type CompareUnit = "%" | "%/s" | "/s" | "level" | "";

export function priorityUnit(priority: StatPriority): CompareUnit {
  const tpl = priority.template;
  const pct = /#%/.test(tpl);
  const perSec = /per second/i.test(tpl);

  if (pct && perSec) {
    return "%/s";
  }

  if (pct) {
    return "%";
  }

  if (perSec) {
    return "/s";
  }

  if (/\blevel of\b/i.test(tpl)) {
    return "level";
  }

  return "";
}

export function formatCompareValue(
  value: number,
  hasStat: boolean,
  unit: CompareUnit,
  num: (value: number) => string,
  presentLabel: string,
): string {
  if (!value) {
    return hasStat ? presentLabel : "—";
  }

  if (unit === "level") {
    return value > 0 ? `+${num(value)}` : num(value);
  }

  return `${num(value)}${unit}`;
}

export function formatCompareDelta(
  diff: number,
  unit: CompareUnit,
  num: (value: number) => string,
): string {
  if (!diff) {
    return "";
  }

  const sign = diff > 0 ? "+" : "";

  if (unit === "level") {
    return `${sign}${num(diff)}`;
  }

  return `${sign}${num(diff)}${unit}`;
}
