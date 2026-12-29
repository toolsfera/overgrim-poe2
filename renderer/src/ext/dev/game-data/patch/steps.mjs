// @ts-check
/**
 * De onde sai cada JSON do jogo. Fonte nova: um `build-*.mjs` ao lado e uma linha em `STEPS`.
 * Um passo que falha devolve os arquivos dele como estavam e os outros seguem. Arquivo em que só mudou a
 * data da geração também volta: senão todo app baixaria de novo a mesma coisa.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { EXT_DATA, RENDERER, SCRIPTS } from "./files.mjs";
import { diffEntries, entriesOf } from "./report.mjs";

/**
 * @typedef {{ pob: string, repoe: string, pages: string }} Sources
 * @typedef {{ id: string, script: string, args?: (s: Sources) => string[], outputs: string[], after?: string, slow?: boolean }} Step
 */

/** @type {Step[]} */
export const STEPS = [
  {
    id: "crafting",
    script: "build-crafting-data.mjs",
    args: ({ pob, repoe }) => ["--pob", pob, "--repoe", repoe],
    outputs: ["omens", "mod-tiers", "essences", "augments"].map(
      (name) => `crafting/${name}.json`,
    ),
  },
  {
    id: "referencia",
    script: "build-reference-data.mjs",
    args: ({ pob, repoe }) => ["--pob", pob, "--repoe", repoe],
    outputs: ["bases", "unique-mods", "gems", "areas"].map(
      (name) => `reference/${name}.json`,
    ),
  },
  {
    // Completa o gems.json que o passo anterior refez: um sem o outro deixaria gema sem grupo.
    id: "gemas",
    after: "referencia",
    script: "build-gem-details.mjs",
    outputs: ["reference/gems.json", "reference/gem-descriptions.pt.json"],
  },
  {
    id: "icones",
    script: "build-item-icons.mjs",
    args: ({ repoe }) => ["--repoe", repoe, "--check"],
    outputs: ["reference/item-icons.json"],
  },
  {
    id: "nomes-de-gema",
    script: "build-gem-names.mjs",
    outputs: ["reference/gem-names.json", "reference/gem-names.pt.json"],
  },
  {
    id: "mapas",
    script: "build-map-names.mjs",
    outputs: ["reference/map-names.json"],
  },
  {
    id: "passivas",
    script: "build-passives.mjs",
    outputs: ["reference/passives.json"],
  },
  {
    id: "ascendencias",
    script: "build-passive-notes.mjs",
    outputs: ["reference/passive-notes.json"],
  },
  {
    id: "arvore-do-atlas",
    script: "build-atlas-tree.mjs",
    outputs: ["endgame/atlas-tree.json"],
  },
  {
    // Uns 5 minutos no poe2db; a campanha só muda em versão grande.
    id: "campanha",
    script: "build-area-sights.mjs",
    args: ({ pages }) => ["--cache", pages],
    outputs: ["reference/area-sights.json"],
    slow: true,
  },
];

/** @returns {Promise<{ ok: boolean, output: string }>} */
function run(
  /** @type {string} */ command,
  /** @type {string[]} */ args,
  cwd = RENDERER,
) {
  return new Promise((resolve) => {
    const child = spawn(command, args, { cwd });
    let output = "";
    const keep = (/** @type {Buffer} */ data) => (output += data.toString());
    child.stdout.on("data", keep);
    child.stderr.on("data", keep);
    child.on("error", (e) => resolve({ ok: false, output: e.message }));
    child.on("close", (code) => resolve({ ok: code === 0, output }));
  });
}

