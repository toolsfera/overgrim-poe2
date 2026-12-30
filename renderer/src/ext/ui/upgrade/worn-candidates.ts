import { computed, shallowRef } from "vue";
import { wornDiagnosis } from "../../core/crafting/worn-diagnosis";
import {
  gearReport,
  type GearState,
} from "../../core/build-checker/gear-report";
import type { EquipmentSlot } from "../../core/build-checker/types";
import type { ModTierData } from "../../core/crafting/mod-tiers";
import { statTemplate } from "../../core/build-plan/slot-priorities";
import { tierModText } from "../../adapters/ee2-data/crafting-text";
import {
  localBaseName,
  localUniqueName,
} from "../../adapters/ee2-data/known-uniques";
import { essenceSlotOf } from "../../adapters/ee2-item/diagnosis-input";
import {
  categoryOfBase,
  salvageClass,
} from "../../adapters/ee2-item/item-slot";
import { loadModTiers } from "../../adapters/ext-data/load-crafting-data";
import { selectedBuild } from "../build-checker/selected-build";
import { useBases, useWornPieces } from "../reference/use-worn-bases";
import type { UpgradeCandidate } from "./upgrade-candidates";

export interface WornCandidate {
  slot: EquipmentSlot;
  slotName: string;
  icon?: string;
  gear?: GearState;
  itemClass: string;
  /** Ausente no lugar vazio: não há peça para diagnosticar. */
  candidate?: UpgradeCandidate;
}

const tiers = shallowRef<ModTierData>();
let started = false;

/** As peças que a build veste, prontas para o diagnóstico: a Oficina abre com elas. */
export function useWornCandidates() {
  if (!started) {
    started = true;
    loadModTiers()
      .then((result) => {
        if (result.isOk()) {
          tiers.value = result.value;
        }
      })
      .catch(() => undefined);
  }

  const pieces = useWornPieces();
  const { bases } = useBases();
  const label = (text: string) => tierModText(text).text;

  return computed((): WornCandidate[] => {
    const build = selectedBuild.value;
    const data = tiers.value;

    if (!build || !data) {
      return [];
    }

    const states = new Map(
      gearReport(
        build.character,
        bases.value,
        build.slots,
        build.levelingGap,
      ).map((row) => [row.slot, row.gear]),
    );
    return pieces.value.map(
      ({ slot, slotName, icon, item, base, itemClass }) => {
        const category = categoryOfBase(base);
        const unique = item?.rarity === "unique";
        return {
          slot,
          slotName,
          icon,
          itemClass,
          gear: states.get(slot),
          candidate:
            item && category
              ? {
                  id: `worn:${slot}`,
                  name:
                    unique && item.name
                      ? localUniqueName(item.name)
                      : localBaseName(base),
                  base: unique ? localBaseName(base) : undefined,
                  category,
                  level: item.itemLevel ?? null,
                  requires: item.requiredLevel ?? null,
                  mods: (item.mods ?? []).map((text) => ({
                    label: label(text),
                    refs: [statTemplate(text)],
                  })),
                  diagnosis: wornDiagnosis(
                    item,
                    base,
                    data,
                    {
                      slot: essenceSlotOf(category),
                      qualityClass: salvageClass(category),
                    },
                    label,
                  ),
                }
              : undefined,
        };
      },
    );
  });
}
