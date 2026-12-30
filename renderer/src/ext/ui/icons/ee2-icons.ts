import { watch } from "vue";
import type { PieceOption } from "@ipc/ext/pieces";
import { activePieces } from "../theme/use-skin";
import { glyphPath, type IconName } from "./icons";

/**
 * Ícones de fonte que as telas do EE2 usam, cada um com o glifo da nossa família que entra no
 * lugar. Assim nenhum arquivo do upstream precisa mudar. O que não está aqui segue como veio:
 * o teste `ee2-icons.test.ts` avisa quando uma tela do EE2 passa a usar um ícone novo.
 */
export const EE2_ICONS: Readonly<Record<string, IconName>> = {
  "angle-double-down": "chevron-down",
  "angle-double-up": "level-up",
  "arrow-right": "arrow-right",
  "arrows-alt": "move",
  "book": "book",
  "check": "check",
  "chevron-down": "chevron-down",
  "chevron-up": "chevron-up",
  "cog": "settings",
  "dna": "attributes",
  "dollar": "coins",
  "ellipsis-vertical": "grip",
  "equals": "equals",
  "exchange-alt": "swap",
  "exclamation-triangle": "warning",
  "external-link-alt": "external",
  "eye": "eye",
  "eye-slash": "eye-off",
  "file-import": "import",
  "grip-vertical": "grip",
  "history": "clock",
  "info-circle": "info",
  "minus": "minus",
  "pause": "pause",
  "pen": "edit",
  "play": "play",
  "plus": "plus",
  "question": "question",
  "question-circle": "question",
  "redo": "refresh",
  "search": "search",
  "skull-crossbones": "corrupted",
  "table-columns": "columns",
  "times": "close",
  "times-circle": "close",
  "trash-alt": "trash",
  "trash-can": "trash",
  "up-down-left-right": "move",
  "window-close": "close",
  "xmark": "close",
};

/** Folha de estilo que troca o desenho da fonte pelo glifo, na cor e no tamanho do texto. */
export function ee2IconCss(style: PieceOption<"icons">): string {
  if (style === "antigo") {
    return "";
  }

  const icons = Object.entries(EE2_ICONS);
  const all = icons.map(([text]) => `i.fa-${text}.fa-${text}`);
  const base =
    `:is(${all.join(",")})::before{` +
    `content:"";display:inline-block;width:1.15em;height:1.15em;vertical-align:-.18em;` +
    `background:currentColor;-webkit-mask:var(--ext-glyph) center/contain no-repeat}`;
  const rules = icons.map(([, glyph], i) => {
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 240 240'><path fill-rule='evenodd' d='${glyphPath(glyph, style)}'/></svg>`;
    return `${all[i]}::before{--ext-glyph:url("data:image/svg+xml,${encodeURIComponent(svg)}")}`;
  });
  return base + rules.join("");
}

export function installEe2Icons(): void {
  const sheet = document.createElement("style");
  sheet.dataset.extIcons = "";
  document.head.append(sheet);
  watch(
    () => activePieces.value.icons,
    (style) => (sheet.textContent = ee2IconCss(style)),
    { immediate: true },
  );
}
