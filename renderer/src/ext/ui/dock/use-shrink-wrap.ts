import {
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type Ref,
} from "vue";

/**
 * Uma lista que quebra em linhas ocupa a largura toda que deixarem, com um vazio no fim. Aqui ela
 * fica da largura da linha mais comprida. Diz também se deu mais de uma linha.
 */
export function useShrinkWrap(
  list: Ref<HTMLElement | null>,
  content: () => unknown,
): { multiline: Ref<boolean> } {
  const multiline = ref(false);
  let run = 0;
  let rafId = 0;

  /**
   * Mede sempre como se coubesse numa linha: o que está ao lado muda de forma com a resposta e
   * mudaria a conta. Tudo antes de o navegador pintar.
   */
  async function fit() {
    const mine = ++run;
    const node = list.value;

    // No modo V3 full-width o menu controla a própria largura por CSS.
    if (!node || node.closest(".ext-menu--v3")) {
      return;
    }

    if (multiline.value) {
      multiline.value = false;
    }

    await nextTick();

    if (mine !== run || !node.offsetWidth) {
      return;
    }

    const prevWidth = node.style.width;
    node.style.width = "";
    const items = Array.from(node.children) as HTMLElement[];

    if (!items.length) {
      return;
    }

    const bottom = items[0].offsetTop + items[0].offsetHeight;

    if (items.some((item) => item.offsetTop >= bottom)) {
      multiline.value = true;
      await nextTick();

      if (mine !== run) {
        return;
      }
    }

    const start = node.getBoundingClientRect().left;
    const end = Math.max(
      ...items.map((item) => item.getBoundingClientRect().right),
    );
    const nextWidth = `${Math.ceil(end - start)}px`;

    if (prevWidth !== nextWidth) {
      node.style.width = nextWidth;
    } else {
      node.style.width = prevWidth;
    }
  }

  const refit = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
    }

    rafId = requestAnimationFrame(() => {
      rafId = 0;
      fit().catch(() => undefined);
    });
  };
  const observer = new ResizeObserver(refit);
  onMounted(() => {
    if (list.value) {
      observer.observe(list.value);
    }

    window.addEventListener("resize", refit);
  });
  onBeforeUnmount(() => {
    if (rafId) {
      cancelAnimationFrame(rafId);
    }

    observer.disconnect();
    window.removeEventListener("resize", refit);
  });
  watch(content, refit, { flush: "post" });
  return { multiline };
}
