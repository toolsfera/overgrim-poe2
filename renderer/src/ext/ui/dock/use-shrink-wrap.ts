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
  function fit() {
    const node = list.value;
    if (!node?.offsetWidth) return;
    node.style.width = "";
    const items = Array.from(node.children) as HTMLElement[];
    const start = node.getBoundingClientRect().left;
    const end = Math.max(
      ...items.map((item) => item.getBoundingClientRect().right),
    );
    if (items.length) node.style.width = `${Math.ceil(end - start)}px`;
    const bottom = items[0]?.offsetTop + items[0]?.offsetHeight;
    multiline.value = items.some((item) => item.offsetTop >= bottom);
  }
  const observer = new ResizeObserver(fit);
  onMounted(() => {
    if (list.value) observer.observe(list.value);
    window.addEventListener("resize", fit);
  });
  onBeforeUnmount(() => {
    observer.disconnect();
    window.removeEventListener("resize", fit);
  });
  watch(content, () => nextTick(fit).catch(() => undefined));
  return { multiline };
}
