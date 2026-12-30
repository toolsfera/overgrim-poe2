import { err, ok, type Result } from "neverthrow";
import { Host } from "@/web/background/IPC";

/** Código de build com folga; uma página inteira por engano passa disso. */
const MAX_CHARS = 2_000_000;

/** Baixa o código puro de um site da lista (`ipc/ext/build-links.ts`) pelo proxy do app. */
export async function downloadBuildCode(
  url: string,
): Promise<Result<string, string>> {
  try {
    const response = await Host.proxy(url);

    if (!response.ok) {
      return err(`HTTP ${response.status}`);
    }

    const text = (await response.text()).trim();

    if (!text || text.length > MAX_CHARS) {
      return err("empty response");
    }

    return ok(text);
  } catch (error) {
    return err(error instanceof Error ? error.message : String(error));
  }
}
