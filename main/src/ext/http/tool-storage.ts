import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ToolStorageKey } from "../../../../ipc/ext/tool-storage";

export class ToolStorage {
  private readonly pending = new Map<ToolStorageKey, Promise<void>>();

  constructor(private readonly dir: string) {}

  async read(key: ToolStorageKey): Promise<{ value: unknown } | null> {
    await this.pending.get(key)?.catch(() => undefined);
    const file = path.join(this.dir, `${key}.json`);

    try {
      return { value: JSON.parse(await readFile(file, "utf8")) as unknown };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        return null;
      }

      if (!(error instanceof SyntaxError)) {
        throw error;
      }

      // Estragado (o PC desligou no meio): sai da frente, senão nada mais seria salvo.
      await rename(file, `${file}.broken`);
      return null;
    }
  }

  async write(key: ToolStorageKey, json: string): Promise<void> {
    const target = path.join(this.dir, `${key}.json`);
    const save = (this.pending.get(key) ?? Promise.resolve())
      .catch(() => undefined)
      .then(async () => {
        await mkdir(this.dir, { recursive: true });
        await writeFile(`${target}.tmp`, json, "utf8");
        await rename(`${target}.tmp`, target);
      });
    this.pending.set(key, save);

    try {
      await save;
    } finally {
      if (this.pending.get(key) === save) {
        this.pending.delete(key);
      }
    }
  }
}
