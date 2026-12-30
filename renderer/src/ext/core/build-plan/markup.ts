/**
 * Marcação de texto usada pelo cliente do PoE2 em guias e descrições:
 * `<b>{negrito}`, `<i>{itálico}`, `<rgb(27, 162, 155)>{colorido}`, aninháveis.
 *
 * Marcas que não conhecemos (ex.: `<m>`, `<s>`) viram estilo `other`, mantendo o texto.
 * Um `<` que não abre uma marca válida é tratado como texto comum.
 */
export type MarkupNode =
  | { type: "text"; text: string }
  | { type: "styled"; style: MarkupStyle; children: MarkupNode[] };

export type MarkupStyle =
  | { kind: "bold" }
  | { kind: "italic" }
  | { kind: "color"; rgb: [number, number, number] }
  | { kind: "other"; tag: string };

export function parseMarkup(source: string): MarkupNode[] {
  const text = source.replace(/\r\n/g, "\n");
  const { nodes } = parseNodes(text, 0, false);
  return nodes;
}

/** Texto sem marcação, com quebras de linha `\n`. */
export function markupToPlainText(source: string): string {
  return nodesToPlainText(parseMarkup(source));
}

export function nodesToPlainText(nodes: MarkupNode[]): string {
  return nodes
    .map((node) =>
      node.type === "text" ? node.text : nodesToPlainText(node.children),
    )
    .join("");
}

const TAG_PATTERN = /^<([a-z]+(?:\([^)]*\))?)>\{/i;

interface ParseResult {
  nodes: MarkupNode[];
  /** Posição logo após o último caractere consumido. */
  end: number;
}

/**
 * Lê nós a partir de `start`. Dentro de uma marca (`insideTag`), para no `}` que a fecha.
 */
function parseNodes(
  text: string,
  start: number,
  insideTag: boolean,
): ParseResult {
  const nodes: MarkupNode[] = [];
  let buffer = "";
  let i = start;

  const flushText = () => {
    if (buffer) {
      nodes.push({ type: "text", text: buffer });
    }

    buffer = "";
  };

  while (i < text.length) {
    const char = text[i];

    if (char === "}" && insideTag) {
      flushText();
      return { nodes, end: i + 1 };
    }

    if (char === "<") {
      const match = TAG_PATTERN.exec(text.slice(i));

      if (match) {
        flushText();
        const inner = parseNodes(text, i + match[0].length, true);
        nodes.push({
          type: "styled",
          style: styleFromTag(match[1]),
          children: inner.nodes,
        });
        i = inner.end;
        continue;
      }
    }

    buffer += char;
    i++;
  }

  // Fim do texto: uma marca sem `}` é fechada implicitamente.
  flushText();
  return { nodes, end: i };
}

function styleFromTag(tag: string): MarkupStyle {
  const lower = tag.toLowerCase();

  if (lower === "b") {
    return { kind: "bold" };
  }

  if (lower === "i") {
    return { kind: "italic" };
  }

  const rgb = /^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/.exec(lower);

  if (rgb) {
    return {
      kind: "color",
      rgb: [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])],
    };
  }

  return { kind: "other", tag };
}
