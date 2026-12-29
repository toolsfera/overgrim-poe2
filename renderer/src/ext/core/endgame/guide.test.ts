import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseAreaSights, portraitSlug } from "../reference/area-sights";
import { atlasRoute, parseAtlasTree } from "./atlas-tree";
import { parseMechanics } from "./endgame";
import { parseGuide } from "./guide";

const read = (file: string) => readFileSync(`public/${file}`, "utf8");
const raw = read("ext-data/endgame/guide.json");
const guide = parseGuide(raw)._unsafeUnwrap();
const tree = parseAtlasTree(
  read("ext-data/endgame/atlas-tree.json"),
)._unsafeUnwrap();
const nodes = [...tree.nodes.values()];

describe("guia de fim de jogo", () => {
  it("toda figura, item e mecânica citada existe", () => {
    const art = [
      ...guide.stages.map((s) => s.art),
      ...guide.maps.map((m) => m.art),
      ...guide.rewards.flatMap((r) => r.art ?? []),
      ...guide.atlas.trees.map((x) => x.mechanic),
    ];
    expect(
      art.filter((a) => !existsSync(`public/images/ext/endgame/${a}.webp`)),
    ).toEqual([]);
    const items = read("data/en/items.ndjson");
    const cited = [
      ...guide.rewards.flatMap((r) => r.item ?? []),
      ...[...raw.matchAll(/\[\[([^\]]+)\]\]/g)].map(([, name]) => name),
    ];
    expect(
      cited.filter((name) => !items.includes(`"refName": "${name}"`)),
    ).toEqual([]);
    const { mechanics } = parseMechanics(
      read("ext-data/endgame/mechanics.json"),
    )._unsafeUnwrap();
    const known = mechanics.map((m) => m.id);
    expect(
      guide.atlas.trees.filter((x) => !known.includes(x.mechanic)),
    ).toEqual([]);
  });

  it("não usa rolar em português", () => {
    expect(raw).not.toMatch(/\brola(r|m|gem|gens)?\b/i);
  });
});

describe("rota do Atlas", () => {
  const steps = atlasRoute(tree, guide.atlas.route);

  it("cada passo existe na árvore e custa o que o guia diz", () => {
    expect(steps.map((s) => [s.target.name.en, s.total])).toEqual([
      ["Eons of Contamination", 3],
      ["Eons of Domination", 6],
      ["Adaptive Biology", 8],
      ["Eons of Escalation", 10],
      ["Environment of the Exceptional", 15],
      ["Spires of the Precursors", 18],
      ["Precursor Influence", 21],
      ["Mutating Monsters", 23],
      ["Matriarch's Power", 25],
      ["Divine Power", 26],
    ]);
  });

  it("não passa pelo nó que só abre depois do Monólito Ardente", () => {
    const names = steps.flatMap((s) => s.path.map((n) => n.name.en));
    expect(names).not.toContain("Cataclysm's Wake");
    expect(new Set(names).size).toBe(names.length);
  });

  it("as escolhas sugeridas são opções do próprio nó", () => {
    for (const { node, first, later } of guide.atlas.choices) {
      const options = nodes
        .find((n) => n.name.en === node)
        ?.options.map((o) => o.name.en);
      expect(options).toContain(first);

      if (later) {
        expect(options).toContain(later);
      }
    }
  });

  it("a árvore cheia custa o que o guia diz, fora os nós de mapa único", () => {
    const UNIQUE_MAPS = 5;
    expect(nodes.length - 1 - UNIQUE_MAPS).toBe(guide.atlas.total);
  });
});

describe("retratos da campanha", () => {
  it("todo chefe e raro tem o seu", () => {
    const areas = parseAreaSights(
      read("ext-data/reference/area-sights.json"),
    )._unsafeUnwrap();
    const missing = [...areas.values()]
      .flatMap((area) => area.sights)
      .filter((s) => s.kind === "boss" || s.kind === "rare")
      .map((s) => portraitSlug(s.name.en))
      .filter(
        (slug) => !existsSync(`public/images/ext/sights/heads/${slug}.webp`),
      );
    expect(missing).toEqual([]);
  });
});
