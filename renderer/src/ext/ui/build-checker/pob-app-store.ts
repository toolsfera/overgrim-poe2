import { shallowRef } from "vue";
import { pobApp } from "../../adapters/host/build-files-client";
import { defineExtStore } from "../stores/define-ext-store";

/** Página oficial, com o instalador e a versão portátil. */
export const POB_DOWNLOAD =
  "https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/releases/latest";

export const { pobStatus } = defineExtStore("pob-app", {
  scope: "app",
  state: () => ({
    /** O PoB instalado: onde está e se está aberto. `null` fora do Windows, sem botão. */
    pobStatus: shallowRef<{
      exe: string | null;
      running: boolean;
    } | null>(null),
  }),
});

export async function refreshPobStatus(): Promise<void> {
  const res = await pobApp("status");
  pobStatus.value = res.isOk() && res.value.ok ? res.value : null;
}

/** Abre o PoB, ou traz a janela dele para a frente; devolve o motivo quando não deu. */
export async function openPobApp(): Promise<string | undefined> {
  const res = await pobApp("open");

  if (res.isErr()) {
    return res.error.detail;
  }

  if (!res.value.ok) {
    return res.value.detail ?? res.value.error;
  }

  pobStatus.value = res.value;
  return undefined;
}

/** Abre ou fecha o PoB; devolve o motivo quando não deu. */
export async function togglePobApp(): Promise<string | undefined> {
  const status = pobStatus.value;

  if (!status?.exe) {
    return undefined;
  }

  const res = await pobApp(status.running ? "close" : "open");
  // Fechar pode esperar o PoB perguntar se salva; confere de novo daqui a pouco.
  setTimeout(() => {
    refreshPobStatus().catch(() => undefined);
  }, 1500);

  if (res.isErr()) {
    return res.error.detail;
  }

  if (!res.value.ok) {
    return res.value.detail ?? res.value.error;
  }

  pobStatus.value = res.value;
  return undefined;
}
