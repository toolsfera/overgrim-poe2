import type { ParsedItem } from "@/parser";

/**
 * Nome e base como o jogo copia: as linhas entre a raridade e o primeiro separador.
 * Raro e único têm nome e base; mágico e normal, uma linha só.
 */
export function itemTitle(item: ParsedItem): { name: string; base?: string } {
  const lines = item.rawText.split(/\r?\n/);
  const end = lines.findIndex((line) => line.startsWith("--------"));
  const header = (end === -1 ? lines : lines.slice(0, end))
    .slice(2)
    .map((line) => line.trim())
    .filter(Boolean);

  if (!header.length) {
    return { name: item.info.name };
  }

  const [name, base] = header;
  return base ? { name, base } : { name };
}
