import {
  lastLevelUp,
  type CurrentCharacterResponse,
} from "../../../../ipc/ext/current-character";
import { readLogTail, type LogConfig } from "./log-tail";

/**
 * Quanto do fim do log ler. Uma sessão longa sem subir de nível escreve bem menos que
 * isso; ler o arquivo inteiro (centenas de MB em contas antigas) não vale a pena.
 */
const TAIL_BYTES = 8 * 1024 * 1024;

/** Personagem atual pelo fim do `Client.txt`. */
export async function readCurrentCharacter(
  config: LogConfig,
): Promise<CurrentCharacterResponse> {
  const tail = await readLogTail(config, TAIL_BYTES);

  if (!tail.ok || !tail.enabled) {
    return tail;
  }

  return { ok: true, enabled: true, character: lastLevelUp(tail.text) };
}
