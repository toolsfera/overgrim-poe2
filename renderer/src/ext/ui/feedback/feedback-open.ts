import { FEEDBACK_URL } from "@ipc/ext/feedback";

/** Sem o endereço do site, só quem desenvolve vê o botão. */
export const FEEDBACK_ON = FEEDBACK_URL !== null || import.meta.env.DEV;
