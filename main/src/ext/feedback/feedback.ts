import os from "node:os";
import {
  cleanLog,
  fitLog,
  readFeedbackDraft,
  type FeedbackAppInfo,
  type FeedbackPreview,
  type FeedbackResult,
} from "../../../../ipc/ext/feedback";
import { sendFeedback } from "./send";

export interface FeedbackDeps {
  url: string | null;
  fetch: typeof globalThis.fetch;
  logToday: () => string;
  /** Escreve um erro da tela no log do app. */
  writeLog: (message: string) => void;
  version: string;
  portable: boolean;
  gameData: () => string;
}

/** O que só a tela sabe. */
export interface FeedbackScreen {
  /** Com quem a pessoa joga: o nome não vai no log. */
  character: string;
  appLanguage: string;
}

const ERRORS_PER_SESSION = 100;
const ERROR_CHARS = 3000;

export class Feedback {
  private errors = 0;
  private lastError = "";

  constructor(private readonly deps: FeedbackDeps) {}

  preview(config: string | null, screen: FeedbackScreen): FeedbackPreview {
    const settings = readConfig(config);
    return {
      ready: this.deps.url !== null,
      app: this.appInfo(settings, screen),
      log: fitLog(
        cleanLog(this.deps.logToday(), names(settings, screen.character)),
      ),
    };
  }

  async send(
    config: string | null,
    screen: FeedbackScreen,
    raw: unknown,
  ): Promise<FeedbackResult> {
    const draft = readFeedbackDraft(raw);

    if (!draft) {
      return { ok: false, error: "invalid" };
    }

    const settings = readConfig(config);
    return await sendFeedback(
      this.deps.url,
      {
        schema: 1,
        ...draft,
        // A tela manda o que mostrou; limpar de novo não muda um texto já limpo.
        log: cleanLog(draft.log, names(settings, screen.character)),
        app: this.appInfo(settings, screen),
      },
      this.deps.fetch,
    );
  }

  /** Um erro que se repete em cada quadro não pode encher o log. */
  clientError(message: string): void {
    const text = message.trim().slice(0, ERROR_CHARS);

    if (!text || text === this.lastError) {
      return;
    }

    if (++this.errors > ERRORS_PER_SESSION) {
      return;
    }

    this.lastError = text;
    this.deps.writeLog(`error [renderer] ${text}`);
  }

  private appInfo(
    settings: Settings,
    { appLanguage }: FeedbackScreen,
  ): FeedbackAppInfo {
    const { version, portable } = this.deps;
    return {
      version,
      portable,
      gameData: this.deps.gameData(),
      os: `${os.type() === "Windows_NT" ? "Windows" : os.type()} ${os.release()}`,
      appLanguage,
      gameLanguage: settings.gameLanguage,
      league: settings.league,
    };
  }
}

interface Settings {
  account: string;
  gameLanguage: string;
  league: string;
}

function readConfig(config: string | null): Settings {
  let raw: Record<string, unknown> = {};

  try {
    raw = (JSON.parse(config ?? "{}") ?? {}) as Record<string, unknown>;
  } catch {
    // Configuração estragada: o relato vai sem estes campos.
  }

  const text = (value: unknown) => (typeof value === "string" ? value : "");
  return {
    account: text(raw.accountName),
    gameLanguage: text(raw.language),
    league: text(raw.leagueId),
  };
}

function names(settings: Settings, character: string): string[] {
  let user = "";

  try {
    user = os.userInfo().username;
  } catch {
    // Sem perfil de usuário: a pasta do Windows já é apagada pelo caminho.
  }

  // "Conta#1234" também aparece só como "Conta".
  return [user, settings.account, settings.account.split("#")[0], character];
}
