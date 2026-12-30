import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import { readManifest } from "@ipc/ext/game-data";
import { readBase, readUnique } from "../build-reference-data.mjs";
import { augmentSlotsOf } from "../pob-names.mjs";
import { hashFiles, nextManifest } from "./manifest.mjs";
import { steamText } from "./news.mjs";
import {
  compareFile,
  diffEntries,
  entriesOf,
  reviewList,
  writeReport,
} from "./report.mjs";
import { handWritten, readBasis, savedSnapshot } from "./snapshot.mjs";
import { imageExists } from "./images.mjs";
import { errorOf, runStep, runSteps, STEPS } from "./steps.mjs";
import { formatBreaks, knownVocabulary } from "./vocabulary.mjs";

const work = mkdtempSync(join(tmpdir(), "patch-"));
afterAll(() => rmSync(work, { recursive: true, force: true }));

describe("manifesto dos dados", () => {
  const saved = readManifest(
    JSON.parse(readFileSync("public/ext-data/manifest.json", "utf8")),
  );
  it("está em dia (senão: node src/ext/dev/game-data/patch.mjs manifest)", () => {
    expect(saved?.files).toEqual(hashFiles());
  });
  it("a data só anda quando algo muda", () => {
    const later = new Date("2030-01-01T00:00:00.000Z");
    expect(nextManifest(saved, saved!, later)).toEqual(saved);
    expect(
      nextManifest(saved, { ...saved!, game: "1.0.0d" }, later).builtAt,
    ).toBe(later.toISOString());
  });
});

describe("textos escritos à mão", () => {
  const basis = readBasis();
  const snapshot = savedSnapshot();
  it("todo texto diz em que se apoia, e nada sobra", () => {
    expect(Object.keys(basis).sort()).toEqual(
      handWritten()
        .map((text) => text.id)
        .sort(),
    );
  });
  it("o que o texto usa existe no jogo", () => {
    const missing = Object.entries(basis).flatMap(([id, value]) => [
      ...(value.glossary ?? []).filter((entry) => !snapshot.glossary[entry]),
      ...(value.atlas ?? []).filter((atla) => !snapshot.atlas[atla]),
      ...(value.words?.length
        ? []
        : [`${id} sem palavra para achar nas notícias`]),
    ]);
    expect(missing).toEqual([]);
  });
  it("as passivas citadas têm o nome do jogo", () => {
    const names = new Set(
      Object.values(snapshot.atlas).map((atla) => `${atla.en}|${atla.pt}`),
    );
    const { mechanics } = JSON.parse(
      readFileSync("public/ext-data/endgame/mechanics.json", "utf8"),
    ) as {
      mechanics: { passives?: { name: { en: string; pt: string } }[] }[];
    };
    const wrong = mechanics
      .flatMap((mechanic) => mechanic.passives ?? [])
      .map((part) => `${part.name.en}|${part.name.pt}`)
      .filter((name) => !names.has(name));
    expect(wrong).toEqual([]);
  });

  const breach = {
    id: "mechanics/breach",
    name: "Fenda",
    file: "endgame/mechanics.json",
    areas: [],
  };
  it("aponta o texto quando o termo dele muda ou some", () => {
    const after = structuredClone(snapshot);
    after.glossary.ContainsBreach.text = "Breaches now last forever.";
    expect(reviewList(snapshot, snapshot, basis, [breach])).toEqual([]);
    const [found] = reviewList(snapshot, after, basis, [breach]);
    expect(found.reasons[0]).toContain("Breaches now last forever.");
    Reflect.deleteProperty(after.glossary, "ContainsBreach");
    expect(
      reviewList(snapshot, after, basis, [breach])[0].reasons[0],
    ).toContain("saiu do jogo");
  });
  it("aponta também pelo que as notícias citam", () => {
    const [found] = reviewList(
      snapshot,
      snapshot,
      basis,
      [breach],
      "Unstable Breaches reward more.",
    );
    expect(found.reasons).toEqual(["as notícias falam de: breach"]);
  });
});

