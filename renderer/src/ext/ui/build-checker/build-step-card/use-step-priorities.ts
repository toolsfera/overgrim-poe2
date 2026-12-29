import { computed } from "vue";
import { itemIcon, uniqueIcon } from "../../../adapters/ee2-data/crafting-text";
import type { BuildAnalysis } from "../../../core/build-checker/analyze-build";
import type { DefenceRow } from "../../../core/build-checker/gear-report";
import type { EquipmentSlot } from "../../../core/build-checker/types";
import { useExtI18n } from "../../i18n";
import type { IconName } from "../../icons/icons";
import { selectedBuild } from "../selected-build";

export interface UrgentGearRow {
  id: string;
  slotName: string;
  itemName: string;
  tag: string;
  tone: "bad" | "low";
  icon: IconName;
  image?: string;
}

export interface PriorityPill {
  id: string;
  name: string;
  value: string;
  tone: "bad" | "low";
  icon?: IconName;
  image?: string;
}

const DEFENCE_ICONS: Record<DefenceRow["id"], IconName> = {
  pool: "life",
  fire: "fire",
  cold: "cold",
  lightning: "lightning",
  chaos: "chaos",
  spirit: "spirit",
};

const SLOT_ICONS: Record<EquipmentSlot, IconName> = {
  weapon1: "weapon",
  weapon2: "offhand",
  helmet: "helmet",
  body: "body",
  gloves: "gloves",
  boots: "boots",
  amulet: "amulet",
  ring1: "ring",
  ring2: "ring",
  belt: "belt",
};

const GEAR_BY_KIND: Record<
  string,
  { key: "empty" | "unique" | "old"; tone: "bad" | "low" }
> = {
  "slot-empty": { key: "empty", tone: "bad" },
  "plan-unique-missing": { key: "unique", tone: "bad" },
  "leveling-item": { key: "old", tone: "low" },
};

/** Defesas abaixo do alvo, as ruins primeiro. */
function failingDefencesOf(analysis: BuildAnalysis): DefenceRow[] {
  return [...analysis.defences]
    .filter((d) => d.state !== "ok")
    .sort(
      (a, b) => (a.state === "bad" ? -1 : 1) - (b.state === "bad" ? -1 : 1),
    );
}

/** O que a build do PoB diz para trocar antes: defesas abaixo do alvo e peças vazias ou antigas. */
export function useStepPriorities() {
  const { t } = useExtI18n();

  const failingDefenceRows = computed<DefenceRow[]>(() => {
    const analysis = selectedBuild.value;
    return analysis ? failingDefencesOf(analysis) : [];
  });

  /** Um aviso de peça por lugar, na ordem em que a análise os achou. */
  function gearRows(analysis: BuildAnalysis): UrgentGearRow[] {
    const rows: UrgentGearRow[] = [];
    const seenSlots = new Set<string>();
    for (const f of analysis.findings) {
      if (!f.slot || seenSlots.has(f.slot)) continue;
      const spec = GEAR_BY_KIND[f.kind];
      if (!spec) continue;
      seenSlots.add(f.slot);
      const equipped = analysis.character.items.find(
        (item) => item.slot === f.slot,
      );
      const isUnique = equipped?.rarity === "unique";
      const ref = isUnique
        ? (equipped?.name ?? equipped?.baseType ?? "")
        : (equipped?.baseType ?? "");
      const art = ref
        ? isUnique
          ? uniqueIcon(ref)
          : itemIcon(ref)
        : undefined;
      rows.push({
        id: `gear-${f.slot}-${f.kind}`,
        slotName: t(`build_checker.slot.${f.slot}`),
        itemName: equipped?.name || equipped?.baseType || "",
        tag: t(`build_step.gear_tag.${spec.key}`),
        icon: SLOT_ICONS[f.slot],
        image: art,
        tone: spec.tone,
      });
    }
    return rows;
  }

  const urgentGearRows = computed<UrgentGearRow[]>(() => {
    const analysis = selectedBuild.value;
    return analysis ? gearRows(analysis) : [];
  });

  /** As quatro pílulas da faixa: até duas defesas e, no que sobrar, peças. */
  const buildPriorities = computed<PriorityPill[]>(() => {
    const analysis = selectedBuild.value;
    if (!analysis) return [];
    const items: PriorityPill[] = [];

    for (const d of failingDefencesOf(analysis).slice(0, 2)) {
      const name = t(`build_step.defence_short.${d.id}`);
      let value = "";
      if (d.id === "spirit") {
        value = t("build_step.spirit_free", { value: d.value });
      } else if (d.id === "pool") {
        value =
          d.target !== undefined ? `${d.value}/${d.target}` : `${d.value}`;
      } else {
        value =
          d.target !== undefined ? `${d.value}%/${d.target}%` : `${d.value}%`;
      }
      items.push({
        id: `def-${d.id}`,
        name,
        value,
        icon: DEFENCE_ICONS[d.id],
        tone: d.state === "bad" ? "bad" : "low",
      });
    }

    for (const gear of gearRows(analysis)) {
      items.push({
        id: gear.id,
        name: gear.slotName,
        value: gear.tag,
        icon: gear.icon,
        image: gear.image,
        tone: gear.tone,
      });
      if (items.length >= 4) break;
    }

    return items.slice(0, 4);
  });

  return { failingDefenceRows, urgentGearRows, buildPriorities };
}
