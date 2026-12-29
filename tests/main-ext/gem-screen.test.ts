import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { watchGemScreen } from "../../main/src/ext/windowing/gem-screen";

const TICK = 650;
const black = Buffer.alloc(640 * 360 * 4);

function setup() {
  const sent: string[] = [];
  const watcher = watchGemScreen(
    {
      bounds: { width: 640, height: 360 },
      screenshot: () => black,
    } as never,
    {
      sendEventTo: (_to: string, e: { payload: { screen: string } }) =>
        sent.push(e.payload.screen),
    } as never,
    () => true,
  );
  return { sent, watcher };
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe("tela de Lapidação", () => {
  it("avisa a primeira leitura, para o modo salvo na última sessão não ficar preso", () => {
    const { sent, watcher } = setup();
    watcher.setWatching(true);
    vi.advanceTimersByTime(TICK * 5);
    expect(sent).toEqual(["skills"]);
    watcher.setWatching(false);
  });

  it("para de olhar a tela quando ninguém usa", () => {
    const { sent, watcher } = setup();
    watcher.setWatching(true);
    watcher.setWatching(false);
    vi.advanceTimersByTime(TICK * 5);
    expect(sent).toEqual([]);
  });
});
