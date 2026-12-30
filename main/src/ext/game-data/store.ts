import { createHash } from "crypto";
import fs from "fs/promises";
import path from "path";
import {
  GAME_DATA_LIMITS,
  isGameDataFile,
  isNewerFormat,
  MANIFEST_FILE,
  readManifest,
  type GameDataManifest,
  type GameDataStatus,
  type GameDataVersion,
} from "../../../../ipc/ext/game-data";

export interface GameDataStoreOptions {
  /** Pasta do app para o que foi baixado: `active` em uso, `ready` esperando, `staging` baixando. */
  dir: string;
  /** Os dados que vieram com o app. */
  bundledDir: string;
  /** `null` = não procura (modo dev). */
  baseUrl: string | null;
  fetch: typeof globalThis.fetch;
  now?: () => number;
}

const DUE_MS = 6 * 60 * 60 * 1000;
const TIMEOUT_MS = 30_000;

/** O hash ignora o `\r` que o git do Windows põe; dentro de um JSON ele nunca aparece solto. */
export function contentHash(text: string): string {
  return createHash("sha256").update(text.replace(/\r\n/g, "\n")).digest("hex");
}

/**
 * Troca os JSONs de `ext-data` por outros mais novos sem reinstalar o app. Nada é usado antes de o
 * pacote inteiro bater com o manifesto, e a troca só acontece ao abrir ou recarregar a tela, para
 * ela não misturar arquivos de duas versões.
 */
export class GameDataStore {
  private bundled: GameDataManifest | null = null;
  /** O manifesto em uso, quando é um baixado. */
  private active: GameDataManifest | null = null;
  private ready: GameDataManifest | null = null;
  private checkedAt: number | null = null;
  private error: string | null = null;
  private needsApp = false;
  private running: Promise<void> | null = null;

  constructor(private readonly options: GameDataStoreOptions) {}

  async start(): Promise<void> {
    this.bundled = await this.manifestIn(this.options.bundledDir);
    await fs.rm(this.folder("staging"), { recursive: true, force: true });
    this.active = await this.usable("active");
    this.ready = await this.usable("ready");
    await this.apply();
  }

  /** O arquivo baixado para um caminho do servidor; `null` deixa o do app valer. */
  resolve(pathname: string): string | null {
    if (!this.active || !pathname.startsWith("/ext-data/")) {
      return null;
    }

    const file = pathname.slice("/ext-data/".length);

    if (file === MANIFEST_FILE) {
      return path.join(this.folder("active"), file);
    }

    if (!isGameDataFile(file)) {
      return null;
    }

    const wanted = this.active.files[file];

    // Igual ao que veio com o app não foi baixado de novo.
    if (!wanted || this.bundled?.files[file]?.sha256 === wanted.sha256) {
      return null;
    }

    return path.join(this.folder("active"), file);
  }

  status(): Omit<GameDataStatus, "installed" | "latest"> {
    return {
      using: version(this.active ?? this.bundled) ?? UNKNOWN,
      ready: version(this.ready),
      needsApp: this.needsApp,
      checkedAt: this.checkedAt,
      error: this.error,
    };
  }

  async checkIfDue(): Promise<void> {
    if (!this.options.baseUrl) {
      // Em dev os dados do repositório mudam com o app aberto.
      this.bundled = await this.manifestIn(this.options.bundledDir);
      return;
    }

    const now = this.now();

    if (this.checkedAt !== null && now - this.checkedAt < DUE_MS) {
      return;
    }

    await this.check();
  }

  /** Procura e baixa. Falha fica no estado; os dados em uso não mudam. */
  async check(): Promise<void> {
    this.running ??= this.download()
      .then(() => {
        this.error = null;
      })
      .catch((error: unknown) => {
        this.error = error instanceof Error ? error.message : String(error);
      })
      .finally(() => {
        this.checkedAt = this.now();
        this.running = null;
      });
    await this.running;
  }

  /** Põe em uso o que já foi conferido. */
  async apply(): Promise<void> {
    if (!this.ready) {
      return;
    }

    await fs.rm(this.folder("active"), { recursive: true, force: true });
    await fs.rename(this.folder("ready"), this.folder("active"));
    this.active = this.ready;
    this.ready = null;
  }

