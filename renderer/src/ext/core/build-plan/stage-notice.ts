/** Quanto tempo "Lembrar depois" cala o aviso da etapa. */
export const SNOOZE_HOURS = 4;

export interface StageNoticeMemory {
  /** Etapa que já apareceu sozinha por cima do jogo. */
  announced?: string;
  /** "Lembrar depois": vale só para a etapa em que foi clicado. */
  snoozed?: { stage: string; until: number };
}

/** A etapa de gemas e o respec que o aviso mostra. Mudou uma delas, é outro aviso. */
export const stageId = (min?: number, respecLevel?: number) =>
  `${min ?? 0}|${respecLevel ?? 0}`;

export const isSnoozed = (
  memory: StageNoticeMemory,
  stage: string,
  now: number,
) => memory.snoozed?.stage === stage && now < memory.snoozed.until;

/** Aparece sozinho uma vez por etapa, mesmo que o app feche e abra. */
export const shouldAnnounce = (
  memory: StageNoticeMemory,
  stage: string,
  now: number,
) => memory.announced !== stage && !isSnoozed(memory, stage, now);

export const snooze = (stage: string, now: number) => ({
  stage,
  until: now + SNOOZE_HOURS * 60 * 60 * 1000,
});
