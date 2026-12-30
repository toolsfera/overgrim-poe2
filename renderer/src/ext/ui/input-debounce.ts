/** Pausa na digitação antes de a tela reagir. */
const WAIT_MS = 200;
const TYPED = new Set(["text", "search", "url", "number", "email", "tel"]);

type TextField = (HTMLInputElement | HTMLTextAreaElement) & {
  /** O Vue não sobrescreve o texto de um campo marcado assim (é o que ele usa para acentos e IME). */
  composing?: boolean;
};

function textField(target: EventTarget | null): TextField | undefined {
  if (target instanceof HTMLTextAreaElement) {
    return target;
  }

  return target instanceof HTMLInputElement && TYPED.has(target.type)
    ? target
    : undefined;
}

/**
 * Espera uma pausa na digitação em todos os campos de texto do app, os do EE2 incluídos: segura o
 * evento `input` antes de ele chegar ao campo e o solta uma vez no fim. Enter, sair do campo ou
 * clicar em algo solta na hora, então nenhum botão age com o texto velho.
 */
export function installInputDebounce(): () => void {
  let field: TextField | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function release() {
    clearTimeout(timer);
    const waiting = field;
    field = undefined;

    if (!waiting) {
      return;
    }

    waiting.composing = false;
    // Este evento não é do usuário (`isTrusted` falso) e passa direto.
    waiting.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function hold(event: Event) {
    const target = textField(event.target);

    if (!event.isTrusted || !target) {
      return;
    }

    // No meio de um acento ou IME o próprio Vue espera o caractere fechar.
    if ((event as InputEvent).isComposing) {
      return;
    }

    if (field && field !== target) {
      release();
    }

    event.stopImmediatePropagation();
    field = target;
    target.composing = true;
    clearTimeout(timer);
    timer = setTimeout(release, WAIT_MS);
  }

  function releaseOnKey(event: KeyboardEvent) {
    if (event.key === "Enter" || event.key === "Escape") {
      release();
    }
  }

  const capture = { capture: true };
  window.addEventListener("input", hold, capture);
  window.addEventListener("keydown", releaseOnKey, capture);

  for (const type of ["pointerdown", "change", "focusout", "submit", "blur"]) {
    window.addEventListener(type, release, capture);
  }

  return () => {
    release();
    window.removeEventListener("input", hold, capture);
    window.removeEventListener("keydown", releaseOnKey, capture);

    for (const type of [
      "pointerdown",
      "change",
      "focusout",
      "submit",
      "blur",
    ]) {
      window.removeEventListener(type, release, capture);
    }
  };
}
