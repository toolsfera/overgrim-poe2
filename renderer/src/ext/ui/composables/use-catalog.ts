import { computed, ref, type Ref } from "vue";

/**
 * A linha escolhida de um `AppCatalogLayout`: a primeira até alguém escolher. `rowAttrs(row)` vai no
 * `<tr>`; `open` só importa na janela estreita, onde a ficha sobe ao escolher.
 */
export function useCatalog<T>(
  rows: Readonly<Ref<readonly T[]>>,
  id: (row: T) => string,
) {
  const picked = ref("");
  const open = ref(false);
  const current = computed(
    () => rows.value.find((row) => id(row) === picked.value) ?? rows.value[0],
  );
  function pick(row: T) {
    picked.value = id(row);
    open.value = true;
  }
  function rowAttrs(row: T) {
    const on = current.value !== undefined && id(current.value) === id(row);
    return {
      "class": "ext-table__pick",
      "tabindex": 0,
      "data-on": on || undefined,
      "aria-current": on || undefined,
      "onClick": () => pick(row),
      "onKeydown": (e: KeyboardEvent) => {
        // O carrinho dentro da linha tem o Enter dele.
        if (e.target !== e.currentTarget) return;
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        pick(row);
      },
    };
  }
  return { current, open, pick, rowAttrs };
}
