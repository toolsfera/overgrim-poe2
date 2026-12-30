import fs from "fs/promises";
import { guessFileLocation } from "../../host-files/utils";
import { POSSIBLE_PATH } from "../../host-files/client-log-paths";
import type { LogConfig } from "../build-files/log-tail";

/** O jogo escreve isto toda vez que abre: `User agent: PoE poe2_production/tags/1.0.0c Windows x64`. */
const TAG = /\[HTTP2\] User agent: PoE poe2_production\/tags\/(\S+)/g;
const CHUNK = 1024 * 1024;
/** Uma linha partida entre duas leituras cabe nesta sobra. */
const OVERLAP = 512;

/**
 * A versão do jogo instalado, pela última vez que ele abriu. A primeira leitura vai do fim do log
 * para o começo até achar; as seguintes só olham o que foi escrito depois.
 */
export class InstalledGame {
  private known: { path: string; size: number; version: string | null } | null =
    null;

  async read(config: LogConfig): Promise<string | null> {
    if (!config.readClientLog) {
      return null;
    }

    const path =
      config.clientLog || (await guessFileLocation(POSSIBLE_PATH)) || null;

    if (!path) {
      return null;
    }

    let file: fs.FileHandle | undefined;

    try {
      file = await fs.open(path, "r");
      const { size } = await file.stat();
      const known =
        this.known?.path === path && this.known.size <= size
          ? this.known
          : null;
      const from = known ? Math.max(0, known.size - OVERLAP) : 0;
      const version = await lastTag(file, from, size);
      this.known = { path, size, version: version ?? known?.version ?? null };
      return this.known.version;
    } catch {
      return this.known?.version ?? null;
    } finally {
      await file?.close();
    }
  }
}

async function lastTag(
  file: fs.FileHandle,
  from: number,
  size: number,
): Promise<string | null> {
  for (let end = size; end > from; end -= CHUNK) {
    const start = Math.max(from, end - CHUNK);
    const buffer = Buffer.alloc(Math.min(size, end + OVERLAP) - start);
    await file.read(buffer, 0, buffer.length, start);
    const tags = [...buffer.toString("latin1").matchAll(TAG)];
    const last = tags[tags.length - 1];

    if (last) {
      return last[1];
    }
  }

  return null;
}
