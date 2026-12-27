import { describe, expect, it } from "vitest";
import { isBuildDownload } from "@ipc/ext/build-links";
import { detectBuildSource } from "./build-source";

describe("detectBuildSource", () => {
  it.each([
    [
      "https://maxroll.gg/poe2/pob/abcd1234",
      "maxroll.gg/poe2/api/pob/abcd1234",
    ],
    ["https://pobb.in/Ab-_12", "pobb.in/pob/Ab-_12"],
    ["https://poe.ninja/poe2/pob/1a2b", "poe.ninja/poe2/pob/raw/1a2b"],
    ["https://poe2.ninja/pob/1a2b", "poe.ninja/poe2/pob/raw/1a2b"],
    ["https://poe2db.tw/pt/pob/xyz", "poe2db.tw/pob/xyz/raw"],
    ["https://pob.codes/b/xyz?x=1", "api.pob.codes/xyz/raw"],
    ["https://pastebin.com/Xy12", "pastebin.com/raw/Xy12"],
    [" https://rentry.co/abc \n", "rentry.co/paste/abc/raw"],
    ["https://www.pobb.in/Ab-_12", "pobb.in/pob/Ab-_12"],
    ["pobb.in/Ab-_12", "pobb.in/pob/Ab-_12"],
  ])(
    "acha o código puro de %s, num caminho que o proxy libera",
    (link, url) => {
      expect(detectBuildSource(link)).toMatchObject({ kind: "link", url });
      expect(isBuildDownload(`/proxy/${url}`)).toBe(true);
    },
  );

  it("reconhece página de guia, XML, plano do jogo e código", () => {
    expect(
      detectBuildSource("https://maxroll.gg/poe2/build-guides/lich"),
    ).toEqual({ kind: "guide-page", site: "Maxroll" });
    for (const page of [
      "https://mobalytics.gg/poe-2/builds/x",
      "www.mobalytics.gg/poe-2/builds/x",
      "https://poe.ninja/poe2/builds/liga/character/conta-1/nome#i=0",
    ])
      expect(detectBuildSource(page).kind).toBe("guide-page");
    expect(
      detectBuildSource("<PathOfBuilding2>\n</PathOfBuilding2>").kind,
    ).toBe("xml");
    expect(detectBuildSource('{"name":"x"}').kind).toBe("plan");
    expect(detectBuildSource("eNrt" + "aB3_-".repeat(20)).kind).toBe("code");
    expect(detectBuildSource("oi, tudo bem?").kind).toBe("unknown");
    expect(detectBuildSource("https://exemplo.com/pob/1").kind).toBe("unknown");
  });
});

describe("isBuildDownload", () => {
  it("não abre outro caminho nem outro host", () => {
    for (const url of [
      "/proxy/maxroll.gg/poe2/api/user",
      "/proxy/pobb.in/pob/a/../../x",
      "/proxy/pastebin.com/raw/a?x=1",
      "/proxy/evil.com/pob/a",
    ])
      expect(isBuildDownload(url)).toBe(false);
  });
});
