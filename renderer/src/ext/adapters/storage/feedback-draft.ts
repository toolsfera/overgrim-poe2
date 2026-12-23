import { FEEDBACK_KINDS, type FeedbackDraft } from "@ipc/ext/feedback";

const STORAGE_KEY = "poe2-addon:feedback-draft";

/** O log não entra: é grande e envelhece; na hora de enviar vale o de agora. */
export type SavedDraft = Omit<FeedbackDraft, "log" | "area">;

export function newDraft(contact = ""): SavedDraft {
  return {
    id: crypto.randomUUID(),
    kind: "bug",
    message: "",
    contact,
    canPublish: false,
    itemText: "",
  };
}

function defaultStorage(): Storage | undefined {
  return typeof localStorage === "undefined" ? undefined : localStorage;
}

/** O que a pessoa escreveu e não conseguiu enviar continua aqui. */
export function loadDraft(storage = defaultStorage()): SavedDraft {
  const fresh = newDraft();
  try {
    const raw = JSON.parse(storage?.getItem(STORAGE_KEY) ?? "{}") as Partial<
      Record<keyof SavedDraft, unknown>
    >;
    const text = (value: unknown) => (typeof value === "string" ? value : "");
    return {
      id: text(raw.id) || fresh.id,
      kind: FEEDBACK_KINDS.find((kind) => kind === raw.kind) ?? fresh.kind,
      message: text(raw.message),
      contact: text(raw.contact),
      canPublish: raw.canPublish === true,
      itemText: text(raw.itemText),
    };
  } catch {
    return fresh;
  }
}

export function saveDraft(draft: SavedDraft, storage = defaultStorage()): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Cota cheia: o texto continua na janela aberta.
  }
}
