import { nextTick, onBeforeUnmount, onMounted, watch, type Ref } from "vue";
import { edgePadding } from "../../adapters/ee2-config/addon-settings";
import { deciderHeight } from "./side-store";

interface DeciderPlace {
  visible: () => boolean;
  /** Em jogo a barra vai para o topo e não tira altura do painel. */
  atTop: () => boolean;
  /** O que muda o tamanho da barra. */
  redraw: () => unknown[];
}

/** Publica a altura da barra inferior, para o painel e a coluna lateral terminarem acima dela. */
export function useDeciderHeight(
  root: Readonly<Ref<HTMLElement | null>>,
  { visible, atTop, redraw }: DeciderPlace,
): void {
  let publishRaf = 0;

  function publishHeightNow() {
    const next =
      !visible() || atTop() || !root.value
        ? 0
        : Math.ceil(root.value.getBoundingClientRect().height);

    if (deciderHeight.value !== next) {
      deciderHeight.value = next;
    }
  }

  function publishHeight() {
    if (publishRaf) {
      cancelAnimationFrame(publishRaf);
    }

    publishRaf = requestAnimationFrame(() => {
      publishRaf = 0;
      publishHeightNow();
    });
  }

  const observer = new ResizeObserver(publishHeight);
  onMounted(() => {
    if (root.value) {
      observer.observe(root.value);
    }

    nextTick(publishHeight).catch(() => undefined);
  });
  onBeforeUnmount(() => {
    if (publishRaf) {
      cancelAnimationFrame(publishRaf);
    }

    deciderHeight.value = 0;
    observer.disconnect();
  });
  watch(
    () => [visible(), atTop(), edgePadding(), ...redraw()],
    () => nextTick(publishHeight).catch(() => undefined),
  );
}
