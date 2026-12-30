import { createHash } from "crypto";
import fs from "fs/promises";
import path from "path";
import type { BuildFileEntry } from "../../../../ipc/ext/build-files";

/**
 * O PoB grava em `poe_api_response.json` o personagem que acabou de baixar, antes de a pessoa salvar
 * a build. Lendo esse arquivo, um clique em "Import" no PoB já atualiza o app.
 */
const FILE = "poe_api_response.json";
const MAX_BYTES = 5_000_000;

export interface PobImport {
  character: { name: string } & Record<string, unknown>;
  modifiedMs: number;
}

function readImport(value: unknown): PobImport["character"] | null {
  const { character } = (value ?? {}) as {
    character?: Partial<PobImport["character"]> | null;
  };
  return typeof character?.name === "string" &&
    Array.isArray(character.equipment) &&
    Array.isArray(character.skills) &&
    typeof character.passives === "object"
    ? (character as PobImport["character"])
    : null;
}

/** A build é deste personagem? O PoB guarda nela só o SHA-1 do nome. */
export function isBuildOf(xml: string, name: string): boolean {
  const saved = /<Import\b[^>]*\blastCharacterHash="([0-9a-f]+)"/i.exec(xml);
  return (
    saved?.[1].toLowerCase() === createHash("sha1").update(name).digest("hex")
  );
}

export class CharacterImports {
  private last: PobImport | null = null;
  private seen = "";
  private restored = false;
  private readonly owners = new Map<string, boolean>();

  /** `copy`: onde guardar o último; o PoB usa o mesmo arquivo para outras respostas. */
  constructor(private readonly copy: string) {}

  /** O último personagem que o PoB baixou, se algum. */
  async latest(pobDir: string): Promise<PobImport | null> {
    if (!this.restored) {
      this.restored = true;
      await this.restore();
    }

    const file = path.join(pobDir, FILE);

    try {
      const { mtimeMs, size } = await fs.stat(file);
      const seen = `${file}@${mtimeMs}`;

      if (this.seen === seen || size > MAX_BYTES) {
        return this.last;
      }

      const character = readImport(JSON.parse(await fs.readFile(file, "utf8")));
      this.seen = seen;

      if (character && mtimeMs > (this.last?.modifiedMs ?? 0)) {
        this.last = { character, modifiedMs: mtimeMs };
        await fs.writeFile(this.copy, JSON.stringify(this.last), "utf8");
      }
    } catch {
      // Sem importação, ou o PoB ainda está gravando: na próxima volta ele estará inteiro.
    }

    return this.last;
  }

  private async restore(): Promise<void> {
    try {
      const saved = JSON.parse(await fs.readFile(this.copy, "utf8")) as {
        modifiedMs?: unknown;
      } | null;
      const character = readImport(saved);

      if (character && typeof saved?.modifiedMs === "number") {
        this.last = { character, modifiedMs: saved.modifiedMs };
      }
    } catch {
      // Sem cópia ou estragada: a próxima importação a faz.
    }
  }

  /**
   * A build que a importação atualiza: a última salva deste personagem, e só se for mais velha que
   * ela. As outras do mesmo personagem são planos da pessoa e ficam como estão.
   */
  async target(
    files: readonly BuildFileEntry[],
    found: PobImport,
    read: (file: string) => Promise<string | null>,
  ): Promise<BuildFileEntry | null> {
    const { name } = found.character;

    for (const entry of [...files].sort(
      (left, right) => right.modifiedMs - left.modifiedMs,
    )) {
      const key = `${name}|${entry.file}@${entry.modifiedMs}`;
      let owner = this.owners.get(key);

      if (owner === undefined) {
        const xml = await read(entry.file);
        owner = xml !== null && isBuildOf(xml, name);
        this.owners.set(key, owner);
      }

      if (owner) {
        return entry.modifiedMs < found.modifiedMs ? entry : null;
      }
    }

    return null;
  }
}
