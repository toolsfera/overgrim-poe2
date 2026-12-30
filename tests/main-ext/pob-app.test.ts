import fs from "fs";
import os from "os";
import path from "path";
import { afterAll, describe, expect, it } from "vitest";
import { searchPobExe } from "../../main/src/ext/build-files/detect-pob";
import {
  findPobExe,
  tasklistHasImage,
  tasklistPids,
} from "../../main/src/ext/pob-app/pob-app";

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "poe2-pob-app-"));
afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }));

function touch(...parts: string[]): string {
  const file = path.join(tmp, ...parts);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, "");
  return file;
}

describe("findPobExe", () => {
  it("acha o instalado em %APPDATA%, ignorando o Update.exe", async () => {
    touch("roaming", "Path of Building Community (PoE2)", "Update.exe");
    const exe = touch(
      "roaming",
      "Path of Building Community (PoE2)",
      "Path of Building-PoE2.exe",
    );
    expect(await findPobExe({ appData: path.join(tmp, "roaming") })).toBe(exe);
  });

  it("usa a versão portátil ao lado da pasta de builds configurada", async () => {
    const exe = touch("portatil", "Path of Building-PoE2.exe");
    fs.mkdirSync(path.join(tmp, "portatil", "Builds"), { recursive: true });
    expect(
      await findPobExe({
        appData: path.join(tmp, "nada"),
        pobFolder: path.join(tmp, "portatil", "Builds"),
      }),
    ).toBe(exe);
  });

  it("devolve null quando não acha", async () => {
    expect(
      await findPobExe({
        appData: path.join(tmp, "vazio"),
        search: async () => null,
      }),
    ).toBeNull();
  });

  it("procura o portátil nas pastas comuns, sem confundir com o PoB do PoE1", async () => {
    const root = path.join(tmp, "area");
    touch("area", "Jogos", "PoB", "Path of Building.exe");
    const exe = touch("area", "Jogos", "PoE2", "Path of Building-PoE2.exe");
    expect(await searchPobExe([root])).toBe(exe);
  });
});

describe("tasklistHasImage", () => {
  it("reconhece o processo na saída CSV", () => {
    const out =
      '"Path of Building-PoE2.exe","12345","Console","1","210.000 K"\r\n';
    expect(tasklistHasImage(out, "Path of Building-PoE2.exe")).toBe(true);
    expect(tasklistPids(out, "Path of Building-PoE2.exe")).toEqual([12345]);
  });

  it("a mensagem de nenhum processo não conta", () => {
    const out =
      "INFO: No tasks are running which match the specified criteria.\r\n";
    expect(tasklistHasImage(out, "Path of Building-PoE2.exe")).toBe(false);
  });
});
