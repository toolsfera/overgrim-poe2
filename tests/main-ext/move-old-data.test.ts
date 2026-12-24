import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { OLD_APP_NAMES } from "../../ipc/ext/brand";
import { moveOldData } from "../../main/src/ext/move-old-data";

let root: string;
let from: string;
let to: string;
const put = (base: string, file: string, text: string) => {
  const full = path.join(base, file);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, text);
};
const read = (base: string, file: string) =>
  fs.readFileSync(path.join(base, file), "utf8");

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "overgrim-"));
  from = path.join(root, "PoE2 Addon");
  to = path.join(root, "Overgrim");
});
afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

it("traz as configurações e o login, deixa o cache e guarda a pasta antiga", () => {
  put(from, "apt-data/config.json", '{"a":1}');
  put(from, "Network/Cookies", "sessao");
  put(from, "Local Storage/leveldb/LOCK", "");
  put(from, "Cache/data", "lixo");
  // O Electron já pode ter criado a pasta nova, vazia.
  fs.mkdirSync(to);
  expect(moveOldData(from, to)).toBe(true);
  expect(read(to, "apt-data/config.json")).toBe('{"a":1}');
  expect(read(to, "Network/Cookies")).toBe("sessao");
  expect(fs.existsSync(path.join(to, "Cache"))).toBe(false);
  expect(fs.existsSync(path.join(to, "Local Storage/leveldb/LOCK"))).toBe(
    false,
  );
  expect(read(from, "apt-data/config.json")).toBe('{"a":1}');
  expect(fs.readdirSync(root).sort()).toEqual(["Overgrim", "PoE2 Addon"]);
});

it("não toca na pasta nova que já tem dados", () => {
  put(from, "apt-data/config.json", "antigo");
  put(to, "apt-data/config.json", "novo");
  expect(moveOldData(from, to)).toBe(false);
  expect(read(to, "apt-data/config.json")).toBe("novo");
});

it("com dois nomes antigos, vale o mais novo que existir", () => {
  const move = () =>
    OLD_APP_NAMES.some((name) => moveOldData(path.join(root, name), to));
  put(from, "apt-data/config.json", "PoE2 Addon");
  expect(move()).toBe(true);
  expect(read(to, "apt-data/config.json")).toBe("PoE2 Addon");
  fs.rmSync(to, { recursive: true });
  put(path.join(root, "Redmark"), "apt-data/config.json", "Redmark");
  expect(move()).toBe(true);
  expect(read(to, "apt-data/config.json")).toBe("Redmark");
});

it("sem a pasta antiga, não cria nada", () => {
  expect(moveOldData(from, to)).toBe(false);
  expect(fs.existsSync(to)).toBe(false);
});

it("quem já tinha um filtro de loot continua no mesmo arquivo do jogo", () => {
  const file = "apt-data/tool-storage/loot-filter.json";
  put(from, "apt-data/config.json", "{}");
  put(from, file, '{"version":1}');
  moveOldData(from, to);
  expect(JSON.parse(read(to, file)).name).toBe("Exile Companion");
  fs.rmSync(to, { recursive: true });
  put(from, file, '{"version":1,"name":"Meu filtro"}');
  moveOldData(from, to);
  expect(JSON.parse(read(to, file)).name).toBe("Meu filtro");
});
