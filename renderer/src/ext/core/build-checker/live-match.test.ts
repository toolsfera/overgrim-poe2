import { describe, expect, it } from "vitest";
import { lastLevelUp } from "@ipc/ext/current-character";
import { guideFitsLive, compareWithLive } from "./live-match";

const LINE = (msg: string) =>
  `2026/12/20 19:30:00 123456 abcdef [INFO Client 4321] : ${msg}`;

describe("lastLevelUp", () => {
  it("devolve a última subida de nível do trecho", () => {
    const text = [
      LINE("PedraRasa (Deadeye) is now level 81"),
      LINE("You have entered Clearfell."),
      LINE("LanternaVelha (Witch) is now level 18"),
      LINE("LanternaVelha (Witch) is now level 19"),
      LINE("You have entered The Grelwood."),
    ].join("\n");
    expect(lastLevelUp(text)).toEqual({
      name: "LanternaVelha",
      className: "Witch",
      level: 19,
    });
  });

  it("entende o cliente em português", () => {
    expect(lastLevelUp(LINE("Fulano (Bruxa) chegou ao nível 7"))).toEqual({
      name: "Fulano",
      className: "Bruxa",
      level: 7,
    });
  });

  it("ignora mensagem de chat com o mesmo texto", () => {
    const text = [
      LINE("Real (Monk) is now level 30"),
      LINE("#Troll: Fake (Witch) is now level 99"),
    ].join("\n");
    expect(lastLevelUp(text)?.name).toBe("Real");
  });

  it("prefere quem subiu de nível em combate sobre outro jogador na cidade", () => {
    const text = [
      '2026/12/27 23:00:00 100 abcdef [DEBUG Client 1] Generating level 53 area "G4_11_1b" with seed 1',
      LINE("Efermuswitch (Lich) chegou ao nível 57"),
      '2026/12/27 23:57:00 200 abcdef [DEBUG Client 1] Generating level 60 area "G5_town" with seed 1',
      LINE("Thouki (Artista Marcial) chegou ao nível 63"),
    ].join("\n");
    expect(lastLevelUp(text)).toEqual({
      name: "Efermuswitch",
      className: "Lich",
      level: 57,
    });
  });

  it("sem subida de nível, null", () => {
    expect(lastLevelUp(LINE("You have entered Clearfell."))).toBeNull();
  });
});

describe("compareWithLive", () => {
  const deadeye81 = { level: 81, className: "Ranger", ascendancy: "Deadeye" };

  it("classe diferente vira outro personagem", () => {
    const res = compareWithLive(deadeye81, {
      name: "LanternaVelha",
      className: "Witch",
      level: 19,
    });
    expect(res).toMatchObject({ kind: "other-class", buildClass: "Deadeye" });
  });

  it("aceita classe base ou ascendência, sem diferenciar maiúsculas", () => {
    for (const className of ["Ranger", "deadeye"]) {
      expect(
        compareWithLive(deadeye81, { name: "E", className, level: 81 }),
      ).toBeNull();
    }
  });

  it("mesma classe com nível distante avisa a diferença", () => {
    expect(
      compareWithLive(deadeye81, {
        name: "E",
        className: "Deadeye",
        level: 85,
      }),
    ).toMatchObject({ kind: "level-gap", buildLevel: 81 });
    expect(
      compareWithLive(deadeye81, {
        name: "E",
        className: "Deadeye",
        level: 82,
      }),
    ).toBeNull();
  });

  it("sem personagem no log, nada a comparar", () => {
    expect(compareWithLive(deadeye81, null)).toBeNull();
  });
});

describe("guideFitsLive", () => {
  const live = (className: string) => ({ className });
  it("compara a classe base do guia com a do log, antes e depois de ascender", () => {
    expect(guideFitsLive("Witch3", live("Witch"))).toBe(true);
    expect(guideFitsLive("Witch3", live("Lich"))).toBe(true);
    expect(guideFitsLive("Witch3", live("Titan"))).toBe(false);
    expect(guideFitsLive("Witch3", live("Monk"))).toBe(false);
  });
  it("sem saber a classe, deixa o aviso passar", () => {
    expect(guideFitsLive(undefined, live("Titan"))).toBe(true);
    expect(guideFitsLive("Witch3", null)).toBe(true);
    expect(guideFitsLive("Witch3", live("Ascendência nova"))).toBe(true);
  });
});
