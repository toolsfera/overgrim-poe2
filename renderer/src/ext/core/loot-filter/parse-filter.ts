import type {
  BlockAction,
  BodyLine,
  FilterBlock,
  FilterDocument,
  StrictnessMarker,
  TextChunk,
} from "./types";

const HEADER = /^(#?)(Show|Hide|Minimal)(\b.*)$/;
const BODY = /^(#?)\t(.*)$/;
const SECTION = /^# \[\[(\d+)\]\]/;

/**
 * Lê um `.filter` em blocos e trechos de texto. Tudo o que é lido volta igual no
 * `serializeFilter`: o parse só dá nome às partes, não normaliza nada.
 */
export function parseFilter(text: string): FilterDocument {
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  const trailingEol = text.endsWith(eol);
  const body = trailingEol ? text.slice(0, -eol.length) : text;
  const rawLines = body.split(eol);

  const items: FilterDocument["items"] = [];
  const keyCount = new Map<string, number>();
  let section = "";
  let text_: TextChunk | null = null;
  let untyped = 0;

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i];
    const header = HEADER.exec(line);

    if (!header) {
      const sec = SECTION.exec(line);

      if (sec) {
        section = sec[1];
      }

      if (!text_) {
        text_ = { kind: "text", lines: [] };
        items.push(text_);
      }

      text_.lines.push(line);
      continue;
    }

    text_ = null;

    const lines: BodyLine[] = [];

    while (i + 1 < rawLines.length) {
      const match = BODY.exec(rawLines[i + 1]);

      if (!match) {
        break;
      }

      lines.push({
        commented: match[1] === "#",
        keyword: match[2].split(/\s/, 1)[0],
        text: match[2],
      });
      i++;
    }

    const headerRest = header[3];
    const meta = parseHeaderMeta(headerRest);
    let key: string;

    if (meta.type) {
      const base = `${meta.type}|${meta.tier ?? ""}`;
      const count = keyCount.get(base) ?? 0;
      keyCount.set(base, count + 1);
      key = `${base}|${count}`;
    } else {
      key = `#${section}|${untyped++}`;
    }

    const block: FilterBlock = {
      kind: "block",
      key,
      section,
      commented: header[1] === "#",
      action: header[2] as BlockAction,
      headerRest,
      lines,
      ...meta,
    };
    items.push(block);
  }

  return { eol, items, trailingEol };
}

function parseHeaderMeta(rest: string): {
  marker?: StrictnessMarker;
  type?: string;
  tier?: string;
} {
  const out: { marker?: StrictnessMarker; type?: string; tier?: string } = {};
  const marker = /(?:^|\s)%([DHR])([SH]?)(\d*)(?=\s|$)/.exec(rest);

  if (marker) {
    out.marker = { kind: marker[1] as StrictnessMarker["kind"] };

    if (marker[2] === "S") {
      out.marker.soft = true;
    }

    if (marker[3]) {
      out.marker.level = Number(marker[3]);
    }
  }

  const type = /\$type->(\S+)/.exec(rest);

  if (type) {
    out.type = type[1];
  }

  const tier = /\$tier->(\S+)/.exec(rest);

  if (tier) {
    out.tier = tier[1];
  }

  return out;
}

export function blocksOf(doc: FilterDocument): FilterBlock[] {
  return doc.items.filter((item): item is FilterBlock => item.kind === "block");
}
