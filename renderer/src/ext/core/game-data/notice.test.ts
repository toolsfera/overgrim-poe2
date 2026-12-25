import { describe, expect, it } from "vitest";
import type { GameDataStatus } from "@ipc/ext/game-data";
import { gameAhead, gameDataNotice } from "./notice";

const data = (game: string, day: number) => ({
  game,
  export: "1.0.0.5.3",
  builtAt: `2026-12-${day}T10:00:00.000Z`,
  changes: [],
});
const status = (over: Partial<GameDataStatus> = {}): GameDataStatus => ({
  installed: "1.0.0c",
  latest: null,
  needsApp: false,
  using: data("1.0.0c", 23),
  ready: null,
  checkedAt: null,
  error: null,
  ...over,
});
const seen = { builtAt: data("", 23).builtAt, dismissed: [] as string[] };

describe("aviso dos dados do jogo", () => {
  it("em dia não avisa, nem quando a versão instalada não se sabe", () => {
    expect(gameDataNotice(status(), seen)).toBeNull();
    expect(gameDataNotice(status({ installed: null }), seen)).toBeNull();
  });
  it("avisa quando o jogo está à frente, até ser dispensado", () => {
    const behind = status({ installed: "1.0.0d" });
    const notice = gameDataNotice(behind, seen);
    expect(notice).toMatchObject({ kind: "behind", game: "1.0.0d" });
    const later = { ...seen, dismissed: [notice!.key] };
    expect(gameDataNotice(behind, later)).toBeNull();
    // O próximo patch avisa de novo.
    expect(
      gameDataNotice(status({ installed: "1.0.0e" }), later),
    ).toMatchObject({ kind: "behind" });
  });
  it("sem ler o log, vale a última versão que saiu", () => {
    const blind = status({ installed: null, latest: "1.0.1" });
    expect(gameDataNotice(blind, seen)).toMatchObject({
      kind: "behind",
      game: "1.0.1",
    });
    // Quem ainda não atualizou o jogo está com os dados certos.
    expect(gameDataNotice(status({ latest: "1.0.1" }), seen)).toBeNull();
  });
  it("dispensar a faixa não tira o aviso das telas", () => {
    const behind = status({ installed: "1.0.1" });
    const later = { ...seen, dismissed: ["behind:1.0.1"] };
    expect(gameDataNotice(behind, later)).toBeNull();
    expect(gameAhead(behind)).toBe("1.0.1");
    expect(gameAhead(status())).toBeNull();
  });
  it("dado que só a versão nova do app lê pede para atualizar", () => {
    const blocked = status({ installed: "1.0.1", needsApp: true });
    expect(gameDataNotice(blocked, seen)).toMatchObject({ kind: "app" });
  });
  it("jogo atrás dos dados não é problema", () => {
    expect(gameDataNotice(status({ installed: "1.0.0b" }), seen)).toBeNull();
  });
  it("dado baixado vem antes do aviso de atraso", () => {
    const ready = status({ installed: "1.0.0d", ready: data("1.0.0d", 24) });
    expect(gameDataNotice(ready, seen)).toMatchObject({ kind: "ready" });
  });
  it("conta o que trocou desde a última abertura, menos na primeira", () => {
    const now = status({ using: data("1.0.0d", 24) });
    expect(gameDataNotice(now, seen)).toMatchObject({ kind: "updated" });
    expect(gameDataNotice(now, { ...seen, builtAt: "" })).toBeNull();
  });
});
