import { AI_PROMPT_PLACEHOLDER } from "../../../../ipc/ext/addon-settings";

/**
 * Linha de comando do Windows: 32.767 caracteres no total. Folga para o executável e
 * os outros argumentos (e o escape de aspas que o Node acrescenta).
 */
export const MAX_PROMPT_ARG_CHARS = 30_000;

export type PromptDelivery =
  { ok: true; args: string[]; input: string } | { ok: false; detail: string };

/**
 * Onde o pedido vai: no lugar do marcador `{prompt}`, se algum argumento o tiver,
 * com o stdin vazio; senão, inteiro no stdin.
 */
export function deliverPrompt(args: string[], prompt: string): PromptDelivery {
  if (!args.some((arg) => arg.includes(AI_PROMPT_PLACEHOLDER))) {
    return { ok: true, args, input: prompt };
  }

  if (prompt.length > MAX_PROMPT_ARG_CHARS) {
    return {
      ok: false,
      detail: `prompt too long to pass as an argument (${prompt.length} > ${MAX_PROMPT_ARG_CHARS} chars)`,
    };
  }

  return {
    ok: true,
    args: args.map((arg) => arg.split(AI_PROMPT_PLACEHOLDER).join(prompt)),
    input: "",
  };
}
