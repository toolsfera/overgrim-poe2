import { computed, ref, type Ref } from "vue";
import { AppConfig } from "../../adapters/ee2/config";
import {
  getAddonSettings,
  setAddonSettings,
} from "../../adapters/ee2-config/addon-settings";
import {
  DOCK_WIDTH_LIMITS,
  type AddonSettings,
} from "../../core/settings/addon-settings";
import { useOverlayZones } from "../layouts/overlay-zones-context";

/** Altura do painel solto, em % da tela. */
export const DOCK_HEIGHT = 88;
/** Soltar a menos disto da borda da tela prende o painel de novo na lateral. */
const SNAP_PERCENT = 5;
/** Quanto o mouse precisa andar para virar arrasto: um clique tremido não solta o painel. */
const DRAG_START_PX = 12;

export function updateLayout(patch: Partial<AddonSettings["layout"]>): void {
  const settings = getAddonSettings(AppConfig());
  setAddonSettings(AppConfig(), {
    ...settings,
    layout: { ...settings.layout, ...patch },
  });
}

/** Mover e alargar o painel com o mouse. A posição e a largura só vão para as configurações ao soltar. */
export function useDockDrag(
  root: Ref<HTMLElement | null>,
  /** A maior largura entre as abas abertas, em % da tela: trocar de aba não mexe no painel. */
  tabWidth: Ref<number>,
) {
  const { layout } = useOverlayZones();
  const dragPos = ref<{ x: number; y: number } | null>(null);
  const pos = computed(() => dragPos.value ?? layout.value.dockPos);
  const dragWidth = ref<number | null>(null);
  /** Em % da tela, quando não ocupa tudo: a maior entre a das abas e a mínima da pessoa. */
  const width = computed(
    () => dragWidth.value ?? Math.max(layout.value.dockWidth, tabWidth.value),
  );
  const resizing = computed(() => dragWidth.value != null);

  /**
   * Arrasta o painel pelo espaço vazio da barra das abas. Solto encostado numa borda
   * lateral, ele volta a ficar preso naquele lado.
   */
  function startMove(event: MouseEvent) {
    if (event.button !== 0 || event.target !== event.currentTarget) {
      return;
    }

    event.preventDefault();
    const panel = (event.currentTarget as HTMLElement).closest(".ext-dock");

    if (!panel) {
      return;
    }

    const rect = panel.getBoundingClientRect();
    const viewWidth = window.innerWidth / 100;
    const viewHeight = window.innerHeight / 100;
    const offsetX = event.clientX - rect.left;
    const offsetY = event.clientY - rect.top;

    function move(moveEvent: MouseEvent) {
      const walked = Math.hypot(
        moveEvent.clientX - event.clientX,
        moveEvent.clientY - event.clientY,
      );

      if (!dragPos.value && walked < DRAG_START_PX) {
        return;
      }

      const posX = (moveEvent.clientX - offsetX) / viewWidth;
      const posY = (moveEvent.clientY - offsetY) / viewHeight;
      dragPos.value = {
        x: Math.round(Math.min(100 - width.value, Math.max(0, posX)) * 10) / 10,
        y: Math.round(Math.min(100 - DOCK_HEIGHT, Math.max(0, posY)) * 10) / 10,
      };
    }

    function end() {
      document.removeEventListener("mousemove", move);
      document.removeEventListener("mouseup", end);
      const dropped = dragPos.value;
      dragPos.value = null;

      if (!dropped) {
        return;
      }

      if (dropped.x <= SNAP_PERCENT) {
        updateLayout({ dockSide: "left", dockPos: null });
      } else if (dropped.x + width.value >= 100 - SNAP_PERCENT) {
        updateLayout({ dockSide: "right", dockPos: null });
      } else {
        updateLayout({ dockPos: dropped });
      }
    }

    document.addEventListener("mousemove", move);
    document.addEventListener("mouseup", end);
  }

  function startResize(event: MouseEvent) {
    const onePercent = window.innerWidth / 100;
    const startX = event.clientX;
    const startWidth =
      (root.value?.getBoundingClientRect().width ?? 0) / onePercent;
    // Preso à direita a borda de arrasto fica à esquerda; solto ou à esquerda, à direita.
    const direction = !pos.value && layout.value.dockSide === "right" ? -1 : 1;

    function move(moveEvent: MouseEvent) {
      const next =
        startWidth + (direction * (moveEvent.clientX - startX)) / onePercent;
      dragWidth.value = Math.round(
        Math.min(DOCK_WIDTH_LIMITS.max, Math.max(DOCK_WIDTH_LIMITS.min, next)),
      );
    }

    function end() {
      document.removeEventListener("mousemove", move);
      document.removeEventListener("mouseup", end);

      if (dragWidth.value != null) {
        updateLayout(
          // Puxada até o fim da tela, volta a ocupar tudo.
          dragWidth.value >= DOCK_WIDTH_LIMITS.max
            ? { dockFill: true }
            : { dockFill: false, dockWidth: dragWidth.value },
        );
      }

      dragWidth.value = null;
    }

    document.addEventListener("mousemove", move);
    document.addEventListener("mouseup", end);
  }

  return { pos, width, resizing, startMove, startResize };
}
