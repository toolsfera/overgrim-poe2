import { computed, type Ref } from "vue";
import { useToolStorage } from "../../../adapters/host/tool-storage";
import type { WorkshopStep } from "../workshop-steps";

type Progress = Record<string, Record<string, { done: boolean; cost: number }>>;

/** Passos feitos e o que se gastou em cada um, guardados por peça. */
export function useWorkshopProgress(
  candidateId: () => string,
  steps: Ref<WorkshopStep[]>,
) {
  const progress = useToolStorage<Progress>("workshop-progress", {});
  const progressOf = (key: string) =>
    progress.value?.[candidateId()]?.[key] ?? { done: false, cost: 0 };

  function update(
    key: string,
    patch: Partial<{ done: boolean; cost: number }>,
  ) {
    const all = { ...(progress.value ?? {}) };
    const entry = { ...(all[candidateId()] ?? {}) };
    entry[key] = { ...progressOf(key), ...patch };
    all[candidateId()] = entry;
    progress.value = all;
  }

  const setDone = (key: string, done: boolean) => update(key, { done });

  function setCost(key: string, raw: string) {
    const cost = Number(raw);
    update(key, { cost: Number.isFinite(cost) && cost > 0 ? cost : 0 });
  }

  const nextIndex = computed(() =>
    steps.value.findIndex(
      (step) => step.trackable && !progressOf(step.key).done,
    ),
  );
  const spent = computed(() =>
    Object.values(progress.value?.[candidateId()] ?? {}).reduce(
      (sum, entry) => sum + (entry.cost || 0),
      0,
    ),
  );

  return { progressOf, setDone, setCost, nextIndex, spent };
}
