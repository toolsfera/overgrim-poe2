import { onScopeDispose, ref, watch, type Ref } from "vue";

/**
 * Fica `true` só quando `pending` continua `true` por mais de `delayMs`.
 * Evita piscar um "Carregando…" quando os dados chegam logo.
 */
export function useSlowFlag(
  pending: Ref<boolean>,
  delayMs = 300,
): Ref<boolean> {
  const slow = ref(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  watch(
    pending,
    (value) => {
      clearTimeout(timer);
      slow.value = false;

      if (value) {
        timer = setTimeout(() => (slow.value = true), delayMs);
      }
    },
    { immediate: true },
  );
  onScopeDispose(() => clearTimeout(timer));

  return slow;
}
