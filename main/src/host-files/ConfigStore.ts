import type { ServerEvents } from "../server";
import { app } from "electron";
import fs from "fs/promises";
import path from "path";

export class ConfigStore {
  private isTmpFile = false;
  private pendingSave = Promise.resolve();
  private cfgPath = path.join(
    app.getPath("userData"),
    "apt-data",
    "config.json",
  );

  constructor(server: ServerEvents) {
    server.onEventAnyClient("CLIENT->MAIN::save-config", (cfg) => {
      this.pendingSave = this.pendingSave.then(async () => {
        if (!(await this.save(cfg.contents, cfg.isTemporary))) return;
        server.sendEventTo("broadcast", {
          name: "MAIN->CLIENT::config-changed",
          payload: { contents: cfg.contents },
        });
      });
    });
  }

  async load(): Promise<string | null> {
    await this.pendingSave;
    let contents: string | null = null;
    try {
      contents = await fs.readFile(this.cfgPath, "utf8");
    } catch {}
    return contents;
  }

  private async save(contents: string, tmp: boolean) {
    // [ext] o modo dev agora salva, numa pasta só dele (ext/dev-user-data.ts)

    if (tmp && !this.isTmpFile) {
      this.cfgPath += ".tmp";
      this.isTmpFile = true;
    }
    try {
      await fs.mkdir(path.dirname(this.cfgPath), { recursive: true });
      await fs.writeFile(this.cfgPath, contents);
      return true;
    } catch {
      app.exit(1);
      return false;
    }
  }
}
