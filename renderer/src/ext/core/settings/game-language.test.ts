import { describe, expect, it } from "vitest";
import {
  englishNamesFromConfig,
  gameLanguageFromConfig,
} from "@ipc/ext/game-language";

const ini = (language: string) =>
  `\uFEFF[DISPLAY]\r\nlanguage=xx\r\n\r\n[LANGUAGE]\r\nlanguage=${language}\r\nchat_language=en\r\n\r\n[SOUND]\r\nvolume=1\r\n`;

describe("nomes em inglês do jogo", () => {
  it("lê as duas opções, cada uma por si", () => {
    expect(
      englishNamesFromConfig(
        "[UI]\r\nshow_english_item_names=true\r\nshow_english_skill_names=false\r\n",
      ),
    ).toEqual({ items: true, skills: false });
    expect(englishNamesFromConfig("[UI]\n")).toEqual({
      items: false,
      skills: false,
    });
  });
});

describe("idioma do cliente do jogo", () => {
  it.each([
    ["pt-BR", "pt"],
    ["en", "en"],
    ["zh-TW", "cmn-Hant"],
    ["ko-KR", "ko"],
    ["de-DE", "de"],
  ])("%s é %s, sem confundir com o do chat", (code, expected) => {
    expect(gameLanguageFromConfig(ini(code))).toBe(expected);
  });

  it("última seção do arquivo também vale", () => {
    expect(gameLanguageFromConfig("[LANGUAGE]\nlanguage=fr")).toBe("fr");
  });

  it("sem a linha, ou com um idioma que não temos, não inventa", () => {
    expect(gameLanguageFromConfig("[LANGUAGE]\nchat_language=en\n")).toBeNull();
    expect(gameLanguageFromConfig(ini("it-IT"))).toBeNull();
    expect(gameLanguageFromConfig("")).toBeNull();
  });
});
