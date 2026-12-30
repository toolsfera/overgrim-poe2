import {
  computed,
  inject,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type Ref,
} from "vue";
import type { WidgetManager, WidgetMenu } from "../../adapters/ee2/overlay";
import { edgePadding } from "../../adapters/ee2-config/addon-settings";
import { dockSpace } from "../../core/layout/dock-space";
import {
  occupiedTop,
  sideReserve,
  zoneBottom,
  zoneTop,
} from "../../core/layout/overlay-zones";
import { looseLayout } from "../layout/window-magnet";
import { useOverlayZones } from "../layouts/overlay-zones-context";
import { MENU_SELECTOR, XP_SELECTOR } from "./beside-menu";
import { stripBox } from "./dock-store";
import { deciderHeight, sideColumnWidth } from "./side-store";
import { DOCK_HEIGHT, type useDockDrag } from "./use-dock-drag";

/** Só a faixa de experiência abaixo desta parte da tela fica atrás do painel. */
const XP_ZONE = 0.8;

type DockDrag = Pick<
  ReturnType<typeof useDockDrag>,
  "pos" | "width" | "resizing"
>;

/** Onde o painel fica: mede o menu, a faixa de experiência e as outras zonas, e acompanha a mudança. */
export function useDockPlace(
  root: Ref<HTMLElement | null>,
  visible: Ref<boolean>,
  tabWidth: Ref<number>,
  { pos, width, resizing }: DockDrag,
) {
  const wm = inject<WidgetManager>("wm")!;
  const { screen, layout } = useOverlayZones();

  /**
   * O menu do overlay fica fixo no canto; preso no mesmo lado, o painel começa logo abaixo
   * dele em vez de ficar por baixo dos botões. Guarda a borda de baixo do menu em px (0 = livre).
   */
  const menuBottom = ref(0);
  /**
   * O painel vai até a borda de baixo, por cima da faixa de experiência: ela some enquanto ele está
   * aberto e volta ao fechar o overlay.
   */
  const coversXp = ref(false);
  watch(coversXp, (covers) =>
    document.documentElement.toggleAttribute("data-ext-covers-xp", covers),
  );
  let measureRaf = 0;
  const menuObserver = new ResizeObserver(() => measureMenu());
  let observed: Array<Element | null> = [];

  function measureMenuNow() {
    const menu = document.querySelector(MENU_SELECTOR);
    const element = document.querySelector(XP_SELECTOR);

    if (menu !== observed[0] || element !== observed[1]) {
      menuObserver.disconnect();
      observed = [menu, element];

      for (const el of observed) {
        if (el) {
          menuObserver.observe(el);
        }
      }
    }

    const dock = root.value;

    if (!dock || !visible.value) {
      if (menuBottom.value !== 0) {
        menuBottom.value = 0;
      }

      if (coversXp.value !== false) {
        coversXp.value = false;
      }

      return;
    }

    const rect = dock.getBoundingClientRect();
    const boundingClientRect = element?.getBoundingClientRect();
    const nextCovers =
      !!boundingClientRect?.width &&
      boundingClientRect.left < rect.right &&
      boundingClientRect.right > rect.left &&
      boundingClientRect.bottom > rect.top &&
      boundingClientRect.top > window.innerHeight * XP_ZONE;

    if (coversXp.value !== nextCovers) {
      coversXp.value = nextCovers;
    }

    if (!menu) {
      if (menuBottom.value !== 0) {
        menuBottom.value = 0;
      }

      return;
    }

    const nextBottom = occupiedTop(
      [menu.getBoundingClientRect(), stripBox.value],
      window.innerHeight,
      rect,
    );

    if (menuBottom.value !== nextBottom) {
      menuBottom.value = nextBottom;
    }
  }

  function measureMenu() {
    if (measureRaf) {
      cancelAnimationFrame(measureRaf);
    }

    measureRaf = requestAnimationFrame(() => {
      measureRaf = 0;
      measureMenuNow();
    });
  }

  /** Preso e sem largura escolhida: toda a largura que as janelas soltas e a coluna lateral deixam. */
  const space = computed(() => {
    if (!layout.value.dockFill || pos.value || resizing.value) {
      return null;
    }

    const edge = edgePadding();
    const reserve = sideReserve(sideColumnWidth.value);
    const available = Math.max(240, screen.value.width - 2 * edge - reserve);
    const free = dockSpace({
      side: layout.value.dockSide,
      screen: { width: available, height: screen.value.height - 2 * edge },
      minWidth: Math.min(
        (tabWidth.value / 100) * screen.value.width,
        available,
      ),
      menuBottom: Math.max(0, menuBottom.value - edge),
      ...(reserve ? { windows: [], band: 0 } : looseLayout.value),
    });
    const shift = layout.value.dockSide === "right" ? reserve : 0;
    return { ...free, left: free.left + shift };
  });

  const dockStyle = computed(() => {
    const style: Record<string, string> = { width: `${width.value}vw` };
    const edge = edgePadding();
    const bottomEdge = zoneBottom(deciderHeight.value, edge);

    if (space.value) {
      style.width = `${space.value.width}px`;
      style.left = `${space.value.left + edge}px`;
    } else if (!pos.value) {
      style[layout.value.dockSide] = `${edge}px`;
    }

    if (pos.value) {
      // Mesmo com a largura mudando ao abrir uma aba, o painel não sai da tela.
      style.left = `min(${pos.value.x}vw, ${100 - width.value}vw)`;
      // Nem fica por baixo do menu, onde a barra de arrastar sumiria.
      const top = `max(min(${pos.value.y}vh, ${100 - DOCK_HEIGHT}vh), ${zoneTop(menuBottom.value, 0)}px)`;
      style.top = top;
      style.height = `min(${DOCK_HEIGHT}vh, calc(100vh - ${top} - ${bottomEdge}px))`;
    } else {
      const top = space.value
        ? space.value.top + edge
        : zoneTop(menuBottom.value, edge);
      style.top = `${Math.ceil(top)}px`;
      style.bottom = `${bottomEdge}px`;
    }

    return style;
  });

  onMounted(() => {
    window.addEventListener("resize", measureMenu);
    nextTick(measureMenu).catch(() => undefined);
  });
  onBeforeUnmount(() => {
    if (measureRaf) {
      cancelAnimationFrame(measureRaf);
    }

    window.removeEventListener("resize", measureMenu);
    menuObserver.disconnect();
    coversXp.value = false;
    document.documentElement.removeAttribute("data-ext-covers-xp");
  });

  // Mudou de lado, de largura, de aba ou o menu foi movido: mede de novo.
  watch(
    () => [
      layout.value.dockSide,
      layout.value.dockPos,
      width.value,
      space.value,
      edgePadding(),
      visible.value,
      stripBox.value,
      deciderHeight.value,
      sideColumnWidth.value,
      (
        wm.widgets.value.find((widget) => widget.wmType === "menu") as
          WidgetMenu | undefined
      )?.anchor,
      wm.widgets.value
        .filter((widget) => widget.wmType === "experience-tracker")
        .map((widget) => [widget.wmWants, (widget as WidgetMenu).anchor]),
    ],
    () => nextTick(measureMenu).catch(() => undefined),
    { deep: true },
  );

  return dockStyle;
}
