import { ref } from "vue";

const COPIED_MS = 1500;
let timer: ReturnType<typeof setTimeout> | undefined;

/** Nome da gema copiada por último (feedback curto no botão Copiar). */
export const copiedGem = ref<string | null>(null);

/**
 * Copia o nome da gema no idioma do jogo para colar na busca da Lapidação.
 * Funciona mesmo com o overlay fechado (janelinha de botões sem foco).
 */
export function copyGemName(localName: string): void {
  if (!localName) {
    return;
  }

  const mark = () => {
    copiedGem.value = localName;
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (copiedGem.value === localName) {
        copiedGem.value = null;
      }
    }, COPIED_MS);
  };

  if (navigator.clipboard?.writeText) {
    navigator.clipboard
      .writeText(localName)
      .then(mark)
      .catch(() => {
        fallbackCopy(localName);
        mark();
      });
  } else {
    fallbackCopy(localName);
    mark();
  }
}

function fallbackCopy(text: string): void {
  if (typeof document === "undefined") {
    return;
  }

  const el = document.createElement("textarea");
  el.value = text;
  el.setAttribute("readonly", "");
  el.style.position = "fixed";
  el.style.opacity = "0";
  document.body.append(el);
  el.select();

  try {
    document.execCommand("copy");
  } catch {
    // Sem suporte ao fallback no ambiente atual.
  }

  el.remove();
}
