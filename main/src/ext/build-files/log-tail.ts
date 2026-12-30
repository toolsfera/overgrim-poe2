import fs from "fs/promises";
import { guessFileLocation } from "../../host-files/utils";
import { POSSIBLE_PATH } from "../../host-files/client-log-paths";

export interface LogConfig {
  readClientLog: boolean;
  clientLog: string | null;
}

export type LogTail =
  | { ok: true; enabled: false }
  | { ok: true; enabled: true; text: string }
  | { ok: false; error: "log-not-found" | "read-failed" };

/**
 * O fim do `Client.txt`. Respeita a opção de ler o log: desligada, responde
 * `enabled: false` sem abrir o arquivo.
 */
export async function readLogTail(
  config: LogConfig,
  maxBytes: number,
): Promise<LogTail> {
  if (!config.readClientLog) {
    return { ok: true, enabled: false };
  }

  const logPath =
    config.clientLog || (await guessFileLocation(POSSIBLE_PATH)) || null;

  if (!logPath) {
    return { ok: false, error: "log-not-found" };
  }

  let file: fs.FileHandle | undefined;

  try {
    file = await fs.open(logPath, "r");
    const { size } = await file.stat();
    const length = Math.min(size, maxBytes);
    const buffer = Buffer.alloc(length);
    await file.read(buffer, 0, length, size - length);
    return { ok: true, enabled: true, text: buffer.toString("utf8") };
  } catch {
    return { ok: false, error: "read-failed" };
  } finally {
    await file?.close();
  }
}
