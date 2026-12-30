import { computed, shallowRef, watch } from "vue";
import type { EngineSwap, EngineSwapGain } from "@ipc/ext/pob-engine";
import { askPobEngine } from "../../adapters/host/pob-engine-client";
import { changes } from "../../core/build-checker/impact";
import { selectedBuildForEngine } from "./selected-build";

export type SwapGain = Exclude<EngineSwapGain, false>;
/** O PoB mediu e a troca não muda nem dano nem vida. */
export const isIdle = (gain?: SwapGain) =>
  gain !== undefined && !changes(gain.damage) && !changes(gain.life);
const keyOf = ({ skill, take, put }: EngineSwap) =>
  [skill, take ?? "", put ?? ""].join(">");

/** Quanto cada troca de reforço rende, pelo motor do PoB. Sem ele, a lista segue sem números. */
export function useSwapGains(swaps: () => EngineSwap[]) {
  const gains = shallowRef(new Map<string, SwapGain>());
  let last = 0;
  watch(
    () => [selectedBuildForEngine.value, JSON.stringify(swaps())] as const,
    ([build]) => {
      const id = ++last;
      const asked = swaps();

      // Marcar uma troca refaz as contas: até elas chegarem, valem as de antes.
      if (!build) {
        gains.value = new Map();
      }

      if (!build || !asked.length) {
        return;
      }

      askPobEngine(build, { op: "swaps", swaps: asked })
        .then((answer) => {
          if (id !== last) {
            return;
          }

          const list = answer.unwrapOr([]);
          gains.value = new Map(
            asked.flatMap((swap, index) => {
              const gain = list[index];
              return gain ? [[keyOf(swap), gain] as const] : [];
            }),
          );
        })
        // `askPobEngine` já devolve a falha como valor.
        .catch(() => undefined);
    },
    { immediate: true },
  );
  return {
    /** O PoB respondeu: já dá para ordenar pelo que rende. */
    measured: computed(() => gains.value.size > 0),
    gainOf: (swap: EngineSwap) => gains.value.get(keyOf(swap)),
  };
}
