import { computed, ref } from "vue";
import { Host } from "../../adapters/ee2/ipc";
import { useToolStorage } from "../../adapters/host/tool-storage";
import {
  confirmedAct,
  consentFor,
  type SpoilerConsent,
  type SpoilerScope,
} from "../../core/lore/spoiler-consent";

/**
 * Todo spoiler da História passa por aqui: pergunta uma vez e guarda no perfil deste computador o que
 * foi aberto, quando e em que versão.
 */
export function useSpoilerGate() {
  const consents = useToolStorage<SpoilerConsent[]>("lore-spoilers", []);
  const asking = ref<{ scope: SpoilerScope; open: () => void } | null>(null);

  function record(scope: SpoilerScope) {
    if (consents.value.some((consent) => consent.scope === scope)) {
      return;
    }

    consents.value = [
      ...consents.value,
      { scope, at: new Date().toISOString(), app: Host.version.value },
    ];
  }

  /** Abre na hora o que já foi confirmado; o resto espera o sim. */
  function ask(scope: SpoilerScope, open: () => void = () => undefined) {
    if (!consentFor(consents.value, scope)) {
      asking.value = { scope, open };
      return;
    }

    record(scope);
    open();
  }

  function confirm() {
    const wanted = asking.value;
    asking.value = null;

    if (!wanted) {
      return;
    }

    record(wanted.scope);
    wanted.open();
  }

  return {
    asking,
    ask,
    confirm,
    cancel: () => (asking.value = null),
    openedThrough: computed(() => confirmedAct(consents.value)),
    consentOf: (scope: SpoilerScope) => consentFor(consents.value, scope),
  };
}