describe("comparação dos dados", () => {
  it("lista o que entrou, saiu e mudou, e ignora o carimbo da origem", () => {
    const old = {
      source: { pobCommit: "a" },
      gems: [{ name: "Fireball", level: 1 }, { name: "Spark" }],
    };
    const now = {
      source: { pobCommit: "b" },
      gems: [{ name: "Fireball", level: 2 }, { name: "Arc" }],
    };
    expect(diffEntries(entriesOf(old), entriesOf(now))).toEqual({
      added: ["Arc"],
      removed: ["Spark"],
      changed: ["Fireball"],
    });
  });
  it("nome novo na árvore não faz as outras passivas parecerem mudadas", () => {
    const old = { names: [["Mana", "Mana"]], nodes: { a: [1, 0, 0] } };
    const now = {
      names: [
        ["Life", "Vida"],
        ["Mana", "Mana"],
      ],
      nodes: { a: [1, 1, 0], b: [2, 0, 1] },
    };
    expect(diffEntries(entriesOf(old), entriesOf(now))).toEqual({
      added: ["Life [b]"],
      removed: [],
      changed: [],
    });
  });
  it("o relatório diz o passo que falhou e o texto para rever", () => {
    const empty = { added: [], removed: [], changed: [] };
    const report = writeReport({
      from: { game: "1.0.0c", export: "1.0.0.5.3" },
      to: { game: "1.0.0d", export: "1.0.0.6" },
      steps: [{ id: "icones", ok: false, error: "HTTP 500" }],
      files: [
        { file: "reference/gems.json", diff: { ...empty, added: ["Arc"] } },
      ],
      review: [{ ...handWritten()[0], reasons: ["**Troop** mudou"] }],
      terms: empty,
      breaks: ["**tipo de base** novo: Buckler"],
      news: [],
      newsError: "",
      reading: [],
      upstream: "Em dia.",
    });

    for (const part of [
      "# Patch 1.0.0d",
      "**icones**",
      "HTTP 500",
      "Entrou (1): Arc",
      "- [ ] `mechanics/conquerors`",
      "**Troop** mudou",
      "## ⚠️ O app não sabe ler estes dados",
      "novo: Buckler",
    ]) {
      expect(report).toContain(part);
    }
  });
  it("tira a marcação da Steam", () => {
    expect(
      steamText("[h1]Patch[/h1][img]x.png[/img]\n[url=http://a]nota[/url]"),
    ).toBe("Patch\nnota");
  });
});

describe("fonte que mudou de formato", () => {
  // Falhou aqui? As telas perderiam itens sem dar erro. Ensine o nome ao app, ou traduza em
  // pob-names.mjs. Só depois rode: node src/ext/dev/game-data/patch.mjs vocabulary
  it("o app sabe ler todos os nomes dos dados", () => {
    expect(formatBreaks()).toEqual([]);
  });
  it("diz o nome que entrou e o que sumiu", () => {
    const known = knownVocabulary();
    const now = {
      ...known,
      "tipo de base": known["tipo de base"].map((type) =>
        type === "Shield" ? "Buckler" : type,
      ),
    };
    expect(formatBreaks(known, now)).toEqual([
      "**tipo de base** (`reference/bases.json`) novo: Buckler; sumiu: Shield",
    ]);
  });
  it("escudo e bordão ficam com os tipos que o app instalado conhece", () => {
    const base = { name: "X", type: "Buckler", subType: "Evasion" };
    expect(readBase(base)).toMatchObject({
      type: "Shield",
      subType: "Evasion",
    });
    expect(readBase({ name: "Y", type: "Quarterstaff" })).toMatchObject({
      type: "Staff",
      subType: "Warstaff",
    });
  });
  it("o encaixe genérico de escudo vira os escudos que faltam", () => {
    expect(augmentSlotsOf({ targe: 1, shield: 2, sceptre: 3 })).toEqual([
      ["targe", 1],
      ["buckler", 2],
      ["crest shield", 2],
      ["tower shield", 2],
      ["sceptre", 3],
    ]);
  });
  it("o único fica só com as linhas da versão atual", () => {
    const unique = readUnique(
      [
        "Headhunter",
        "Heavy Belt",
        "Version: Pre 1.0.0",
        "Version: Current",
        "Implicits: 2",
        "{version:1}Has (1-3) Charm Slot",
        "{version:2}{tags:charm}Has (1-2) Charm Slot",
        "{version:1}{tags:attribute}+(20-40) to Strength",
        "{version:2}{tags:attribute}+(10-20) to Strength",
      ].join("\n"),
    ) as { implicits: { text: string }[]; mods: { text: string }[] };
    expect(unique.implicits).toEqual([{ text: "Has (1-2) Charm Slot" }]);
    expect(unique.mods).toEqual([{ text: "+(10-20) to Strength" }]);
  });
  it("o relatório desconfia quando muda muita coisa e mostra amostras", () => {
    const list = (level: number) =>
      entriesOf({
        gems: ["Arc", "Spark", "Orb"].map((name) => ({ name, level })),
      });
    const file = compareFile("reference/gems.json", list(1), list(2));
    expect(file.samples?.[0]).toMatchObject({ name: "Arc" });
    const report = writeReport({
      from: { game: "1.0.0c", export: "1" },
      to: { game: "1.0.0d", export: "2" },
      steps: [],
      files: [file],
      review: [],
      terms: file.diff,
      breaks: [],
      news: [],
      newsError: "",
      reading: [],
      upstream: "",
    });
    expect(report).toContain("Mudou 100% do arquivo");
    expect(report).toContain('agora: {"name":"Arc","level":2}');
  });
});

