import assert from "node:assert/strict";
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { createDevProfile, parseDevProfile } from "./dev-profile.mjs";

async function sandbox(t) {
  const dir = await mkdtemp(path.join(tmpdir(), "overgrim-dev-test-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

test("parses all three launchers and preserves the default", () => {
  assert.equal(parseDevProfile([]), undefined);
  assert.deepEqual(parseDevProfile(["zero"]), { mode: "zero" });
  assert.equal(path.basename(parseDevProfile(["ongoing"]).source), "Overgrim");
  assert.deepEqual(parseDevProfile(["upgrade", "backup with spaces"]), {
    mode: "upgrade",
    source: path.resolve("backup with spaces"),
  });
  assert.throws(() => parseDevProfile(["upgrade"]), /Uso:/);
  assert.throws(() => parseDevProfile(["ongoing", "unrelated"]), /Uso:/);
});

test("zero starts empty every time", async (t) => {
  const dir = await sandbox(t);
  const first = await createDevProfile({ mode: "zero" }, dir);
  await writeFile(path.join(first, "marker"), "");
  const second = await createDevProfile({ mode: "zero" }, dir);
  assert.notEqual(first, second);
  assert.deepEqual(await readdir(second), []);
});

for (const mode of ["ongoing", "upgrade"]) {
  test(mode + " copies saved data and isolates writes", async (t) => {
    const dir = await sandbox(t);
    const source = path.join(dir, "old profile");
    const data = path.join(source, "apt-data");
    await mkdir(path.join(data, "tool-storage"), { recursive: true });
    await writeFile(path.join(data, "config.json"), '{"skin":"overgrim"}');
    await writeFile(path.join(data, "tool-storage", "progress.json"), "{}");
    await writeFile(path.join(data, "pob-import.json"), "{}");
    await writeFile(path.join(data, "log.txt"), "skip");
    await writeFile(path.join(source, "SingletonLock"), "skip");

    const copy = await createDevProfile({ mode, source }, dir);
    const copiedData = path.join(copy, "apt-data");
    assert.deepEqual(await readdir(copy), ["apt-data"]);
    assert.deepEqual(await readdir(copiedData), [
      "config.json",
      "pob-import.json",
      "tool-storage",
    ]);
    assert.equal(
      await readFile(
        path.join(copiedData, "tool-storage", "progress.json"),
        "utf8",
      ),
      "{}",
    );
    await writeFile(path.join(copiedData, "config.json"), "{}");
    assert.equal(
      await readFile(path.join(data, "config.json"), "utf8"),
      '{"skin":"overgrim"}',
    );
  });
}

test("upgrade rejects an invalid backup before creating a profile", async (t) => {
  const dir = await sandbox(t);
  await assert.rejects(
    createDevProfile(
      { mode: "upgrade", source: path.join(dir, "missing") },
      dir,
    ),
    /Perfil sem apt-data/,
  );
  assert.deepEqual(await readdir(dir), []);
});
