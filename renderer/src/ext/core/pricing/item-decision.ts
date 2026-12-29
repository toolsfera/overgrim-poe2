import type { AnswerKey, AnswerTone, SwapLevel } from "../crafting/item-answer";
import type { OrbAdvice } from "../crafting/orb-advice";
import type { DestinationKind } from "./item-destination";

/**
 * A conclusão das três telas do item (build, craft e preço) em uma frase só. Cada tela
 * sozinha responde a sua parte; abertas juntas, três respostas para a mesma peça confundem.
 */
export type DecisionAction =
  "equip" | "craft" | "gamble" | "keep" | "stay" | "discard" | DestinationKind;
export type DecisionReason =
  | "empty"
  | "better"
  | "potential"
  | "even"
  | "worse"
  | "build"
  | "maybe-sells"
  | "worn"
  | "none";

export interface ItemDecision {
  action: DecisionAction;
  reason: DecisionReason;
  /** Vale pouco no mercado: entra no motivo junto da comparação. */
  cheap: boolean;
  tone: AnswerTone;
}

export interface DecisionInput {
  answer?: AnswerKey;
  swap?: SwapLevel;
  /** Há uma build carregada: só com ela dá para dizer que um mod serve. */
  hasBuild?: boolean;
  /** É uma das peças que o personagem já usa. */
  worn?: boolean;
  orb?: OrbAdvice;
  destination?: DestinationKind;
}

/** Destinos de quem não vale anunciar. */
const DISPOSAL = new Set<DestinationKind>(["salvage", "disenchant", "gold"]);

export function isDisposal(kind: DestinationKind | undefined): boolean {
  return !!kind && DISPOSAL.has(kind);
}

export function itemDecision(input: DecisionInput): ItemDecision | undefined {
  const { answer, swap, orb, destination } = input;

  if (!answer && !destination) {
    return undefined;
  }

  const cheap = isDisposal(destination);

  // O que está no corpo não vai para a venda nem para o lixo.
  if (input.worn) {
    return orb === "go"
      ? { action: "craft", reason: "worn", cheap: false, tone: "go" }
      : { action: "stay", reason: "worn", cheap: false, tone: "maybe" };
  }

  if (swap === "empty" || swap === "better") {
    return { action: "equip", reason: swap, cheap: false, tone: "go" };
  }

  const reason: DecisionReason =
    swap === "even" || swap === "worse" ? swap : "none";

  if (destination === "trade") {
    return { action: "trade", reason, cheap, tone: "go" };
  }

  if (orb === "go") {
    return { action: "craft", reason: "potential", cheap: false, tone: "go" };
  }

  if (destination === "check-price") {
    return { action: "check-price", reason, cheap, tone: "maybe" };
  }

  if (orb === "risky") {
    return {
      action: "gamble",
      reason: "potential",
      cheap: false,
      tone: "maybe",
    };
  }

  // Sem peça para comparar, o que serve à build não vai para o lixo.
  if (answer === "good_fit" || answer === "craft" || answer === "keep") {
    return {
      action: "keep",
      reason: input.hasBuild ? "build" : "maybe-sells",
      cheap: false,
      tone: "maybe",
    };
  }

  if (destination) {
    return { action: destination, reason, cheap, tone: "no" };
  }

  return answer === "discard"
    ? { action: "discard", reason, cheap: true, tone: "no" }
    : { action: "stay", reason, cheap: false, tone: "maybe" };
}
