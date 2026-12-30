import { computed, type Ref } from "vue";
import type { ModTierData } from "../../core/crafting/mod-tiers";
import { itemClasses } from "../../core/crafting/mods-by-base";
import {
  basePools,
  poolDefences,
  poolElement,
  type BasePool,
} from "../../core/crafting/base-pools";
import { localItemName } from "../../adapters/ee2-data/crafting-text";
import { useExtI18n } from "../i18n";
import type { WornPiece } from "../reference/use-worn-bases";
import { modsByBaseState as state } from "./mods-by-base-store";

/** Grupo com até tantas bases é de peças especiais: leva o nome da base. */
const SPECIAL_POOL = 2;

/** A peça escolhida: a classe de item e o grupo de bases que aceitam os mesmos mods. */
export function useModPool(data: Ref<ModTierData | null>) {
  const { t } = useExtI18n();

  const byClass = computed(() =>
    data.value ? itemClasses(data.value) : new Map<string, string[]>(),
  );
  const classes = computed(() => [...byClass.value.keys()]);
  const itemClass = computed(() => data.value?.bases[state.base]?.type ?? "");

  /** Trocar a base à mão sai do modo "item checado". */
  function setBase(base: string) {
    state.base = base;
    state.fromItem = false;
    state.highlight = [];
  }

  function pickClass(id: string) {
    const pool = data.value && basePools(data.value, id)[0];

    if (pool) {
      setBase(pool.bases[0]);
    }
  }

  function pickPiece(piece: WornPiece | undefined) {
    if (piece && data.value?.bases[piece.base]) {
      setBase(piece.base);
    }
  }

  const pools = computed(() =>
    data.value ? basePools(data.value, itemClass.value) : [],
  );
  const poolKey = computed(
    () => pools.value.find((pool) => pool.bases.includes(state.base))?.key,
  );

  /** O nome do grupo: o tipo de defesa, o elemento, ou a própria base quando é especial. */
  function poolLabel(pool: BasePool): string {
    const defences = poolDefences(pool);

    if (defences) {
      return defences
        .map((kind) => t(`reference.bases.stat.${kind}`))
        .join(" + ");
    }

    const element = poolElement(pool);

    if (element) {
      return t(`crafting.mods.element.${element}`);
    }

    if (pool.tags.includes("warstaff")) {
      return t("crafting.mods.warstaff");
    }

    return pool.bases.length > SPECIAL_POOL
      ? t("crafting.mods.any_base")
      : localItemName(pool.bases[0]);
  }

  const poolTabs = computed(() =>
    pools.value.map((pool) => ({
      value: pool.key,
      label: poolLabel(pool),
      hint: t("crafting.mods.pool_hint", { n: pool.bases.length }),
    })),
  );

  function pickPool(key: string) {
    const pool = pools.value.find((pool) => pool.key === key);

    if (pool) {
      setBase(pool.bases[0]);
    }
  }

  return {
    classes,
    itemClass,
    pickClass,
    pickPiece,
    pools,
    poolKey,
    poolTabs,
    pickPool,
  };
}
