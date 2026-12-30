import { computed, ref } from "vue";
import { baseOf } from "../../core/build-checker/guide-hints";
import {
  EQUIPMENT_SLOTS,
  type EquipmentSlot,
  type SnapshotItem,
} from "../../core/build-checker/types";
import type { BaseItem } from "../../core/reference/bases";
import { itemIcon, uniqueIcon } from "../../adapters/ee2-data/crafting-text";
import { loadBases } from "../../adapters/ext-data/load-crafting-data";
import { selectedBuild } from "../build-checker/selected-build";
import { useExtI18n } from "../i18n";

const bases = ref<BaseItem[]>([]);
const error = ref<string | null>(null);
let started = false;

/** As bases do jogo, carregadas uma vez para todas as janelas. */
export function useBases() {
  if (!started) {
    started = true;
    loadBases()
      .then((result) =>
        result.match(
          (list) => (bases.value = list),
          (reason) => (error.value = reason),
        ),
      )
      .catch((failure: unknown) => (error.value = String(failure)));
  }

  return { bases, error };
}

export interface WornPiece {
  slot: EquipmentSlot;
  slotName: string;
  itemClass: string;
  /** Base que a peça usa, ou a do guia quando o lugar está vazio ou tem uma única. */
  base: string;
  icon?: string;
  item?: SnapshotItem;
}

/** O que a build escolhida veste, uma peça por lugar: o atalho para quem quer ver "a minha". */
export function useWornPieces() {
  const { t } = useExtI18n();
  const { bases: list } = useBases();
  return computed((): WornPiece[] => {
    const build = selectedBuild.value;

    if (!build || !list.value.length) {
      return [];
    }

    const byName = new Map(list.value.map((right) => [right.name, right]));
    return EQUIPMENT_SLOTS.flatMap((slot) => {
      const item = build.character.items.find((i) => i.slot === slot);
      // `baseOf` pula as únicas: aqui a base delas também diz a classe do lugar.
      const base =
        (item && (baseOf(item, byName) ?? byName.get(item.baseType ?? ""))) ??
        byName.get(build.slots?.[slot]?.baseType ?? "");

      if (!base) {
        return [];
      }

      return [
        {
          slot,
          slotName: t(`build_checker.slot.${slot}`),
          itemClass: base.type,
          base: base.name,
          icon:
            (item?.rarity === "unique" && item.name
              ? uniqueIcon(item.name)
              : undefined) ?? itemIcon(base.name),
          item,
        },
      ];
    });
  });
}
