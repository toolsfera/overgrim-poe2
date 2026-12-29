import { clipboard, Clipboard, type ClipboardItem } from "electron";
import type { Logger } from "../RemoteLogger";

type SavedClipboard =
  { kind: "items"; items: ClipboardItem[] } | { kind: "text"; text: string };

/** Um formato que o sistema não deixa ler não pode impedir a cópia do item: vale o texto. */
async function snapshotClipboard(): Promise<SavedClipboard> {
  const items = await clipboard.read().catch(() => []);
  if (items.length > 0) return { kind: "items", items };
  return { kind: "text", text: await clipboard.readText() };
}

async function restoreSnapshot(saved: SavedClipboard): Promise<void> {
  if (saved.kind === "items") {
    await clipboard.write(saved.items);
  } else {
    await clipboard.writeText(saved.text);
  }
}

const POLL_DELAY = 48;
const POLL_LIMIT = 500;

// PoE must read clipboard within this timeframe,
// after that we restore clipboard.
// If game lagged for some reason, it will read
// wrong content (= restored clipboard, potentially containing password).
const RESTORE_AFTER = 120;

export class HostClipboard {
  private pollPromise?: Promise<string>;
  private elapsed = 0;
  private shouldRestore = false;
  private initialDelay = POLL_DELAY;

  private isRestored = true;

  get isPolling() {
    return this.pollPromise != null;
  }

  constructor(private logger: Logger) {}

  updateOptions(restoreClipboard: boolean) {
    this.shouldRestore = restoreClipboard;
  }

  /**
   * [ext] No Electron 45 a área de transferência é assíncrona. `copy` aperta as teclas de copiar
   * do jogo e só roda depois de ela estar limpa: antes disso, a limpeza podia apagar o item que o
   * jogo acabou de copiar.
   */
  async readItemText(copy: () => void): Promise<string> {
    this.elapsed = 0;
    if (this.pollPromise) {
      copy();
      return await this.pollPromise;
    }
    this.pollPromise = this.copyAndPoll(copy).finally(() => {
      this.pollPromise = undefined;
    });
    return await this.pollPromise;
  }

  private async copyAndPoll(copy: () => void): Promise<string> {
    const textBefore = await clipboard.readText();
    let before: SavedClipboard;
    if (isPoeItem(textBefore)) {
      before = { kind: "text", text: "" };
      if (process.platform !== "linux") {
        await clipboard.writeText("");
      } else {
        // workaround KDE's "Prevent empty clipboard" feature
        // see https://github.com/SnosMe/awakened-poe-trade/issues/1790#issuecomment-4062830614 (please don't comment on, add issue in EE2 if discussion is requested)
        await clipboard.writeText(`__EE2_FORCE_EMPTY_${Date.now()}`);
      }
    } else {
      before = await snapshotClipboard();
      if (process.platform === "linux") {
        // workaround bug in Proton 10+ https://github.com/SnosMe/awakened-poe-trade/issues/1846 (please don't comment on, add issue in EE2 if discussion is requested)
        await clipboard.writeText(`__EE2_FORCE_EMPTY_${Date.now()}`);
      }
    }

    copy();
    await sleep(this.initialDelay);
    while (true) {
      const textAfter = await clipboard.readText();
      if (isPoeItem(textAfter)) {
        if (this.shouldRestore) await restoreSnapshot(before);
        return textAfter;
      }
      this.elapsed += POLL_DELAY;
      if (this.elapsed >= POLL_LIMIT) {
        if (this.shouldRestore) await restoreSnapshot(before);
        this.logger.write("warn [ClipboardPoller] No item text found.");
        throw new Error("Reading clipboard timed out");
      }
      await sleep(POLL_DELAY);
    }
  }

  // when `shouldRestore` is false, this function continues
  // to work as a throttler for callback
  async restoreShortly(
    cb: (clipboard: Clipboard) => Promise<void>,
  ): Promise<void> {
    // Not only do we not overwrite the clipboard, but we don't exec callback.
    // This throttling helps against disconnects from "Too many actions".
    if (!this.isRestored) {
      return;
    }

    this.isRestored = false;
    let saved: SavedClipboard | undefined;
    try {
      saved = await snapshotClipboard();
      await cb(clipboard);
    } catch (e) {
      this.logger.write(`error [Clipboard] ${String(e)}`);
    } finally {
      setTimeout(() => {
        if (this.shouldRestore && saved !== undefined) {
          restoreSnapshot(saved).catch(() => undefined);
        }
        this.isRestored = true;
      }, RESTORE_AFTER);
    }
  }

  updateDelay(delay: number) {
    this.initialDelay = delay;
  }
}

async function sleep(ms: number): Promise<void> {
  await new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

function isPoeItem(text: string) {
  return LANGUAGE_DETECTOR.find(
    ({ firstLine, uncutSkillGemLine }) =>
      text.startsWith(firstLine) || text.startsWith(uncutSkillGemLine),
  );
}

const LANGUAGE_DETECTOR = [
  {
    lang: "en",
    firstLine: "Item Class: ",
    uncutSkillGemLine: "Rarity: ",
  },
  {
    lang: "ru",
    firstLine: "Класс предмета: ",
    uncutSkillGemLine: "Редкость: ",
  },
  {
    lang: "fr",
    firstLine: "Classe d'objet: ",
    uncutSkillGemLine: "Rareté: ",
  },
  {
    lang: "de",
    firstLine: "Gegenstandsklasse: ",
    uncutSkillGemLine: "Seltenheit: ",
  },
  {
    lang: "pt",
    firstLine: "Classe do Item: ",
    uncutSkillGemLine: "Raridade: ",
  },
  {
    lang: "es",
    firstLine: "Clase de objeto: ",
    uncutSkillGemLine: "Rareza: ",
  },
  {
    lang: "th",
    firstLine: "ชนิดไอเทม: ",
    uncutSkillGemLine: "Rarity: ",
  },
  {
    lang: "ko",
    firstLine: "아이템 종류: ",
    uncutSkillGemLine: "아이템 희귀도: ",
  },
  {
    lang: "cmn-Hant",
    firstLine: "物品種類: ",
    uncutSkillGemLine: "稀有度: ",
  },
  {
    lang: "cmn-Hans",
    firstLine: "物品类别: ",
    uncutSkillGemLine: "Rarity: ",
  },
  {
    lang: "ja",
    firstLine: "アイテムクラス: ",
    uncutSkillGemLine: "レアリティ: ",
  },
];
