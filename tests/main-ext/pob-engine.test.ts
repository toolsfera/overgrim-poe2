import { createHash } from "node:crypto";
import { EventEmitter } from "node:events";
import fs from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EXT_CLIENT_HEADER } from "../../ipc/ext/ai";
import {
  BUILD_FILE_READ_ROUTE,
  BUILD_FILES_ROUTE,
} from "../../ipc/ext/build-files";
import {
  POB_ENGINE_ROUTE,
  readEngineBuild,
  readEngineQuery,
  type EngineBuild,
  type EngineItemGain,
  type EngineOptions,
  type EngineQuery,
  type EngineSkills,
  type EngineSwapGain,
  type EngineModGain,
} from "../../ipc/ext/pob-engine";
import { parsePobXml } from "../../renderer/src/ext/core/pob/parse-pob-xml";
import {
  POB_SLOT,
  pobItemText,
} from "../../renderer/src/ext/core/pob/pob-item-text";
import { addExtRoutes } from "../../main/src/ext/http/ext-routes";
import { CharacterImports } from "../../main/src/ext/pob-engine/character-import";
import {
  findPobEngine,
  PobEngine,
  type EngineChild,
  type PobEngineOptions,
} from "../../main/src/ext/pob-engine/engine";

const ROOT = path.resolve(__dirname, "../..");
const SCRIPTS = path.join(ROOT, "renderer/public/ext-data/pob-engine");

let tmp: string;
let engine: PobEngine | undefined;
beforeEach(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "pob-engine-"));
});
afterEach(() => {
  engine?.stop();
  engine = undefined;
  fs.rmSync(tmp, { recursive: true, force: true });
});

/** Processo falso: responde com o próprio pedido, ou fica mudo. */
class FakeChild extends EventEmitter {
  asked: Array<{ op: string }> = [];
  killed = false;
  pid = undefined;
  constructor(private readonly reply: (op: string) => object | null) {
    super();
  }

  send({ id, text }: { id: number; text: string }) {
    const request = JSON.parse(text) as { op: string };
    this.asked.push(request);
    const reply = this.reply(request.op);

    if (reply) {
      setImmediate(() =>
        this.emit("message", { id, text: JSON.stringify(reply) }),
      );
    }

    return true;
  }

  kill() {
    this.killed = true;
    return true;
  }
}

function fakeEngine(
  reply: (op: string) => object | null = (operation) => ({
    ok: true,
    result: operation,
  }),
  options: Partial<PobEngineOptions> = {},
) {
  const children: FakeChild[] = [];
  engine = new PobEngine({
    worker: "",
    scripts: [SCRIPTS],
    userDir: path.join(tmp, "user"),
    start: () => {
      const child = new FakeChild(reply);
      children.push(child);
      return child as unknown as EngineChild;
    },
    ...options,
  });
  return { engine, children };
}

const ops = (child: FakeChild) =>
  child.asked.map(({ op: operation }) => operation);

