import {
  readAddonSettings,
  type AddonSettings,
} from "../../../../ipc/ext/addon-settings";
import { parseJson } from "./router";

/** Conteúdo atual do arquivo de config do EE2 (JSON), ou `null` se não existe. */
export type LoadConfig = () => Promise<string | null>;

function readObject(contents: string | null): Record<string, unknown> {
  const parsed = parseJson(contents ?? "{}");
  return typeof parsed === "object" && parsed !== null
    ? (parsed as Record<string, unknown>)
    : {};
}

/** A chave `ext` da config salva; qualquer problema nela vira os padrões. */
export async function savedAddonSettings(
  loadConfig: LoadConfig,
): Promise<AddonSettings> {
  return readAddonSettings(readObject(await loadConfig()).ext);
}

/** Opções de log do EE2 na config salva; sem config ou inválida, log desligado. */
export async function savedLogConfig(
  loadConfig: LoadConfig,
): Promise<{ readClientLog: boolean; clientLog: string | null }> {
  const { readClientLog, clientLog } = readObject(await loadConfig());
  return {
    readClientLog: readClientLog === true,
    clientLog: typeof clientLog === "string" ? clientLog : null,
  };
}
