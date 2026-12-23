import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ToolStorageKey } from "../../../../ipc/ext/tool-storage";

export class ToolStorage {
  private readonly pending = new Map<ToolStorageKey, Promise<void>>();

  constructor(private readonly dir: string) {}

  async read(key: ToolStorageKey): Promise<{ value: unknown } | null> {
    await this.pending.get(key)?.catch(() => undefined);
    try {
      const contents = await readFile(
        path.join(this.dir, `${key}.json`),
        "utf8",
      );
      return { value: JSON.parse(contents) as unknown };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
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
      if (this.pending.get(key) === save) this.pending.delete(key);
    }
  }
}
