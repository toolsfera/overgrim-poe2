import {
  APP_NOTICES_LIMITS,
  noticesFor,
  readAppNotices,
  readLatestGame,
  type AppNotice,
} from "../../../../ipc/ext/app-notices";
import { PROJECT_URLS } from "../../../../ipc/ext/brand";

export interface AppNoticeStoreOptions {
  /** `null` = não procura (modo dev). */
  url: string | null;
  /** Versão do app, para os avisos que valem só para algumas. */
  version: string;
  fetch: typeof globalThis.fetch;
  now?: () => number;
}

const DUE_MS = 3 * 60 * 60 * 1000;
const TIMEOUT_MS = 15_000;

/** Os avisos do projeto, na memória. Falha não muda nada: aviso que não chega não atrapalha ninguém. */
export class AppNoticeStore {
  private notices: AppNotice[] = [];
  private game: string | null = null;
  private checkedAt: number | null = null;
  private running: Promise<void> | null = null;

  constructor(private readonly options: AppNoticeStoreOptions) {}

  current(): AppNotice[] {
    return noticesFor(this.notices, this.options.version, this.now());
  }

  /** A versão do jogo que o projeto viu sair. */
  latestGame(): string | null {
    return this.game;
  }

  async checkIfDue(): Promise<void> {
    const { url } = this.options;

    if (!url) {
      return;
    }

    if (this.checkedAt !== null && this.now() - this.checkedAt < DUE_MS) {
      return;
    }

    this.running ??= this.download(url)
      .then(({ notices, game }) => {
        this.notices = notices;
        this.game = game;
      })
      .catch(() => undefined)
      .finally(() => {
        this.checkedAt = this.now();
        this.running = null;
      });
    await this.running;
  }

  private async download(
    url: string,
  ): Promise<{ notices: AppNotice[]; game: string | null }> {
    const response = await this.options.fetch(url, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      redirect: "error",
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const { bytes } = APP_NOTICES_LIMITS;

    if (Number(response.headers.get("content-length") ?? 0) > bytes) {
      throw new Error("size");
    }

    const body = await response.text();

    if (Buffer.byteLength(body) > bytes) {
      throw new Error("size");
    }

    const raw: unknown = JSON.parse(body);
    const notices = readAppNotices(raw, PROJECT_URLS);

    if (!notices) {
      throw new Error("format");
    }

    return { notices, game: readLatestGame(raw) };
  }

  private now(): number {
    return (this.options.now ?? Date.now)();
  }
}
