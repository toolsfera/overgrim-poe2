import fs from "fs/promises";
import path from "path";
import { POSSIBLE_PATH } from "../../host-files/client-log-paths";
import { guessFileLocation } from "../../host-files/utils";
import {
  gameLanguageFromConfig,
  type GameLanguage,
} from "../../../../ipc/ext/game-language";

/** Lido na hora: o jogo regrava o arquivo quando a pessoa troca o idioma. */
export async function readGameLanguage(
  /** O caminho escolhido em Configurações; vazio usa o padrão do jogo. */
  configured: unknown,
  documentsDir: string,
): Promise<GameLanguage | null> {
  const file =
    typeof configured === "string" && configured
      ? configured
      : path.join(
          documentsDir,
          "My Games",
          "Path of Exile 2",
          "poe2_production_Config.ini",
        );
  try {
    return gameLanguageFromConfig(await fs.readFile(file, "utf8"));
  } catch {
    return null;
  }
}

/** O log do jogo existe no caminho escolhido ou num dos lugares de sempre? */
export async function hasClientLog(
  configured: unknown,
  places: readonly string[] = POSSIBLE_PATH,
): Promise<boolean> {
  return !!(await guessFileLocation(
    typeof configured === "string" && configured ? [configured] : places,
  ));
}
