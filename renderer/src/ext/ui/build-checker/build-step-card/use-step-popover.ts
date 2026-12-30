import { computed, ref, type Ref } from "vue";
import { edgePadding } from "../../../adapters/ee2-config/addon-settings";

export type StepPopoverGroup = "gems" | "priorities" | "all";

/** O quadro de detalhes aberto pela faixa enxuta, alinhado ao grupo que o abriu. */
export function useStepPopover(host: Ref<HTMLElement | null>) {
  const openGroup = ref<StepPopoverGroup | null>(null);
  const popLeft = ref<number | null>(null);

  function toggleGroup(group: StepPopoverGroup, anchor?: HTMLElement | null) {
    if (openGroup.value === group) {
      openGroup.value = null;
      return;
    }

    openGroup.value = group;

    if (group === "all") {
      popLeft.value = null;
      return;
    }

    const hostRect = host.value?.getBoundingClientRect();
    const groupRect = anchor?.getBoundingClientRect();

    if (!hostRect || !groupRect) {
      popLeft.value = 0;
      return;
    }

    const popWidth = Math.min(720, window.innerWidth - 2 * edgePadding());
    const rawLeft = groupRect.left - hostRect.left;
    const maxLeft = Math.max(0, hostRect.width - popWidth);
    popLeft.value = Math.max(0, Math.min(Math.round(rawLeft), maxLeft));
  }

  const popStyle = computed(() => {
    if (openGroup.value === "all" || popLeft.value === null) {
      return { right: "0px", left: "auto" };
    }

    return { left: `${popLeft.value}px`, right: "auto" };
  });

  return { openGroup, popStyle, toggleGroup };
}
