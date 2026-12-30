import { aiAnswerText } from "./contextual-answer";

/**
 * Resposta da IA em dados, para a tela desenhar cartões em vez de um bloco de texto.
 * O pedido descreve o JSON; a leitura aceita cerca de código e texto em volta e, se
 * não achar JSON válido, devolve o texto limpo como um resumo só.
 */

export type AiCardKind = "step" | "risk" | "tip";

export interface AiCard {
  kind: AiCardKind;
  title: string;
  detail: string;
  /** Moeda, essência, presságio ou item citado, quando o cartão é sobre um. */
  item?: string;
}

export interface StructuredAnswer {
  summary: string;
  cards: AiCard[];
}

const KINDS: readonly AiCardKind[] = ["step", "risk", "tip"];
const MAX_CARDS = 8;
const MAX_TITLE = 120;
const MAX_DETAIL = 600;

/** Instrução que vai no fim do pedido: o formato exato da resposta. */
export function structuredFormatInstructions(maxCards = MAX_CARDS): string {
  return [
    "Reply with ONLY one JSON object, no code fence and no text around it, in this shape:",
    '{"summary": string, "cards": [{"kind": "step" | "risk" | "tip", "title": string, "detail": string, "item"?: string}]}',
    `"summary" is one or two sentences. Use at most ${maxCards} cards; "step" cards are ordered actions, "risk" cards are what can go wrong, "tip" cards are extra advice.`,
    '"item" is the exact in-game name of the currency, essence, omen or item the card is about, when there is one.',
  ].join("\n");
}
export const STRUCTURED_FORMAT_INSTRUCTIONS = structuredFormatInstructions();

export function parseStructuredAnswer(
  output: string,
  maxCards = MAX_CARDS,
): StructuredAnswer {
  const parsed = firstJsonObject(output);
  const answer = parsed ? readAnswer(parsed, maxCards) : undefined;

  if (answer && (answer.summary || answer.cards.length)) {
    return answer;
  }

  return { summary: aiAnswerText(output), cards: [] };
}

function readAnswer(
  value: unknown,
  maxCards: number,
): StructuredAnswer | undefined {
  if (!value || typeof value !== "object") {
    return undefined;
  }

  const root = value as Record<string, unknown>;
  const summary = text(root.summary, MAX_DETAIL);
  const cards = Array.isArray(root.cards)
    ? root.cards.flatMap(readCard).slice(0, maxCards)
    : [];
  return { summary, cards };
}

function readCard(value: unknown): AiCard[] {
  if (!value || typeof value !== "object") {
    return [];
  }

  const card = value as Record<string, unknown>;
  const title = text(card.title, MAX_TITLE);
  const detail = text(card.detail, MAX_DETAIL);

  if (!title && !detail) {
    return [];
  }

  const kind = KINDS.includes(card.kind as AiCardKind)
    ? (card.kind as AiCardKind)
    : "tip";
  const item = text(card.item, MAX_TITLE);
  return [{ kind, title, detail, ...(item ? { item } : {}) }];
}

function text(value: unknown, limit: number): string {
  return typeof value === "string" ? aiAnswerText(value, limit) : "";
}

/** O primeiro objeto JSON válido do texto (pula cerca de código e conversa em volta). */
export function firstJsonObject(output: string): unknown {
  const source = output.slice(0, 200_000);

  for (
    let start = source.indexOf("{");
    start !== -1;
    start = source.indexOf("{", start + 1)
  ) {
    const end = matchingBrace(source, start);

    if (end === -1) {
      return undefined;
    }

    try {
      return JSON.parse(source.slice(start, end + 1));
    } catch {
      // Tenta a próxima chave.
    }
  }

  return undefined;
}

function matchingBrace(source: string, start: number): number {
  let depth = 0;
  let inString = false;

  for (let i = start; i < source.length; i++) {
    const text = source[i];

    if (inString) {
      if (text === "\\") {
        i++;
      } else if (text === '"') {
        inString = false;
      }
    } else if (text === '"') {
      inString = true;
    } else if (text === "{") {
      depth++;
    } else if (text === "}" && --depth === 0) {
      return i;
    }
  }

  return -1;
}
