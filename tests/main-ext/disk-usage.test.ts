import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { measureDiskUsage } from "../../main/src/ext/disk-usage/disk-usage";

let root: string;
const put = (file: string, bytes: number) => {
  const full = path.join(root, file);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, Buffer.alloc(bytes));
};

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "overgrim-disk-"));
});
afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

it("soma as subpastas e separa o que a pessoa salvou do cache", async () => {
  put("app/Overgrim.exe", 100);
  put("app/resources/app.asar", 50);
  put("updater/installer.exe", 40);
  put("data/apt-data/config.json", 7);
  put("data/apt-data/tool-storage/endgame.json", 3);
  put("data/Cache/data_0", 20);
  put("data/Preferences", 5);
  const usage = await measureDiskUsage(
    {
      program: path.join(root, "app"),
      updates: path.join(root, "updater"),
      userData: path.join(root, "data"),
    },
    fs.promises,
  );
  expect(usage).toEqual({ program: 150, updates: 40, saved: 10, cache: 25 });
});

it("pasta que não existe vale zero", async () => {
  const usage = await measureDiskUsage(
    { updates: path.join(root, "nada"), userData: path.join(root, "data") },
    fs.promises,
  );
  expect(usage).toEqual({ program: 0, updates: 0, saved: 0, cache: 0 });
});
