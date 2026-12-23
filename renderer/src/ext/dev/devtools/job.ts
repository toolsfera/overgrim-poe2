/** O que a tela e o servidor de desenvolvimento trocam sobre um comando. */
export const DEV_ROUTE = "/__dev/";

export interface CommandInfo {
  id: string;
  label: string;
  hint: string;
}

export interface JobStatus {
  id: string;
  label: string;
  state: "running" | "passed" | "failed" | "stopped";
  /** O passo de agora, com mais de um. */
  step: string | null;
  failed: string[];
  output: string;
  startedAt: number;
  endedAt: number | null;
}
