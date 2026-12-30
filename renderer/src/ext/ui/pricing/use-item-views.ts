import { computed, inject, ref } from "vue";
import { ItemCategory, ItemRarity, type ParsedItem } from "@/parser";
import { AppConfig } from "../../adapters/ee2/config";
import { rootFontPx } from "../layout/screen-scale";
import type { WidgetManager } from "../../adapters/ee2/overlay";
import { getAddonSettings } from "../../adapters/ee2-config/addon-settings";
import { snapshotOf } from "../../adapters/ee2-item/snapshot-input";
import { halfWidth } from "../../core/pricing/item-columns";

/** Aba da janela de preço em tela estreita; vale para os próximos itens. */
const tab = ref<"price" | "side">("price");

export function isWaystone(item: ParsedItem): boolean {
  return (
    item.category === ItemCategory.Map && item.rarity !== ItemRarity.Unique
  );
}

/**
 * O que abre junto da janela de preço. Só pela tecla de abrir tudo (`joined`): na consulta
 * rápida ela segue o mouse, e a coluna ao lado sumiria antes de dar para ler.
 */
export function useItemViews(
  item: () => ParsedItem | null,
  joined: () => boolean,
) {
  const wm = inject<WidgetManager>("wm")!;
  const hasSide = computed(() => {
    const current = item();
    return (
      !!current &&
      joined() &&
      getAddonSettings(AppConfig()).priceCheck.showSideViews &&
      // O mesmo critério do histórico (peças que recebem orbe), e os mapas.
      (isWaystone(current) || !!snapshotOf(current, 0))
    );
  });
  const width = computed(() =>
    halfWidth(
      (wm.size.value.width - wm.poePanelWidth.value) /
        rootFontPx(AppConfig().fontSize),
    ),
  );
  return {
    /** Largura de cada metade, em rem; `null` = só a janela de preço. */
    halfRem: computed(() => (hasSide.value ? width.value : null)),
    /** Sem espaço ao lado: preço e o resto dividem a janela em abas. */
    tabbed: computed(() => hasSide.value && width.value === null),
    tab,
  };
}
