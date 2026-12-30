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
    const enabled =
      current.value !== undefined && id(current.value) === id(row);
    return {
      "class": "ext-table__pick",
      "tabindex": 0,
      "data-on": enabled || undefined,
      "aria-current": enabled || undefined,
      "onClick": () => pick(row),
      "onKeydown": (event: KeyboardEvent) => {
        // O carrinho dentro da linha tem o Enter dele.
        if (event.target !== event.currentTarget) {
          return;
        }

        if (event.key !== "Enter" && event.key !== " ") {
          return;
        }

        event.preventDefault();
        pick(row);
      },
    };
  }

  return { current, open, pick, rowAttrs };
}