  private async download(): Promise<void> {
    if (!this.options.baseUrl) {
      return;
    }

    const text = await this.get(MANIFEST_FILE, GAME_DATA_LIMITS.fileBytes);
    const raw: unknown = JSON.parse(text);
    this.needsApp = isNewerFormat(raw);

    if (this.needsApp) {
      return;
    }

    const manifest = readManifest(raw);

    if (!manifest) {
      throw new Error("manifest-invalid");
    }

    const current = this.ready ?? this.active ?? this.bundled;

    if (current && manifest.builtAt <= current.builtAt) {
      return;
    }

    const staging = this.folder("staging");
    await fs.rm(staging, { recursive: true, force: true });
    await fs.mkdir(staging, { recursive: true });

    for (const [file, { sha256, size }] of Object.entries(manifest.files)) {
      if (this.bundled?.files[file]?.sha256 === sha256) {
        continue;
      }

      const body = await this.get(file, size);

      if (contentHash(body) !== sha256) {
        throw new Error(`hash: ${file}`);
      }

      JSON.parse(body);
      const target = path.join(staging, file);
      await fs.mkdir(path.dirname(target), { recursive: true });
      await fs.writeFile(target, body);
    }

    await fs.writeFile(path.join(staging, MANIFEST_FILE), text);
    await fs.rm(this.folder("ready"), { recursive: true, force: true });
    await fs.rename(staging, this.folder("ready"));
    this.ready = manifest;
  }

  private async get(file: string, maxBytes: number): Promise<string> {
    const response = await this.options.fetch(
      `${this.options.baseUrl}/${file}`,
      { signal: AbortSignal.timeout(TIMEOUT_MS), redirect: "error" },
    );

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    if (Number(response.headers.get("content-length") ?? 0) > maxBytes) {
      throw new Error(`size: ${file}`);
    }

    const body = await response.text();

    if (Buffer.byteLength(body) > maxBytes) {
      throw new Error(`size: ${file}`);
    }

    return body;
  }

  /** Um pacote guardado que ainda serve: mais novo que o do app e com todos os arquivos certos. */
  private async usable(
    name: "active" | "ready",
  ): Promise<GameDataManifest | null> {
    const folder = this.folder(name);
    const manifest = await this.manifestIn(folder);

    if (manifest && (await this.isIntact(folder, manifest))) {
      return manifest;
    }

    await fs.rm(folder, { recursive: true, force: true });
    return null;
  }

  private async isIntact(
    folder: string,
    manifest: GameDataManifest,
  ): Promise<boolean> {
    if (this.bundled && manifest.builtAt <= this.bundled.builtAt) {
      return false;
    }

    for (const [file, { sha256 }] of Object.entries(manifest.files)) {
      if (this.bundled?.files[file]?.sha256 === sha256) {
        continue;
      }

      const body = await readText(path.join(folder, file));

      if (body === null || contentHash(body) !== sha256) {
        return false;
      }
    }

    return true;
  }

  private async manifestIn(folder: string): Promise<GameDataManifest | null> {
    const text = await readText(path.join(folder, MANIFEST_FILE));

    if (text === null) {
      return null;
    }

    try {
      return readManifest(JSON.parse(text));
    } catch {
      return null;
    }
  }

  private folder(name: "active" | "ready" | "staging"): string {
    return path.join(this.options.dir, name);
  }

  private now(): number {
    return (this.options.now ?? Date.now)();
  }
}

const UNKNOWN: GameDataVersion = {
  game: "",
  export: "",
  builtAt: "",
  changes: [],
};

function version(manifest: GameDataManifest | null): GameDataVersion | null {
  if (!manifest) {
    return null;
  }

  const { game, export: exported, builtAt, changes } = manifest;
  return { game, export: exported, builtAt, changes };
}

async function readText(file: string): Promise<string | null> {
  try {
    return await fs.readFile(file, "utf8");
  } catch {
    return null;
  }
}
