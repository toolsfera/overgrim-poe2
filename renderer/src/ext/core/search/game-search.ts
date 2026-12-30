/**
 * Monta textos para a caixa de busca do jogo (stash, vendedor, dispositivo de
 * mapas). Regras da busca do PoE 2: termos separados por espaço precisam todos
 * casar; entre aspas vale regex (`.`, `\d`, `[..]`, `(a|b)`, `.*`); `|` dentro
 * das aspas é "ou"; `"!a|b"` exclui o que casar com a ou b; não liga para caixa.
 * A busca casa com o texto no idioma do jogo, então os trechos saem dos dados
 * do EE2 no idioma escolhido.
 */

const REGEX_SPECIAL = /[.*+?^${}()|[\]\\]/g;

export function escapeRegex(text: string): string {
  return text.replace(REGEX_SPECIAL, "\\$&");
}

function digitClass(low: number, high: number): string {
  if (low === 0 && high === 9) {
    return "\\d";
  }

  if (low === high) {
    return String(low);
  }

  if (high - low === 1) {
    return `[${low}${high}]`;
  }

  return `[${low}-${high}]`;
}

const group = (alts: string[]) =>
  alts.length === 1 ? alts[0] : `(${alts.join("|")})`;

/**
 * Regex de um número inteiro maior ou igual a `min`. Casa com o fim do número
 * (o trecho depois dele, como "%", fecha a conta): qualquer número com mais
 * dígitos já é maior, e com os mesmos dígitos o próprio número é comparado.
 * Sem mínimo útil (0 ou 1), qualquer número.
 */
export function numberAtLeast(min: number): string {
  const minimum = Math.min(999, Math.floor(min));

  if (!(minimum > 1)) {
    return "\\d+";
  }

  const digits = String(minimum);
  const len = digits.length;
  const alts: string[] = [];

  for (let i = 0; i < len; i++) {
    const value = Number(digits[i]);
    const low = i === len - 1 ? value : value + 1;

    if (low > 9) {
      continue;
    }

    alts.push(
      digits.slice(0, i) + digitClass(low, 9) + "\\d".repeat(len - 1 - i),
    );
  }

  alts.push("\\d".repeat(len + 1));
  return group(alts);
}

/** Regex de um inteiro entre `min` e `max` (inclusive), para o nível da pedra-guia. */
export function numberInRange(min: number, max: number): string {
  const byPrefix = new Map<string, number[]>();

  for (let value = Math.max(0, min); value <= max; value++) {
    const text = String(value);
    const prefix = text.slice(0, -1);
    const list = byPrefix.get(prefix) ?? [];
    list.push(Number(text.at(-1)));
    byPrefix.set(prefix, list);
  }

  const alts: string[] = [];

  for (const [prefix, lasts] of byPrefix) {
    // Sequências contínuas viram uma classe: 0..6 → [0-6].
    let start = lasts[0];

    for (let i = 1; i <= lasts.length; i++) {
      if (i < lasts.length && lasts[i] === lasts[i - 1] + 1) {
        continue;
      }

      alts.push(prefix + digitClass(start, lasts[i - 1]));
      start = lasts[i];
    }
  }

  return alts.length ? group(alts) : "";
}

const letters = (text: string) => text.replace(/[^\p{L}]/gu, "").length;

/**
 * O trecho mais curto de `text` (palavras seguidas) que não aparece em nenhum
 * outro texto de `others`, para a busca achar este mod e não os parecidos
 * ("movimento aumentada" e não "movimento reduzida"). Sem trecho único, o
 * texto inteiro.
 */
