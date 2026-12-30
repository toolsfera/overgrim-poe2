import {
  onBeforeUnmount,
  onMounted,
  shallowRef,
  type Ref,
  type ShallowRef,
} from "vue";
import { screenEdges, type FrameEdges } from "../../core/layout/frame-edges";
import { edgePadding } from "../../adapters/ee2-config/addon-settings";

const NONE: FrameEdges = {
  top: false,
  right: false,
  bottom: false,
  left: false,
};

/** Que lados da moldura encostam na borda do monitor, enquanto a janela muda de lugar ou tamanho. */
export function useFrameEdges(
  el: Ref<HTMLElement | null>,
): ShallowRef<FrameEdges> {
  const edges = shallowRef(NONE);
  let queued = false;

  function measure() {
    queued = false;
    const box = el.value?.getBoundingClientRect();

    if (!box?.width) {
      return;
    }

    const screen = { width: window.innerWidth, height: window.innerHeight };
    const raw = screenEdges(box, screen, edgePadding());
    const next: FrameEdges = {
      top: raw.top && box.width >= 320,
      bottom: raw.bottom && box.width >= 220,
      left: raw.left && box.height >= 280,
      right: raw.right && box.height >= 280,
    };
    const now = edges.value;

    if (
      next.top !== now.top ||
      next.right !== now.right ||
      next.bottom !== now.bottom ||
      next.left !== now.left
    ) {
      edges.value = next;
    }
  }

  function queue() {
    if (queued) {
      return;
    }

    queued = true;
    requestAnimationFrame(measure);
  }

  const size = new ResizeObserver(queue);
  // Mudar de lugar não muda o tamanho: a posição vem no estilo de quem segura a moldura.
  const place = new MutationObserver(queue);
  onMounted(() => {
    if (!el.value) {
      return;
    }

    size.observe(el.value);

    if (el.value.parentElement) {
      place.observe(el.value.parentElement, {
        attributes: true,
        attributeFilter: ["style", "class"],
      });
    }

    window.addEventListener("resize", queue);
    queue();
  });
  onBeforeUnmount(() => {
    size.disconnect();
    place.disconnect();
    window.removeEventListener("resize", queue);
  });
  return edges;
}
