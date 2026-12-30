import {
  computed,
  onBeforeUnmount,
  ref,
  shallowRef,
  watch,
  type ComponentPublicInstance,
  type Ref,
} from "vue";
import { placeCallout } from "../../core/layout/callout";
import type { Box } from "../../core/layout/free-spot";
import type { TourStep } from "./tour-steps";

/** Folga em volta do que está aceso. */
const PAD_PX = 6;
/** Folga entre o cartão, a paginação e a borda da tela. */
const CARD_GAP_PX = 12;

export function rectOf(selector: string): Box | null {
  const rect = document.querySelector(selector)?.getBoundingClientRect();
  return rect?.width && rect.height ? rect : null;
}

const same = (left: Box | null, right: Box | null) =>
  left === right ||
  (!!left &&
    !!right &&
    left.left === right.left &&
    left.top === right.top &&
    left.right === right.right &&
    left.bottom === right.bottom);

/** O destaque em volta do alvo do passo e o lugar do cartão ao lado dele. */
export function useTourSpot(
  step: Readonly<Ref<TourStep | undefined>>,
  shown: Readonly<Ref<boolean>>,
) {
  /**
   * O alvo muda de lugar sozinho (janela abrindo, painel se ajeitando): mede a
   * cada quadro.
   */
  const box = shallowRef<Box | null>(null);
  const card = ref<HTMLElement | null>(null);
  const pages = ref<ComponentPublicInstance | null>(null);
  const cardAt = shallowRef({ left: 0, top: 0 });
  let frame = 0;

  function follow() {
    frame = requestAnimationFrame(follow);
    const selector = step.value?.target;
    const rect = selector ? rectOf(selector) : null;
    const next = rect && {
      left: rect.left - PAD_PX,
      top: rect.top - PAD_PX,
      right: rect.right + PAD_PX,
      bottom: rect.bottom + PAD_PX,
    };

    if (!same(box.value, next)) {
      box.value = next;
    }

    if (!card.value) {
      return;
    }

    const size = {
      width: card.value.offsetWidth,
      height: card.value.offsetHeight,
    };
    const screen = { width: window.innerWidth, height: window.innerHeight };
    const bar = (
      pages.value?.$el as HTMLElement | undefined
    )?.getBoundingClientRect();
    // Acima da paginação, e não por cima dela.
    const floor = (bar?.top ?? screen.height) - CARD_GAP_PX - size.height;
    let { left, top } = placeCallout(next, size, screen);

    if (step.value?.opens) {
      // A janela ocupa quase a tela toda: no canto, o cartão deixa o começo dela à vista.
      left = screen.width - size.width - 2 * CARD_GAP_PX;
      top = floor;
    } else if (bar && left < bar.right && left + size.width > bar.left) {
      top = Math.min(top, floor);
    }

    if (left !== cardAt.value.left || top !== cardAt.value.top) {
      cardAt.value = { left, top };
    }
  }

  watch(
    () => !!step.value && shown.value,
    (active) => {
      cancelAnimationFrame(frame);

      if (active) {
        follow();
      }
    },
    { immediate: true },
  );
  onBeforeUnmount(() => cancelAnimationFrame(frame));

  const spotStyle = computed(() => {
    const spot = box.value;
    return spot
      ? {
          left: `${spot.left}px`,
          top: `${spot.top}px`,
          width: `${spot.right - spot.left}px`,
          height: `${spot.bottom - spot.top}px`,
        }
      : { left: "50%", top: "50%", width: "0px", height: "0px" };
  });
  const cardStyle = computed(() => ({
    left: `${cardAt.value.left}px`,
    top: `${cardAt.value.top}px`,
  }));

  return { card, pages, box, spotStyle, cardStyle };
}