describe("motor do PoB num processo à parte", () => {
  it("carrega a build uma vez e responde a repetida da memória", async () => {
    const { engine, children } = fakeEngine();
    await engine.ask("pob", { xml: "<a/>" }, { op: "skills" });
    await engine.ask("pob", { xml: "<a/>" }, { op: "skills" });
    await engine.ask("pob", { xml: "<a/>" }, { op: "supports", index: 1 });
    expect(ops(children[0])).toEqual(["load", "skills", "supports"]);
  });

  it("build nova é lida de novo no mesmo processo", async () => {
    const { engine, children } = fakeEngine();
    await engine.ask("pob", { xml: "<a/>" }, { op: "skills" });
    await engine.ask("pob", { xml: "<b/>" }, { op: "skills" });
    expect(children).toHaveLength(1);
    expect(ops(children[0])).toEqual(["load", "skills", "load", "skills"]);
  });

  it("pedidos juntos esperam a vez", async () => {
    const { engine, children } = fakeEngine();
    await Promise.all([
      engine.ask("pob", { xml: "<a/>" }, { op: "skills" }),
      engine.ask("pob", { xml: "<a/>" }, { op: "supports", index: 2 }),
    ]);
    expect(ops(children[0])).toEqual(["load", "skills", "supports"]);
  });

  it("motor travado é encerrado, e o próximo pedido abre outro", async () => {
    let mute = true;
    const { engine, children } = fakeEngine(
      (operation) => (mute ? null : { ok: true, result: operation }),
      { timeoutMs: 20 },
    );
    expect(await engine.ask("pob", { xml: "<a/>" }, { op: "skills" })).toEqual({
      ok: false,
      error: "timeout",
    });
    expect(children[0].killed).toBe(true);
    mute = false;
    expect(
      await engine.ask("pob", { xml: "<a/>" }, { op: "skills" }),
    ).toMatchObject({
      ok: true,
    });
    expect(children).toHaveLength(2);
  });

  it("lembra a resposta depois de fechar e de trocar de build", async () => {
    const { engine, children } = fakeEngine();
    await engine.ask("pob", { xml: "<a/>" }, { op: "skills" });
    engine.stop();
    await engine.ask("pob", { xml: "<b/>" }, { op: "skills" });
    await engine.ask("pob", { xml: "<a/>" }, { op: "skills" });
    expect(children).toHaveLength(2);
    expect(ops(children[1])).toEqual(["load", "skills"]);
  });

  it("fecha depois de um tempo parado", async () => {
    const { engine, children } = fakeEngine(undefined, { idleMs: 10 });
    await engine.ask("pob", { xml: "<a/>" }, { op: "skills" });
    await new Promise((resolve) => setTimeout(resolve, 40));
    expect(children[0].killed).toBe(true);
  });

  it("falha do motor vira resposta, e não fica na memória", async () => {
    let broken = true;
    const { engine } = fakeEngine((operation) =>
      broken && operation === "skills"
        ? { ok: false, detail: "x" }
        : { ok: true, result: operation },
    );
    expect(await engine.ask("pob", { xml: "<a/>" }, { op: "skills" })).toEqual({
      ok: false,
      error: "failed",
      detail: "x",
    });
    broken = false;
    expect(
      await engine.ask("pob", { xml: "<a/>" }, { op: "skills" }),
    ).toMatchObject({
      ok: true,
    });
  });
});

describe("personagem que o PoB baixou", () => {
  const character = { name: "Fulano", equipment: [], skills: [], passives: {} };
  const xmlOf = (name: string) =>
    `<PathOfBuilding2><Import lastCharacterHash="${createHash("sha1").update(name).digest("hex")}"/></PathOfBuilding2>`;
  const response = () => path.join(tmp, "poe_api_response.json");
  const imports = () => new CharacterImports(path.join(tmp, "copy.json"));

  it("vale mesmo depois de o PoB usar o arquivo para outra resposta", async () => {
    fs.writeFileSync(response(), JSON.stringify({ character }));
    const first = imports();
    expect((await first.latest(tmp))?.character.name).toBe("Fulano");
    fs.writeFileSync(response(), JSON.stringify({ characters: [] }));
    expect((await first.latest(tmp))?.character.name).toBe("Fulano");
    // E depois de reabrir o app.
    expect((await imports().latest(tmp))?.character.name).toBe("Fulano");
  });

  it("sem arquivo, ou com ele pela metade, não há importação", async () => {
    expect(await imports().latest(tmp)).toBeNull();
    fs.writeFileSync(response(), '{"character": {"na');
    expect(await imports().latest(tmp)).toBeNull();
  });

  it("atualiza só a última build do personagem, e só se for mais velha", async () => {
    const builds: Record<string, string> = {
      "plano.xml": xmlOf("Fulano"),
      "atual.xml": xmlOf("Fulano"),
      "outro.xml": xmlOf("Beltrano"),
    };
    const target = async (atualMs: number) =>
      await imports().target(
        [
          { file: "plano.xml", modifiedMs: 10 },
          { file: "atual.xml", modifiedMs: atualMs },
          { file: "outro.xml", modifiedMs: 90 },
        ],
        { character, modifiedMs: 100 },
        async (file) => builds[file],
      );
    expect((await target(50))?.file).toBe("atual.xml");
    expect(await target(200)).toBeNull();
  });
});

