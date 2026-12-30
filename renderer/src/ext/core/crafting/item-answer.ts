import type { CompareVerdict } from "../build-checker/item-compare";
import type { ValueLevel } from "./base-value";

/**
 * A resposta do Ctrl+E em uma frase: fico com o item ou não? Junta o encaixe na
 * build, a troca contra a peça equipada e o valor de mercado. A troca manda: peça pior
 * que a atual nunca sai como "boa".
 */
export type FitLevel = "good" | "some" | "none";
/** `empty` = o personagem não tem nada no lugar. */
export type SwapLevel = CompareVerdict | "empty";

export type AnswerKey =
  | "equip"
  | "swap"
  | "even"
  | "sell"
  | "craft"
  | "no_swap"
  | "unrated"
  | "discard"
  | "work"
  | "keep"
  | "good_fit";

export type AnswerTone = "go" | "maybe" | "no";

export interface ItemAnswerInput {
  fit?: FitLevel;
  swap?: SwapLevel;
  build?: ValueLevel;
  market?: ValueLevel;
  /** Inacabada, mas craftada pode passar a peça em uso. */
  potential?: boolean;
}

export interface ItemAnswer {
  key: AnswerKey;
  tone: AnswerTone;
}

export function itemAnswer(input: ItemAnswerInput): ItemAnswer {
  const marketKeep = input.market === "keep";

  if (input.swap === "empty") {
    return { key: "equip", tone: "go" };
  }

  if (input.swap === "better") {
    return { key: "swap", tone: "go" };
  }

  // Ainda não é melhor, mas mandar descartar esconderia o que ela pode virar.
  if (input.potential && input.swap) {
    return { key: "work", tone: "maybe" };
  }

  if (input.swap === "even") {
    return { key: "even", tone: "maybe" };
  }

  if (input.swap === "worse") {
    if (!input.market) {
      return { key: "no_swap", tone: "no" };
    }

    if (marketKeep || input.market === "maybe") {
      return { key: "sell", tone: "maybe" };
    }

    return { key: "discard", tone: "no" };
  }

  // Sem personagem para comparar: encaixe e valor.
  if (input.fit === "good") {
    return { key: "good_fit", tone: "go" };
  }

  if (marketKeep) {
    return { key: "sell", tone: "maybe" };
  }

  if (input.build === "keep") {
    return { key: "craft", tone: "maybe" };
  }

  if (input.build === "maybe" || input.market === "maybe") {
    return { key: "keep", tone: "maybe" };
  }

  if (!input.market) {
    return { key: "unrated", tone: "maybe" };
  }

  return { key: "discard", tone: "no" };
}

/** Vale gastar orbs nela: guardar por algum lado e não é pior que a atual. */
export function worthCrafting(input: ItemAnswerInput): boolean {
  if (input.potential) {
    return true;
  }

  return (
    input.swap !== "worse" &&
    (input.build === "keep" ||
      input.build === "maybe" ||
      input.market === "keep" ||
      input.market === "maybe")
  );
}
