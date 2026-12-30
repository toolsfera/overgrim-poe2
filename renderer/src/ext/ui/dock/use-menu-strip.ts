import {
  computed,
  inject,
  nextTick,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  watch,
  type Ref,
} from "vue";
import type { WidgetManager, WidgetMenu } from "../../adapters/ee2/overlay";
import { edgePadding } from "../../adapters/ee2-config/addon-settings";
import { MENU_SELECTOR, stripBesideMenu, type Strip } from "./beside-menu";

/**
 * O lugar da faixa ao lado do menu, medido na tela. Com o overlay fechado o menu some e vale a
 * última medida, para o aviso não mudar de lugar.
 */
export function useMenuStrip(visible: Ref<boolean>): Ref<Strip> {
  const wm = inject<WidgetManager | null>("wm", null);
  const menuBox = shallowRef<DOMRect | null>(null);
  const screen = shallowRef({
    width: window.innerWidth,
    height: window.innerHeight,
  });
  const observer = new ResizeObserver(measure);
  let observed: Element | null = null;

  function measure() {
    screen.value = { width: window.innerWidth, height: window.innerHeight };
    const menu = document.querySelector(MENU_SELECTOR);

    if (menu !== observed) {
      observer.disconnect();

      if (menu) {
        observer.observe(menu);
      }

      observed = menu;
    }

    const box = menu?.getBoundingClientRect();

    if (box?.width) {
      menuBox.value = box;
    }
  }

  onMounted(() => {
    window.addEventListener("resize", measure);
    measure();
  });
  onBeforeUnmount(() => {
    window.removeEventListener("resize", measure);
    observer.disconnect();
  });
  watch(
    () => [
      visible.value,
      edgePadding(),
      wm &&
        (
          wm.widgets.value.find((widget) => widget.wmType === "menu") as
            WidgetMenu | undefined
        )?.anchor,
    ],
    () => nextTick(measure).catch(() => undefined),
    { deep: true },
  );
  return computed(() =>
    stripBesideMenu(menuBox.value, screen.value, edgePadding()),
  );
}
