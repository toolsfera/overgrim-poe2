import type { FilterBlock, FilterDocument } from "./types";

/** Escreve o documento de volta em texto `.filter`, com a quebra de linha original. */
export function serializeFilter(doc: FilterDocument): string {
  const out: string[] = [];

  for (const item of doc.items) {
    if (item.kind === "text") {
      out.push(...item.lines);
    } else {
      out.push(...blockLines(item));
    }
  }

  return out.join(doc.eol) + (doc.trailingEol ? doc.eol : "");
}

export function blockLines(block: FilterBlock): string[] {
  const head = `${block.commented ? "#" : ""}${block.action}${block.headerRest}`;
  return [
    head,
    ...block.lines.map((line) => `${line.commented ? "#" : ""}\t${line.text}`),
  ];
}
