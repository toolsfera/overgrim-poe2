import { offerUndo } from "../toast/toast-store";
import { computed } from "vue";
import { useToolStorage } from "../../adapters/host/tool-storage";
import type { AiTopic } from "../../core/ai/contextual-answer";
import type { AiCard, StructuredAnswer } from "../../core/ai/structured-answer";

/** Conversas guardadas por assunto: as mais novas primeiro. */
export const AI_HISTORY_LIMIT = 8;

export interface AiChat {
  question: string;
  answer: StructuredAnswer;
  /** Do que se falava (ex.: o nome do item), quando a tela informa. */
  subject?: string;
  at: number;
}

type History = Partial<Record<AiTopic, AiChat[]>>;

const stored = useToolStorage<History>("ai-history", {});

function isCard(value: unknown): value is AiCard {
  if (!value || typeof value !== "object") {
    return false;
  }

  const card = value as Partial<AiCard>;
  return typeof card.title === "string" && typeof card.kind === "string";
}

function isChat(value: unknown): value is AiChat {
  if (!value || typeof value !== "object") {
    return false;
  }

  const chat = value as Partial<AiChat>;
  return (
    typeof chat.question === "string" &&
    typeof chat.at === "number" &&
    !!chat.answer &&
    typeof chat.answer.summary === "string" &&
    Array.isArray(chat.answer.cards) &&
    chat.answer.cards.every(isCard)
  );
}

export function useAiHistory(topic: () => AiTopic) {
  const chats = computed<AiChat[]>(() => {
    const list = stored.value?.[topic()];
    return Array.isArray(list) ? list.filter(isChat) : [];
  });

  function save(chat: AiChat) {
    const rest = chats.value.filter(
      (old) => old.question !== chat.question || old.subject !== chat.subject,
    );
    stored.value = {
      ...(stored.value ?? {}),
      [topic()]: [chat, ...rest].slice(0, AI_HISTORY_LIMIT),
    };
  }

  function clear() {
    const before = stored.value;
    stored.value = { ...(stored.value ?? {}), [topic()]: [] };
    offerUndo("chats", () => (stored.value = before));
  }

  return { chats, save, clear };
}
