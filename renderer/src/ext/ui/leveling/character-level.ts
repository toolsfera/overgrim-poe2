import { computed, ref } from "vue";
import { fetchCurrentCharacter } from "../../adapters/host/build-files-client";
import { campaignLive } from "../reference/campaign-live";

/** Nível achado no fim do log ao abrir o app (0 = não achou). */
const fromLog = ref(0);
/** O jogador digitou o nível nesta sessão. */
const typed = ref(false);

/** O nível é de verdade, e não o 1 com que o EE2 começa. */
export const levelKnown = computed(
  () => typed.value || fromLog.value > 0 || campaignLive.charLevel > 0,
);

export function markLevelTyped(): void {
  typed.value = true;
}

/**
 * O EE2 só sabe o nível quando o personagem sobe com o app aberto; até lá ele é 1 e a conta
 * de XP sai errada. Busca a última subida no fim do log, sem passar por cima de uma nova.
 */
export async function seedCharacterLevel(
  setLevel: (level: number) => void,
): Promise<void> {
  if (levelKnown.value) {
    return;
  }

  const result = await fetchCurrentCharacter();

  if (levelKnown.value || result.isErr()) {
    return;
  }

  const live = result.value;

  if (!live.ok || !live.enabled || !live.character) {
    return;
  }

  fromLog.value = live.character.level;
  setLevel(live.character.level);
}
