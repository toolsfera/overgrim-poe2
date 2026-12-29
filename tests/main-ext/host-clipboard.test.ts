import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HostClipboard } from "../../main/src/shortcuts/HostClipboard";
import { board, clipboard } from "./electron-stub";

const ITEM = "Item Class: Boots\nRarity: Rare";
const OTHER = "Item Class: Rings\nRarity: Rare";
const logger = { write: vi.fn() };
const make = (restore = false) => {
  const host = new HostClipboard(logger as never);
  host.updateOptions(restore);
  return host;
};
/** O jogo copia o item um pouco depois das teclas. */
const gameCopies = (text: string) => () => {
  board.log.push("teclas");
  setTimeout(() => (board.text = text), 20);
};

const platform = process.platform;
const runOn = (value: string) =>
  Object.defineProperty(process, "platform", { value });

beforeEach(() => {
  // O app é de Windows; a CI roda em Linux, que limpa a área de outro jeito.
  runOn("win32");
  vi.useFakeTimers();
  board.text = "";
  board.items = [];
  board.log = [];
});
afterEach(() => {
  runOn(platform);
  vi.useRealTimers();
});

describe("ler o item com a área de transferência assíncrona", () => {
  it("limpa o item antigo antes de apertar as teclas", async () => {
    board.text = OTHER;
    const read = make().readItemText(gameCopies(ITEM));
    await vi.advanceTimersByTimeAsync(700);
    expect(await read).toBe(ITEM);
    expect(board.log).toEqual(["escreveu:", "teclas"]);
  });

  it("devolve o que a pessoa tinha copiado, se a opção estiver ligada", async () => {
    board.text = "anotação";
    const read = make(true).readItemText(gameCopies(ITEM));
    await vi.advanceTimersByTimeAsync(700);
    expect(await read).toBe(ITEM);
    expect(board.text).toBe("anotação");
  });

  it("devolve a imagem que a pessoa tinha copiado", async () => {
    const image = { types: ["image/png"] };
    board.items = [image];
    const read = make(true).readItemText(() => {
      setTimeout(() => {
        board.text = ITEM;
        board.items = [];
      }, 20);
    });
    await vi.advanceTimersByTimeAsync(700);
    expect(await read).toBe(ITEM);
    expect(board.items).toEqual([image]);
  });

  it("conteúdo que o sistema não deixa ler não impede a cópia do item", async () => {
    board.text = "anotação";
    vi.spyOn(clipboard, "read").mockRejectedValueOnce(new Error("negado"));
    const read = make(true).readItemText(gameCopies(ITEM));
    await vi.advanceTimersByTimeAsync(700);
    expect(await read).toBe(ITEM);
    expect(board.text).toBe("anotação");
  });

  it("sem item embaixo do mouse, desiste e aceita a próxima tecla", async () => {
    const host = make();
    const failed = expect(host.readItemText(() => undefined)).rejects.toThrow(
      "timed out",
    );
    await vi.advanceTimersByTimeAsync(900);
    await failed;
    expect(host.isPolling).toBe(false);
    const read = host.readItemText(gameCopies(ITEM));
    await vi.advanceTimersByTimeAsync(700);
    expect(await read).toBe(ITEM);
  });

  it("apertar de novo durante a leitura manda as teclas outra vez, sem limpar", async () => {
    const host = make();
    const first = host.readItemText(() => board.log.push("teclas"));
    await vi.advanceTimersByTimeAsync(60);
    const second = host.readItemText(gameCopies(ITEM));
    await vi.advanceTimersByTimeAsync(700);
    expect(await Promise.all([first, second])).toEqual([ITEM, ITEM]);
    expect(board.log).toEqual(["teclas", "teclas"]);
  });
});

describe("colar no jogo", () => {
  it("espera a escrita, e depois devolve o que havia", async () => {
    board.text = "anotação";
    const host = make(true);
    let pasted = "";
    const paste = host.restoreShortly(async (clipboard) => {
      await clipboard.writeText("/hideout");
      pasted = board.text;
    });
    await vi.advanceTimersByTimeAsync(400);
    await paste;
    expect(pasted).toBe("/hideout");
    expect(board.text).toBe("anotação");
  });

  it("uma falha não trava a próxima vez", async () => {
    const host = make();
    const bad = host.restoreShortly(async () => {
      throw new Error("ocupada");
    });
    await vi.advanceTimersByTimeAsync(400);
    await bad;
    const run = vi.fn(async () => undefined);
    const good = host.restoreShortly(run);
    await vi.advanceTimersByTimeAsync(400);
    await good;
    expect(run).toHaveBeenCalledOnce();
  });
});
