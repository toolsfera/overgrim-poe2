/** Um mod de um anúncio, como o trade manda. */
export interface ListingMod {
  text: string;
  /** 1 = quanto maior, melhor; -1 = quanto menor, melhor. Sem isto, nenhum valor é destacado. */
  better?: 1 | -1;
}

/** Um atributo que muda de anúncio para anúncio: vira coluna da tabela. */
export interface ModColumn {
  key: string;
  /** O texto com `#` no lugar dos números. */
  label: string;
  better?: 1 | -1;
}

export interface ModCell {
  /** "95%", "+17%", "10–20". */
  text: string;
  /** Para ordenar e achar o melhor; faixa vale a média. */
  value: number;
}

export interface ListingTable {
  columns: ModColumn[];
  /** Mods iguais em todos os anúncios: aparecem uma vez só, fora da tabela. */
  same: string[];
  /** Por anúncio, o valor de cada coluna (na ordem de `columns`) e o que não coube em nenhuma. */
  rows: Array<{ cells: Array<ModCell | undefined>; rest: string[] }>;
}

const NUMBER = /[+-]?\d+(?:[.,]\d+)?/g;
/** Mais colunas que isto não cabem com o preço, o vendedor e o botão. */
const MAX_COLUMNS = 5;
/** Um atributo vira coluna quando está em pelo menos esta parte dos anúncios. */
const MIN_SHARE = 0.6;

function modTemplate(text: string): string {
  return text.replace(NUMBER, "#").trim();
}

/** "1 espaço" e "2 espaços" são o mesmo atributo. */
const groupKey = (text: string) =>
  modTemplate(text).replace(/(\p{L}{3,})s(?!\p{L})/gu, "$1");

function cellOf(text: string): ModCell | undefined {
  const found = [...text.matchAll(NUMBER)];

  if (!found.length) {
    return undefined;
  }

  const values = found.map((match) => Number(match[0].replace(",", ".")));
  const last = found[found.length - 1];
  const percent = text[last.index + last[0].length] === "%" ? "%" : "";
  return {
    text: found.map((match) => match[0]).join("–") + percent,
    value: values.reduce((sum, value) => sum + value, 0) / values.length,
  };
}

/**
 * Anúncios da mesma coisa repetem os mods e mudam só os números. Separa o que muda (colunas, para
 * comparar de cima a baixo) do que é igual em todos; o que aparece em poucos fica no próprio anúncio.
 */
export function listingTable(
  listings: readonly (readonly ListingMod[])[],
): ListingTable {
  const byRow = listings.map((mods) => {
    const map = new Map<string, ListingMod>();
    const extra: string[] = [];

    for (const mod of mods) {
      const key = groupKey(mod.text);

      if (map.has(key)) {
        extra.push(mod.text);
      } else {
        map.set(key, mod);
      }
    }

    return { map, extra };
  });
  const seen = new Map<string, { texts: string[]; better?: 1 | -1 }>();

  for (const { map } of byRow) {
    for (const [key, mod] of map) {
      const entry = seen.get(key) ?? { texts: [], better: mod.better };
      entry.texts.push(mod.text);
      seen.set(key, entry);
    }
  }

  const same: string[] = [];
  const columns: ModColumn[] = [];
  const placed = new Set<string>();

  // Com um anúncio só não há o que comparar: os mods ficam nele.
  if (listings.length > 1) {
    for (const [key, { texts, better }] of seen) {
      if (texts.length === listings.length && new Set(texts).size === 1) {
        same.push(texts[0]);
      } else if (
        key.includes("#") &&
        texts.length >= listings.length * MIN_SHARE &&
        columns.length < MAX_COLUMNS
      ) {
        columns.push({ key, label: modTemplate(texts[0]), better });
      } else {
        continue;
      }

      placed.add(key);
    }
  }

  return {
    columns,
    same,
    rows: byRow.map(({ map, extra }) => ({
      cells: columns.map(({ key }) => {
        const mod = map.get(key);
        return mod && cellOf(mod.text);
      }),
      rest: [
        ...[...map].flatMap(([key, mod]) =>
          placed.has(key) ? [] : [mod.text],
        ),
        ...extra,
      ],
    })),
  };
}

/** O melhor valor de cada coluna; `undefined` se todos empatam ou não se sabe o que é melhor. */
export function bestValues(table: ListingTable): Array<number | undefined> {
  return table.columns.map(({ better }, i) => {
    const values = table.rows.flatMap((row) => row.cells[i]?.value ?? []);

    if (!better || new Set(values).size < 2) {
      return undefined;
    }

    return better > 0 ? Math.max(...values) : Math.min(...values);
  });
}
