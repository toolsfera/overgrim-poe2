import { computed, ref } from "vue";
import { AppConfig } from "../../adapters/ee2/config";
import { Host } from "../../adapters/ee2/ipc";
import { forgetTradeResults } from "../../adapters/ee2/trade";
import { getAddonSettings } from "../../adapters/ee2-config/addon-settings";
import {
  openTradeLogin,
  travelToHideout,
  type TravelError,
} from "../../adapters/host/travel-to-hideout";

/**
 * Viagem ao refúgio do vendedor, compartilhada pela tabela do Ctrl+D e pelo Próximo
 * upgrade. Um pedido por vez, sempre por clique do jogador.
 */
export const travelEnabled = computed(
  () => getAddonSettings(AppConfig()).priceCheck.travelToHideout,
);
/** Anúncio com viagem pedida. */
export const traveling = ref<string>();
export const travelError = ref<TravelError>();
export const loginOpen = ref(false);
/** A última busca veio com o código da viagem, que o trade só manda para quem entrou. */
export const tradeSignedIn = ref<boolean>();
/** Muda quando a janela de login fecha: quem mostra anúncios busca de novo. */
export const loginRevision = ref(0);

export async function travel(id: string, token: string) {
  if (traveling.value) {
    return;
  }

  traveling.value = id;
  travelError.value = undefined;
  const result = await travelToHideout(token);
  traveling.value = undefined;

  if (result.isErr()) {
    travelError.value = result.error;
    return;
  }

  // Devolve o foco ao jogo, que começa a viagem.
  Host.sendEvent({ name: "OVERLAY->MAIN::focus-game", payload: undefined });
}

export async function login() {
  if (loginOpen.value) {
    return;
  }

  loginOpen.value = true;
  travelError.value = undefined;
  const result = await openTradeLogin();
  loginOpen.value = false;

  if (result.isErr()) {
    travelError.value = result.error;
    return;
  }

  // Os anúncios guardados vieram sem o código da viagem, que só vem para quem entrou.
  forgetTradeResults();
  loginRevision.value++;
}
