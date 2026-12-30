import { computed } from "vue";
import {
  AppConfig,
  pushHostConfig,
  saveConfig,
} from "../../adapters/ee2/config";

/** O app lê o log do jogo? Área, nível, mortes e mapas vêm dele. */
export const logOn = computed(() => AppConfig().readClientLog);

export function turnLogOn() {
  AppConfig().readClientLog = true;
  saveConfig();
  pushHostConfig();
}
