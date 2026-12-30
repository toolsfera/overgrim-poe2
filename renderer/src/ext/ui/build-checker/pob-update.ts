import { shallowRef } from "vue";
import { useExtI18n } from "../i18n";
import { showToast } from "../toast/toast-store";
import { pobApp } from "../../adapters/host/build-files-client";
import { pobStatus } from "./pob-app-store";
import { refreshSelectedBuild } from "./selected-build";

/** Pedido de atualização barrado pela espera entre duas; a janela oferece forçar. */
export const pobRateLimit = shallowRef<{ retryInSec: number } | null>(null);
/** Fica ativo desde o pedido até a build ser relida, inclusive ao forçar a importação. */
export const pobUpdating = shallowRef(false);

/** `done`: atualizou; `plain`: só abriu o PoB (sem atualização automática); `blocked`: não deu. */
export type PobUpdateOutcome = "done" | "plain" | "blocked";

/**
 * Abre o PoB (ou usa o aberto), traz o personagem e, dando certo, relê a build sem fechar nada.
 * Barrado pela espera, abre a janela de forçar; falhando, avisa à direita.
 */
export function usePobUpdate() {
  const { t } = useExtI18n();

  async function update(force = false): Promise<PobUpdateOutcome> {
    if (pobUpdating.value) {
      return "blocked";
    }

    pobUpdating.value = true;

    try {
      return await importAndRefresh(force);
    } catch {
      showToast({
        severity: "error",
        summary: t("build_checker.pob_app.sync_failed"),
      });
      return "blocked";
    } finally {
      pobUpdating.value = false;
    }
  }

  async function importAndRefresh(force: boolean): Promise<PobUpdateOutcome> {
    const res = await pobApp("open", { force });
    const fail = (detail: string) => {
      showToast({
        severity: "error",
        summary: t("build_checker.pob_app.failed", { detail }),
      });
      return "blocked" as const;
    };

    if (res.isErr()) {
      return fail(res.error.detail);
    }

    if (!res.value.ok) {
      return fail(res.value.detail ?? res.value.error);
    }

    pobStatus.value = { exe: res.value.exe, running: res.value.running };

    const { sync } = res.value;

    if (!sync) {
      return "plain";
    }

    if (sync.state === "done") {
      await refreshSelectedBuild();
      showToast({ summary: t("build_checker.pob_app.synced") });
      return "done";
    }

    if (sync.state === "rate-limited") {
      showToast({
        severity: "error",
        summary: t("build_checker.pob_app.rate_limited"),
        detail: t("build_checker.pob_app.rate_detail", {
          seconds: sync.retryInSec,
        }),
      });
      pobRateLimit.value = { retryInSec: sync.retryInSec };
      return "blocked";
    }

    return fail(sync.detail ?? t("build_checker.pob_app.sync_failed"));
  }

  return { update };
}