describe.skipIf(process.platform !== "win32")("importar sem salvar", () => {
  it("a build muda de data e de conteúdo assim que o PoB baixa o personagem", async () => {
    // Um computador sem PoB: nenhuma das pastas onde se procura é a de verdade.
    for (const name of [
      "APPDATA",
      "LOCALAPPDATA",
      "USERPROFILE",
      "HOME",
      "ProgramFiles",
      "ProgramFiles(x86)",
    ]) {
      vi.stubEnv(name, tmp);
    }

    const pob = path.join(tmp, "Path of Building Community (PoE2)");
    const builds = path.join(tmp, "Path of Building (PoE2)", "Builds");
    fs.mkdirSync(pob, { recursive: true });
    fs.mkdirSync(builds, { recursive: true });

    for (const file of [
      "lua51.dll",
      "Launch.lua",
      "Path of Building-PoE2.exe",
    ]) {
      fs.writeFileSync(path.join(pob, file), "");
    }

    const hash = createHash("sha1").update("Fulano").digest("hex");
    const build = path.join(builds, "a.xml");
    fs.writeFileSync(build, `<a><Import lastCharacterHash="${hash}"/></a>`);
    fs.utimesSync(build, 1000, 1000);
    const character = {
      name: "Fulano",
      equipment: [],
      skills: [],
      passives: {},
    };
    const { engine, children } = fakeEngine((operation) => ({
      ok: true,
      result: `<${operation}/>`,
    }));
    const server: Server = createServer();
    addExtRoutes(server, {
      loadConfig: async () => null,
      documentsDir: () => tmp,
      pobEngine: engine,
      characterImports: new CharacterImports(path.join(tmp, "copy.json")),
    });
    await new Promise<void>((resolve) =>
      server.listen(0, "127.0.0.1", resolve),
    );
    const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    const get = async (route: string) =>
      await (
        await fetch(url + route, { headers: { [EXT_CLIENT_HEADER]: "1" } })
      ).json();
    const read = `${BUILD_FILE_READ_ROUTE}?kind=pob&file=a.xml`;

    try {
      const list = `${BUILD_FILES_ROUTE}?kind=pob`;
      expect((await get(list)).files[0].modifiedMs).toBe(1_000_000);
      expect((await get(read)).contents).toContain("lastCharacterHash");
      const response = path.join(pob, "poe_api_response.json");
      fs.writeFileSync(response, JSON.stringify({ character }));
      expect((await get(list)).files[0].modifiedMs).toBe(
        fs.statSync(response).mtimeMs,
      );
      expect((await get(read)).contents).toBe("<import/>");
      await get(read);
      expect(ops(children[0])).toEqual(["import"]);
    } finally {
      vi.unstubAllEnvs();
      await new Promise((resolve) => server.close(resolve));
    }
  });
});