describe("passos", () => {
  it("todo passo entrega o que o gerador dele exige", () => {
    const sources = { pob: "pob", repoe: "repoe", pages: "pages" };

    for (const step of STEPS) {
      const code = readFileSync(`src/ext/dev/game-data/${step.script}`, "utf8");
      const asked = [...code.matchAll(/"(?:falta|informe) (--[a-z]+)/g)];

      for (const [, flag] of asked) {
        expect(step.args?.(sources) ?? [], step.id).toContain(flag);
      }
    }
  });
  it("o erro contado é a mensagem, não o fim da pilha", () => {
    const stack = Array.from({ length: 9 }, (_, i) => `    at f${i} (x:1)`);
    const output = ["file:///x.mjs:24", "Error: falta --cache", ...stack];
    expect(errorOf(output.join("\n"))).toContain("Error: falta --cache");
    expect(errorOf("git: sem rede")).toBe("git: sem rede");
  });
  it("cada passo tem gerador e só escreve em ext-data", () => {
    for (const step of STEPS) {
      expect(readFileSync(`src/ext/dev/game-data/${step.script}`)).toBeTruthy();

      for (const file of step.outputs) {
        expect(readFileSync(`public/ext-data/${file}`)).toBeTruthy();
      }

      if (step.after) {
        expect(STEPS.map((text) => text.id)).toContain(step.after);
      }
    }
  });
  it.each([
    ["termina com erro", "process.exit(1)"],
    ["grava JSON quebrado", ""],
  ])("um passo que %s devolve o arquivo antigo", async (_, end) => {
    const root = join(work, "data");
    mkdirSync(join(root, "a"), { recursive: true });
    const file = join(root, "a/x.json");
    writeFileSync(file, '{"ok":true}');
    writeFileSync(
      join(work, "ruim.mjs"),
      `import fs from "node:fs"; fs.writeFileSync(${JSON.stringify(file)}, "{"); ${end}`,
    );
    const step = { id: "ruim", script: "ruim.mjs", outputs: ["a/x.json"] };
    const result = await runStep(
      step,
      { pob: "", repoe: "", pages: "" },
      { root, scripts: work },
    );
    expect(result.ok).toBe(false);
    expect(readFileSync(file, "utf8")).toBe('{"ok":true}');
  });
  it("arquivo escrito por dois passos volta quando só a data mudou", async () => {
    const root = join(work, "dois");
    mkdirSync(root, { recursive: true });
    const file = join(root, "x.json");
    const old = '{"source":{"generatedAt":"antes"},"gems":{"A":{"group":1}}}';
    writeFileSync(file, old);
    const script = (name: string, gem: string) => {
      const json = `{"source":{"generatedAt":"agora"},"gems":{"A":${gem}}}`;
      writeFileSync(
        join(work, name),
        `import fs from "node:fs"; fs.writeFileSync(${JSON.stringify(file)}, ${JSON.stringify(json)});`,
      );
      return { id: name, script: name, outputs: ["x.json"] };
    };
    const done = await runSteps({
      all: [
        script("um.mjs", "{}"),
        { ...script("dois.mjs", '{"group":1}'), after: "um.mjs" },
      ],
      root,
      scripts: work,
      sourcesIn: async () => ({ pob: "", repoe: "" }),
    });
    expect(done.every((step) => step.ok)).toBe(true);
    expect(readFileSync(file, "utf8")).toBe(old);
  });
  it("imagem só não existe com 404; servidor ocupado tenta de novo ou falha", async () => {
    const answers = (...codes: number[]) =>
      vi.fn(async () => {
        const status = codes.shift() ?? 503;
        return new Response(null, { status });
      });
    const check = (ask: typeof fetch) =>
      imageExists("https://x/y.webp", { ask, waitMs: 0 });
    expect(await check(answers(404))).toBe(false);
    expect(await check(answers(503, 200))).toBe(true);
    await expect(check(answers())).rejects.toThrow("HTTP 503");
  });
});
