import { onErrorCaptured, ref, shallowRef } from "vue";
import { reportClientError } from "../../adapters/host/feedback-client";

/** Códigos do Vue para `setup` e desenho da tela. No app instalado ele manda o número, em dev o nome. */
const BREAKS_SCREEN =
  /^(setup function|render function|component update)$|#runtime-(0|1|15)$/;

/**
 * Segura o erro que deixou a tela sem desenho. Clique ou busca que falhou segue para o registro geral
 * (`installErrorLog`): a janela continua inteira e não pode sumir por causa dele.
 */
export function useErrorBoundary(where: () => string) {
  const error = shallowRef<unknown>(null);
  /** Muda a cada nova tentativa: como `key`, monta tudo de novo. */
  const attempt = ref(0);

  onErrorCaptured((caught, _instance, info) => {
    if (!BREAKS_SCREEN.test(info)) {
      return undefined;
    }

    console.error(caught);
    reportClientError(caught, where());
    error.value = caught;
    return false;
  });

  function retry() {
    error.value = null;
    attempt.value += 1;
  }

  return { error, attempt, retry };
}
