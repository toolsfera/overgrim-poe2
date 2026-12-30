import {
  computed,
  inject,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  watchEffect,
  type Ref,
} from "vue";
import { AppConfig } from "../../../adapters/ee2/config";
import type { WidgetManager } from "../../../adapters/ee2/overlay";
import {
  edgePadding,
  getAddonSettings,
} from "../../../adapters/ee2-config/addon-settings";
import { overlayLayoutFor } from "../../../core/layout/overlay-layout";
import { useDialog } from "../../composables/use-dialog";
import { useLeaveOverlay } from "../../composables/use-leave-overlay";
import { MENU_SELECTOR } from "../../dock/beside-menu";
import { overlayOpenedByHotkey, stripBox } from "../../dock/dock-store";
import { stepChipOpen } from "../../dock/side-store";
import { useMenuStrip } from "../../dock/use-menu-strip";
import {
  checkSnooze,
  stepPushed,
  stepReady,
  stepSnoozed,
} from "../stage-step-store";
import type { StepPopoverGroup } from "./use-step-popover";

/**
 * Quando a faixa aparece e onde: ao lado do menu ou, enxuta, logo abaixo dele. Publica o espaço
 * ocupado em `stripBox`, para o dock não ficar por baixo.
 */
export function useStepStrip(
  aside: Ref<HTMLElement | null>,
  compactBar: Readonly<Ref<HTMLElement | null>>,
  openGroup: Ref<StepPopoverGroup | null>,
) {
  const open = overlayOpenedByHotkey;
  const wm = inject<WidgetManager | null>("wm", null);
  const busy = computed(
    () =>
      !!wm?.widgets.value.some(
        (widget) =>
          widget.wmZorder === "exclusive" && widget.wmWants === "show",
      ),
  );
  watch([busy, open], ([isBusy, isOpen]) => {
    if (isBusy || isOpen) {
      stepPushed.value = false;
    }

    if (isOpen) {
      checkSnooze();
    }
  });

  const v3Active = computed(() => getAddonSettings(AppConfig()).layout.dock);
  const compactRow = computed(() => v3Active.value && open.value);

  const screenSize = ref({
    width: window.innerWidth,
    height: window.innerHeight,
  });
  const menuBottom = ref(0);
  const menuObserver = new ResizeObserver(measureMenu);
  let observedMenu: Element | null = null;

  function measureMenu() {
    const menu = document.querySelector(MENU_SELECTOR);

    if (menu !== observedMenu) {
      if (observedMenu) {
        menuObserver.unobserve(observedMenu);
      }

      if (menu) {
        menuObserver.observe(menu);
      }

      observedMenu = menu;
    }

    const rect = menu?.getBoundingClientRect();
    menuBottom.value = rect?.height ? Math.ceil(rect.bottom) : 0;
  }

  const onResize = () => {
    screenSize.value = { width: window.innerWidth, height: window.innerHeight };
    measureMenu();
  };
  onMounted(() => {
    window.addEventListener("resize", onResize);
    nextTick(measureMenu).catch(() => undefined);
  });

  const layoutSpec = computed(() => overlayLayoutFor(screenSize.value));
  useLeaveOverlay(() => {
    stepChipOpen.value = false;
    openGroup.value = null;
  });
  useDialog(
    () => stepChipOpen.value || openGroup.value !== null,
    () => {
      if (openGroup.value !== null) {
        openGroup.value = null;
      } else {
        stepChipOpen.value = false;
      }
    },
  );

  const visible = computed(() => {
    if (!stepReady.value || busy.value) {
      return false;
    }

    if (stepPushed.value) {
      return true;
    }

    if (!open.value || stepSnoozed.value) {
      return false;
    }

    if (v3Active.value && !layoutSpec.value.showStepInline) {
      return stepChipOpen.value;
    }

    return true;
  });

  watch(visible, (vis) => {
    if (!vis) {
      openGroup.value = null;
    } else {
      nextTick(measureMenu).catch(() => undefined);
    }
  });

  const strip = useMenuStrip(visible);
  const measuredHeight = ref(0);
  const heightObserver = new ResizeObserver(() => {
    const target = compactRow.value
      ? compactBar.value?.closest(".ext-step__frame")
      : aside.value;

    if (target && visible.value) {
      measuredHeight.value = Math.ceil(target.getBoundingClientRect().height);
    }
  });
  watch(
    [aside, compactBar, visible, compactRow],
    ([el, bar, isVis, isCompact]) => {
      heightObserver.disconnect();
      const target = isCompact ? bar?.closest(".ext-step__frame") : el;

      if (target && isVis) {
        heightObserver.observe(target);
        measuredHeight.value = Math.ceil(target.getBoundingClientRect().height);
      }
    },
    { flush: "post" },
  );

  const stripStyle = computed(() => {
    if (compactRow.value) {
      const edge = edgePadding();
      const top = menuBottom.value ? menuBottom.value + 6 : edge;
      return {
        left: `${edge}px`,
        right: `${edge}px`,
        top: `${top}px`,
        width: "auto",
        height: "auto",
      };
    }

    const { left, top, width, height } = strip.value;
    return {
      left: `${left}px`,
      top: `${top}px`,
      width: `${width}px`,
      height: `${height}px`,
    };
  });

  watchEffect(() => {
    if (!visible.value) {
      stripBox.value = null;
      return;
    }

    if (compactRow.value) {
      const edge = edgePadding();
      const top = menuBottom.value ? menuBottom.value + 6 : edge;
      const height = measuredHeight.value || 48;
      stripBox.value = {
        left: edge,
        right: window.innerWidth - edge,
        top,
        bottom: top + height,
      };
      return;
    }

    const { left, top, width, height } = strip.value;
    stripBox.value = {
      left,
      right: left + width,
      top,
      bottom: top + Math.max(height, measuredHeight.value),
    };
  });

  onBeforeUnmount(() => {
    window.removeEventListener("resize", onResize);
    heightObserver.disconnect();
    menuObserver.disconnect();
    stripBox.value = null;
  });

  return { open, compactRow, visible, stripStyle };
}
