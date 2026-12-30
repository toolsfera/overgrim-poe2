import { onBeforeUnmount, ref, type Ref } from "vue";
import type { Anchor } from "../../adapters/ee2/overlay";
import { ownEdges, snapPoint } from "../../adapters/ee2/widget-snap";
import {
  anchorFor,
  anchorPoint,
  keepInside,
} from "../../core/layout/drag-anchor";
import { OCCUPIED_SELECTOR, type useWindowMagnet } from "./window-magnet";

/** Quanto o mouse anda para virar arrasto: um clique tremido na borda não move nada. */
const DRAG_START_PX = 4;

/** Os pontos em que cada tipo de janela aceita ficar presa. */
const HANDLES: Record<string, readonly string[]> = {
  "center": ["cc"],
  "corners": ["tl", "tr", "br", "bl"],
  "top-bottom": ["tl", "tc", "tr", "br", "bc", "bl"],
};
const ALL = ["tl", "tc", "tr", "cr", "br", "bc", "bl", "cl", "cc"];

/**
 * Arrasta a janela inteira, segurando a borda ou qualquer ponto dela no modo de mover. Encaixa nas
 * outras, na tela e na grade; com Alt fica onde soltar.
 */
export function useWidgetDrag(
  anchor: () => Anchor,
  handles: () => string | string[] | undefined,
  el: Ref<HTMLElement | null>,
  magnet: Pick<
    ReturnType<typeof useWindowMagnet>,
    "keepSpot" | "startDrag" | "endDrag"
  >,
) {
  const dragging = ref(false);
  /** Linhas-guia enquanto ela está encaixada na borda de outra. */
  const guides = ref<{ x?: number; y?: number }>({});
  const screen = () => ({
    width: window.innerWidth,
    height: window.innerHeight,
  });

  function allowed(): readonly string[] {
    const own = handles();

    if (Array.isArray(own)) {
      return own;
    }

    return HANDLES[own ?? ""] ?? ALL;
  }

  let stop: (() => void) | undefined;

  function start(event: MouseEvent) {
    const from = el.value?.getBoundingClientRect();

    if (event.button !== 0 || !from?.width) {
      return;
    }

    event.preventDefault();
    stop?.();
    // Fração, e não px: sem o aperto do ímã, a janela pode mudar de tamanho ao sair do lugar.
    const grab = {
      x: (event.clientX - from.left) / from.width,
      y: (event.clientY - from.top) / from.height,
    };
    const { clientX, clientY } = event;

    function move(moveEvent: MouseEvent) {
      const walked = Math.hypot(
        moveEvent.clientX - clientX,
        moveEvent.clientY - clientY,
      );

      if (!dragging.value) {
        if (walked < DRAG_START_PX) {
          return;
        }

        magnet.keepSpot();
        magnet.startDrag();
        dragging.value = true;
      }

      const own = el.value?.getBoundingClientRect();

      if (!own) {
        return;
      }

      const target = anchor();
      const size = screen();
      let corner = keepInside(
        {
          x: moveEvent.clientX - grab.x * own.width,
          y: moveEvent.clientY - grab.y * own.height,
        },
        own,
        size,
      );
      guides.value = {};

      if (!moveEvent.altKey) {
        const point = anchorPoint(target.pos, corner, own);
        const others = [...document.querySelectorAll(OCCUPIED_SELECTOR)]
          .filter((other) => other !== el.value)
          .map((other) => other.getBoundingClientRect())
          .filter((rect) => rect.width > 0 && rect.height > 0);
        const snapped = snapPoint(
          point,
          others,
          size,
          ownEdges(target.pos, own),
        );
        guides.value = { x: snapped.guideX, y: snapped.guideY };
        corner = keepInside(
          {
            x: corner.x + snapped.x - point.x,
            y: corner.y + snapped.y - point.y,
          },
          own,
          size,
        );
      }

      const point = anchorPoint(target.pos, corner, own);
      target.x = (point.x / size.width) * 100;
      target.y = (point.y / size.height) * 100;
    }

    function end(moveEvent: MouseEvent) {
      stop?.();

      if (!dragging.value) {
        return;
      }

      dragging.value = false;
      const own = el.value?.getBoundingClientRect();

      if (own) {
        Object.assign(
          anchor(),
          anchorFor({ x: own.left, y: own.top }, own, screen(), allowed()),
        );
      }

      magnet.endDrag(moveEvent.altKey);
    }

    stop = () => {
      document.removeEventListener("mousemove", move);
      document.removeEventListener("mouseup", end);
      guides.value = {};
      stop = undefined;
    };
    document.addEventListener("mousemove", move);
    document.addEventListener("mouseup", end);
  }

  onBeforeUnmount(() => {
    stop?.();

    // Fechou no meio do arrasto: sem isto, o ímã ficaria parado para todas as janelas.
    if (dragging.value) {
      magnet.endDrag(false);
    }
  });

  return { dragging, guides, start };
}
