/**
 * Contrato da rota de IA entre o renderer e o processo main (SPEC D6).
 *
 * O renderer manda só o texto do pedido. O comando, os argumentos e o tempo limite
 * vêm da config salva, lida pelo main: uma requisição nunca escolhe o que executar.
 */
export const EXT_API_PREFIX = "/ext-api/";
export const AI_RUN_ROUTE = "/ext-api/ai/run";

/**
 * Cabeçalho obrigatório nas rotas do addon. Um site aberto no navegador não consegue
 * enviá-lo para 127.0.0.1 sem um preflight de CORS, que o servidor nunca aprova.
 */
export const EXT_CLIENT_HEADER = "x-overgrim-client";

/** Tamanho máximo do pedido, em caracteres. */
export const AI_MAX_PROMPT_CHARS = 64_000;
/** Tamanho máximo da resposta guardada, em bytes. */
export const AI_MAX_OUTPUT_BYTES = 1_000_000;

/** Pesquisa na web demora mais que uma pergunta: o mínimo de tempo dela, em segundos. */
export const AI_RESEARCH_SECONDS = 600;

export interface AiRunRequest {
  prompt: string;
  /** O pedido pesquisa na web; só muda a espera, nunca o que é executado. */
  research?: boolean;
}

export type AiRunError =
  | { kind: "disabled" }
  | { kind: "not-configured" }
  | { kind: "bad-request"; detail: string }
  | { kind: "spawn-failed"; detail: string }
  | { kind: "timeout"; seconds: number }
  | { kind: "exit-code"; code: number | null; stderr: string }
  | { kind: "output-too-large" };

export type AiRunResponse =
  { ok: true; output: string } | { ok: false; error: AiRunError };