export function distinctiveChunk(text: string, others: string[]): string {
  // A busca casa linha a linha: o trecho não atravessa quebra de linha.
  const lines = text
    .toLowerCase()
    .split("\n")
    .map((line) => line.trim().split(/\s+/).filter(Boolean));
  const lowered = others.map((other) => other.toLowerCase());
  const longest = Math.max(0, ...lines.map((line) => line.length));

  for (let size = 1; size <= longest; size++) {
    let best: string | undefined;

    for (const words of lines) {
      for (let i = 0; i + size <= words.length; i++) {
        const chunk = words.slice(i, i + size).join(" ");

        if (letters(chunk) < 5 || chunk.includes("#")) {
          continue;
        }

        if (lowered.some((text) => text.includes(chunk))) {
          continue;
        }

        if (!best || chunk.length < best.length) {
          best = chunk;
        }
      }
    }

    if (best) {
      return best;
    }
  }

  const first = lines.find((line) => line.length) ?? [];
  return first.filter((text) => !text.includes("#")).join(" ");
}

/**
 * Trecho de busca para uma linha de stat do jogo ("Velocidade de movimento
 * aumentada em #%"), com valor mínimo opcional. `others` são as linhas
 * parecidas que não podem casar.
 */
export function statFragment(
  template: string,
  others: string[],
  min?: number,
): string {
  const parts = template.split("#");
  const holes = parts.length - 1;

  if (min === undefined || holes !== 1) {
    // Com o "#" no lugar: sem ele, "em #%" viraria "em %", que não existe no item.
    return escapeRegex(distinctiveChunk(template, others));
  }

  const [before, after] = parts;
  // "%" e afins colados no número fecham o número na busca.
  const stuck = /^\S*/.exec(after)?.[0] ?? "";
  const number = numberAtLeast(min) + escapeRegex(stuck.toLowerCase());

  if (letters(before) >= 5) {
    return `${escapeRegex(distinctiveChunk(before, others))}.*${number}`;
  }

  const rest = after.slice(stuck.length);

  if (letters(rest) < 5) {
    return number;
  }

  return `${number}.*${escapeRegex(distinctiveChunk(rest, others))}`;
}

/**
 * Trecho para uma propriedade da pedra-guia ("Raridade de Itens: +45%"): a
 * parte única do rótulo e o valor mínimo em porcentagem.
 */
export function propertyFragment(
  label: string,
  others: string[],
  min: number,
): string {
  const chunk = distinctiveChunk(label.trim(), others);
  return `${escapeRegex(chunk)}.*${numberAtLeast(min)}%`;
}

/**
 * Nível da pedra-guia pelo nome da base ("Pedra-guia (Nível #)"): a palavra
 * antes do número e o que vem colado depois, como o ")".
 */
export function tierFragment(
  nameTemplate: string,
  min: number,
  max: number,
): string {
  const [before, after = ""] = nameTemplate.split("#");
  const word = before.trim().split(/\s+/).pop() ?? "";
  const label = word.replace(/^[^\p{L}]+/u, "").toLowerCase();
  const stuck = /^\S*/.exec(after)?.[0] ?? "";
  return `${escapeRegex(label)} ${numberInRange(min, max)}${escapeRegex(stuck)}`;
}

export type SearchMode = "all" | "any";

/**
 * Junta os trechos numa busca: "todos" vira um termo entre aspas por trecho,
 * "qualquer" vira um só termo com `|`. Exclusões vão num termo `"!a|b"`.
 */
export function buildSearch(opts: {
  include: string[];
  mode: SearchMode;
  exclude?: string[];
  extra?: string[];
}): string {
  const terms: string[] = [];
  const include = opts.include.filter(Boolean);

  if (include.length) {
    if (opts.mode === "any") {
      terms.push(`"${include.join("|")}"`);
    } else {
      terms.push(...include.map((text) => `"${text}"`));
    }
  }

  for (const text of opts.extra ?? []) {
    if (text) {
      terms.push(text);
    }
  }

  const exclude = (opts.exclude ?? []).filter(Boolean);

  if (exclude.length) {
    terms.push(`"!${exclude.join("|")}"`);
  }

  return terms.join(" ");
}