/** Baixa só as pastas que os geradores leem do PoB e do RePoE. */
export async function fetchSources(/** @type {string} */ work) {
  const clone = async (
    /** @type {string} */ repo,
    /** @type {string} */ name,
    /** @type {string[]} */ paths,
  ) => {
    const target = path.join(work, name);
    const steps = [
      ["clone", "-q", "--depth", "1", "--filter=blob:none", "--no-checkout"]
        .concat(`https://github.com/${repo}`)
        .concat(target),
      ["-C", target, "sparse-checkout", "set", "--no-cone", ...paths],
      ["-C", target, "checkout", "-q", "HEAD"],
    ];
    for (const args of steps) {
      const { ok, output } = await run("git", args);
      if (!ok) throw new Error(`${repo}: ${output.trim()}`);
    }
    return target;
  };
  const [pob, repoe] = await Promise.all([
    clone("PathOfBuildingCommunity/PathOfBuilding-PoE2", "pob2", [
      "/src/Data/*.lua",
      "/src/Data/Bases/",
      "/src/Data/Uniques/",
      "/src/Data/Skills/",
    ]),
    clone("repoe-fork/poe2", "repoe2", [
      "/data/base_items.json",
      "/data/uniques.json",
      "/data/world_areas.json",
    ]),
  ]);
  return { pob, repoe };
}

const sameData = (/** @type {string} */ a, /** @type {string} */ b) => {
  const diff = diffEntries(entriesOf(JSON.parse(a)), entriesOf(JSON.parse(b)));
  return Object.values(diff).every((list) => !list.length);
};

const readOutputs = (
  /** @type {string[]} */ files,
  /** @type {string} */ root,
) =>
  files.map((file) => {
    const full = path.join(root, file);
    return { full, body: fs.existsSync(full) ? fs.readFileSync(full) : null };
  });

/** Devolve o arquivo em que só a data da geração mudou. */
function restoreUnchanged(
  /** @type {ReturnType<typeof readOutputs>} */ before,
) {
  for (const { full, body } of before)
    if (body && sameData(body.toString(), fs.readFileSync(full, "utf8")))
      fs.writeFileSync(full, body);
}

/** A mensagem do erro. O Node a escreve antes da pilha, e só o fim da saída não diria o motivo. */
export function errorOf(/** @type {string} */ output) {
  const lines = output.trim().split("\n");
  const at = lines.findIndex((line) => /^\w*Error\b/.test(line));
  return (at < 0 ? lines.slice(-6) : lines.slice(at, at + 4)).join("\n");
}

/** Roda um passo; se ele falhar, os arquivos dele voltam ao que eram. */
export async function runStep(
  /** @type {Step} */ step,
  /** @type {Sources} */ sources,
  { root = EXT_DATA, scripts = SCRIPTS } = {},
) {
  const before = readOutputs(step.outputs, root);
  const result = await run(process.execPath, [
    path.join(scripts, step.script),
    ...(step.args?.(sources) ?? []),
  ]);
  const broken =
    result.ok &&
    step.outputs.find((file) => {
      try {
        JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));
        return false;
      } catch {
        return true;
      }
    });
  if (result.ok && !broken) {
    restoreUnchanged(before);
    return { id: step.id, ok: true, error: "" };
  }
  for (const { full, body } of before)
    if (body) fs.writeFileSync(full, body);
    else fs.rmSync(full, { force: true });
  return {
    id: step.id,
    ok: false,
    error: broken ? `${broken} saiu quebrado` : errorOf(result.output),
  };
}

/** Todos os passos: os independentes juntos, os que completam outro depois dele. */
export async function runSteps({
  slow = false,
  all = STEPS,
  root = EXT_DATA,
  scripts = SCRIPTS,
  sourcesIn = fetchSources,
} = {}) {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), "poe2-patch-"));
  const steps = all.filter((step) => slow || !step.slow);
  const places = { root, scripts };
  // Dois passos escrevem o gems.json: só no fim dá para saber se ele mudou.
  const before = readOutputs(
    [...new Set(steps.flatMap((s) => s.outputs))],
    root,
  );
  try {
    const sources = {
      ...(await sourcesIn(work)),
      pages: path.join(work, "paginas"),
    };
    /** @type {{ id: string, ok: boolean, error: string }[]} */
    const done = await Promise.all(
      steps
        .filter((s) => !s.after)
        .map((step) => runStep(step, sources, places)),
    );
    for (const step of steps.filter((s) => s.after)) {
      const parent = done.find((d) => d.id === step.after);
      done.push(
        parent?.ok
          ? await runStep(step, sources, places)
          : { id: step.id, ok: false, error: `depende de ${step.after}` },
      );
    }
    restoreUnchanged(before);
    return done;
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}