describe("pergunta que vem da tela", () => {
  it("aceita só as conhecidas", () => {
    expect(readEngineQuery({ op: "skills", x: 1 })).toEqual({ op: "skills" });
    expect(readEngineQuery({ op: "supports", index: 2, slot: 3 })).toEqual({
      op: "supports",
      index: 2,
      slot: 3,
    });
    expect(readEngineQuery({ op: "load", xml: "x" })).toBeNull();
    expect(readEngineQuery({ op: "supports", index: 0 })).toBeNull();
    expect(readEngineQuery({ op: "mods", index: 1, mods: [[]] })).toBeNull();
    expect(readEngineQuery({ op: "mods", index: 1, mods: [[1]] })).toBeNull();
    expect(readEngineQuery(null)).toBeNull();
  });

  it("peça só entra com um lugar do corpo e texto de tamanho razoável", () => {
    const item = { op: "item", slot: "Ring 1", text: "Rarity: MAGIC" };
    expect(readEngineQuery(item)).toEqual(item);
    expect(readEngineQuery({ ...item, slot: "Flask 1" })).toBeNull();
    expect(readEngineQuery({ ...item, text: "x".repeat(9000) })).toBeNull();
    expect(readEngineQuery({ ...item, without: true })).toEqual({
      ...item,
      without: true,
    });
    const swaps = [{ skill: "SkillGemX", put: "A", take: "B" }];
    expect(readEngineQuery({ op: "swaps", swaps })).toEqual({
      op: "swaps",
      swaps,
    });
    expect(
      readEngineQuery({ op: "swaps", swaps: [{ skill: "x" }] }),
    ).toBeNull();
    expect(readEngineBuild({ xml: "<a/>", swaps })).toEqual({
      xml: "<a/>",
      swaps,
    });
    expect(readEngineBuild({ xml: "<a/>", swaps: [{}] })).toBeNull();
    const worn = [{ slot: "Gloves", text: "Rarity: MAGIC" }];
    expect(readEngineBuild({ xml: "<a/>", worn })).toEqual({
      xml: "<a/>",
      worn,
    });
    expect(readEngineBuild({ xml: "<a/>", worn: [{ slot: "x" }] })).toBeNull();
    expect(readEngineBuild({ worn })).toBeNull();
  });

  it("a rota recusa pedido sem build e avisa quando não há PoB", async () => {
    // Um computador sem PoB: nenhuma das pastas onde se procura é a de verdade.
    for (const name of [
      "APPDATA",
      "LOCALAPPDATA",
      "USERPROFILE",
      "HOME",
      "ProgramFiles",
      "ProgramFiles(x86)",
    ]) {
      vi.stubEnv(name, tmp);
    }

    const server: Server = createServer();
    addExtRoutes(server, {
      loadConfig: async () => null,
      documentsDir: () => tmp,
      pobEngine: fakeEngine().engine,
    });
    await new Promise<void>((resolve) =>
      server.listen(0, "127.0.0.1", resolve),
    );
    const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}${POB_ENGINE_ROUTE}`;
    const post = async (body: object) =>
      await fetch(url, {
        method: "POST",
        headers: { [EXT_CLIENT_HEADER]: "1" },
        body: JSON.stringify(body),
      });

    try {
      expect((await post({ query: { op: "skills" } })).status).toBe(400);
      const answer = await post({
        xml: "<a/>",
        query: { op: "skills" },
      });
      expect(await answer.json()).toEqual({
        ok: false,
        error: process.platform === "win32" ? "not-found" : "unsupported",
      });
    } finally {
      vi.unstubAllEnvs();
      await new Promise((resolve) => server.close(resolve));
    }
  });
});

const pobDir = await findPobEngine({
  appData: process.env.APPDATA,
  localAppData: process.env.LOCALAPPDATA,
});

/** Só onde o PoB está instalado: confere a conversa com o motor de verdade. */
describe.skipIf(!pobDir)("motor de verdade", () => {
  /** `POB_BUILD_XML`: um arquivo salvo no PoB, para bater com os números que ele gravou. */
  const file =
    process.env.POB_BUILD_XML ??
    path.join(ROOT, "fixtures/pob/synthetic-witch-lvl68.xml");
  const xml = fs.readFileSync(file, "utf8");

  it("mede habilidades, reforços e mods sem escrever na pasta do PoB", async () => {
    const userDir = path.join(tmp, "user");
    engine = new PobEngine({
      worker: path.join(ROOT, "main/src/ext/pob-engine/worker.ts"),
      scripts: [SCRIPTS],
      userDir,
    });
    const before = fs.readdirSync(pobDir!).sort();
    const skills = await engine.ask(pobDir!, { xml }, { op: "skills" });

    if (!skills.ok) {
      throw new Error(skills.detail);
    }

    const { skills: list, effectiveLife } = skills.result as EngineSkills;
    expect(list.length).toBeGreaterThan(0);
    const main = [...list].sort((left, right) => right.damage - left.damage)[0];

    const saved = (stat: string) =>
      Number(
        new RegExp(`Stat stat="${stat}" value="([\\d.]+)"`).exec(xml)?.[1],
      );

    if (process.env.POB_BUILD_XML) {
      expect(effectiveLife).toBeCloseTo(saved("TotalEHP"), 3);
      const minion = /MinionStat stat="CombinedDPS" value="([\d.]+)"/.exec(xml);
      const group = Number(/mainSocketGroup="(\d+)"/.exec(xml)?.[1]);
      expect(list.find((skill) => skill.index === group)?.damage).toBeCloseTo(
        Number(minion?.[1]),
        3,
      );
      console.info(JSON.stringify(skills.result, null, 1));
    }

    if (main.damage > 0) {
      const options = await engine.ask(
        pobDir!,
        { xml },
        {
          op: "supports",
          index: main.index,
        },
      );

      if (!options.ok) {
        throw new Error(options.detail);
      }

      expect((options.result as EngineOptions).options.length).toBeGreaterThan(
        20,
      );
    }

    const mods = await engine.ask(
      pobDir!,
      { xml },
      {
        op: "mods",
        index: main.index,
        mods: [["+100 to maximum Life"], ["not a real modifier line"]],
      },
    );

    if (!mods.ok) {
      throw new Error(mods.detail);
    }

    const [life, unknown] = mods.result as EngineModGain[];
    expect(life && life.life).toBeGreaterThan(0);
    expect(unknown).toBe(false);
    expect(fs.readdirSync(pobDir!).sort()).toEqual(before);
    expect(fs.readdirSync(userDir)).toEqual([]);
  }, 60_000);

  it("mede uma peça no lugar da outra, e a peça trocada vira a da conta", async () => {
    engine = new PobEngine({
      worker: path.join(ROOT, "main/src/ext/pob-engine/worker.ts"),
      scripts: [SCRIPTS],
      userDir: path.join(tmp, "user"),
    });
    const ask = async (query: EngineQuery, worn?: EngineBuild["worn"]) => {
      const answer = await engine!.ask(pobDir!, { xml, worn }, query);

      if (!answer.ok) {
        throw new Error(answer.detail);
      }

      return answer.result as EngineItemGain;
    };
    // Medir outra peça não pode deixar rastro nas contas seguintes.
    await ask({
      op: "item",
      slot: "Weapon 1",
      text: "Rarity: NORMAL\nWithered Wand\nQuality: 0\nImplicits: 0",
    });

    // A peça da build no próprio lugar não muda nada: o texto que montamos diz o que o PoB sabe.
    for (const item of parsePobXml(xml)._unsafeUnwrap().items) {
      const text = pobItemText(item);

      if (!text) {
        continue;
      }

      const slot = POB_SLOT[item.slot];
      const same = await ask({ op: "item", slot, text });

      // A build sintética tem bases inventadas, que o PoB não conhece.
      if (!same && !process.env.POB_BUILD_XML) {
        continue;
      }

      if (process.env.POB_BUILD_XML) {
        console.info(slot, JSON.stringify(same));
      }

      expect(same && Math.abs(same.damage), text).toBeLessThan(0.5);
      expect(same && Math.abs(same.life), text).toBeLessThan(0.5);
    }

    const belt = {
      slot: "Belt",
      text: "Rarity: RARE\nx\nRawhide Belt\nQuality: 0\nImplicits: 0\n+500 to maximum Life\nnot a real modifier line",
    };
    const gain = await ask({ op: "item", ...belt });
    expect(gain && gain.life).toBeGreaterThan(0);
    expect(gain && gain.unread).toEqual(["not a real modifier line"]);
    const off = await ask({ op: "item", ...belt, without: true });
    expect(off && off.life).toBeLessThan(0);
    const equipped = await ask({ op: "item", ...belt }, [belt]);
    expect(equipped && equipped.life).toBeCloseTo(0, 5);
    expect(
      await ask({
        op: "item",
        slot: "Belt",
        text: "Rarity: NORMAL\nNo Such Base",
      }),
    ).toBe(false);
  }, 60_000);

  // Só com uma build de verdade: a sintética não tem reforços que o PoB conheça.
  it.skipIf(!process.env.POB_BUILD_XML)(
    "mede trocas de reforço sem mexer na build",
    async () => {
      engine = new PobEngine({
        worker: path.join(ROOT, "main/src/ext/pob-engine/worker.ts"),
        scripts: [SCRIPTS],
        userDir: path.join(tmp, "user"),
      });
      const ask = async (query: EngineQuery) => {
        const answer = await engine!.ask(pobDir!, { xml }, query);

        if (!answer.ok) {
          throw new Error(answer.detail);
        }

        return answer.result;
      };
      const { skills } = (await ask({ op: "skills" })) as EngineSkills;
      const skill = skills
        .filter((skill) => skill.supports.length && skill.id)
        .sort((left, right) => right.damage - left.damage)[0];
      const take = [...skill.supports].sort(
        (left, right) => right.gain - left.gain,
      )[0];
      const [out, again, unknown] = (await ask({
        op: "swaps",
        swaps: [
          { skill: skill.id!, take: take.name },
          { skill: skill.id!, take: take.name },
          { skill: skill.id!, take: take.name, put: "No Such Gem" },
        ],
      })) as EngineSwapGain[];
      // Tirar custa o que "O que ajuda" diz que ele rende.
      expect(out && (100 / (100 + out.damage) - 1) * 100).toBeCloseTo(
        take.gain,
        3,
      );
      expect(again).toEqual(out);
      expect(unknown).toBe(false);
      // Trocas marcadas como feitas entram na build: a mesma não acha mais o que tirar.
      const swaps = [{ skill: skill.id!, take: take.name }];
      const done = await engine!.ask(
        pobDir!,
        { xml, swaps },
        { op: "swaps", swaps },
      );
      expect(done).toEqual({ ok: true, result: [false] });
    },
    60_000,
  );
});
