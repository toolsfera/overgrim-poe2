import { translateStatLine } from "../../adapters/ee2-data/crafting-text";
import { pseudoKind } from "../../core/build-plan/slot-priorities";
import type { StatPriority } from "../../core/build-plan/stat-priority";
import { useExtI18n } from "../i18n";

/** Texto de uma linha da "Stat Priority" do guia no idioma do app. */
export function usePriorityLabel() {
  const { t } = useExtI18n();
  return (priority: StatPriority): string => {
    const pseudo = pseudoKind(priority);
    if (pseudo) return t(`quality.pseudo.${pseudo}`);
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

/** O mod sem o número a preencher: "# de vida máxima" vira "Vida máxima". */
export function plainPriority(label: string): string {
  const text = label
    .replace(
      /^\+?(?:#|\(?[\d.,]+(?:-[\d.,]+)?\)?)%?\s+(?:(?:de|à|ao|a|to)\s+)?/i,
      "",
    )
    .replace(/\s+(?:em|by)\s+\+?(?:#|\(?[\d.,]+(?:-[\d.,]+)?\)?)%?$/i, "")
    .replace(/#/g, "X");
  return text.charAt(0).toUpperCase() + text.slice(1);
}
