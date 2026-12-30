import type { BuilderTerm } from "../settings/addon-settings";
import { escapeRegex, statFragment } from "./game-search";

export type { BuilderTerm };

/** Linha de stat já no idioma do jogo, com as outras linhas que não podem casar. */
export interface StatText {
  text: string;
  others: string[];
}

export type TermResult =
  | { ok: true; fragment: string }
  | { ok: false; error: "empty" | "invalid-regex" | "missing-stat" };

/** Aspas fecham o termo na caixa do jogo: nunca entram no trecho. */
function clean(value: string): string {
  return value.replace(/"/g, "").trim();
}

/**
 * Trecho de um termo do montador. Texto vira literal (sem caixa); regex vai
 * como foi escrita, se for válida; stat usa a linha do jogo e o mínimo.
 */
export function termFragment(
  term: BuilderTerm,
  resolveStat: (ref: string) => StatText | undefined,
): TermResult {
  if (term.kind === "stat") {
    const stat = resolveStat(term.value);

    if (!stat) {
      return { ok: false, error: "missing-stat" };
    }

    const fragment = statFragment(stat.text, stat.others, term.min);
    return fragment ? { ok: true, fragment } : { ok: false, error: "empty" };
  }

  let value = clean(term.value);

  // O "!" é do papel "não pode ter", não do termo.
  if (term.role === "none") {
    value = value.replace(/^!+/, "").trim();
  }

  if (!value) {
    return { ok: false, error: "empty" };
  }

  if (term.kind === "text") {
    return { ok: true, fragment: escapeRegex(value.toLowerCase()) };
  }

  return isValidRegex(value)
    ? { ok: true, fragment: value }
    : { ok: false, error: "invalid-regex" };
}

/**
 * Junta os trechos: cada "precisa ter" é um termo entre aspas, os "um destes"
 * viram um só termo com `|` e os "não pode ter" um termo `"!a|b"`.
 */
export function buildFromTerms(
  parts: Array<{ role: BuilderTerm["role"]; fragment: string }>,
): string {
  const termsOf = (role: BuilderTerm["role"]) =>
    parts
      .filter((part) => part.role === role && part.fragment)
      .map((part) => part.fragment);
  const terms = termsOf("all").map((text) => `"${text}"`);
  const any = termsOf("any");

  if (any.length) {
    terms.push(`"${any.join("|")}"`);
  }

  const none = termsOf("none");

  if (none.length) {
    terms.push(`"!${none.join("|")}"`);
  }

  return terms.join(" ");
}

function isValidRegex(pattern: string): boolean {
  try {
    return RegExp(pattern, "i") instanceof RegExp;
  } catch {
    return false;
  }
}
