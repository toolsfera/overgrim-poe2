import type { Result } from "neverthrow";
import {
  asObject,
  FieldError,
  readJson,
  requiredNumber,
  requiredString,
  type JsonReadError,
} from "../shared/json-reader";
import { list } from "../shared/localized-json";
import type { LocalizedText } from "../waystone/types";

/** As linhas do efeito, em cada idioma. */
export interface LocalizedLines {
  en: string[];
  pt: string[];
}
export interface AtlasOption {
  name: LocalizedText;
  text: LocalizedLines;
}
export interface AtlasNode extends AtlasOption {
  id: number;
  icon: string;
  x: number;
  y: number;
  /** Só nos nós de escolha: troca de graça a qualquer hora. */
  options: AtlasOption[];
}
export interface AtlasTree {
  start: number;
  nodes: ReadonlyMap<number, AtlasNode>;
  /** Vizinhos de cada nó, nos dois sentidos. */
  links: ReadonlyMap<number, ReadonlySet<number>>;
}

function lines(raw: unknown, path: string): string[] {
  if (Array.isArray(raw) && raw.every((line) => typeof line === "string")) {
    return raw;
  }

  throw new FieldError(path, "string[]");
}

function readOption(
  record: Record<string, unknown>,
  path: string,
): AtlasOption {
  const name = asObject(record.name, `${path}.name`);
  const text = asObject(record.text, `${path}.text`);
  // O nó de partida não tem nome.
  const word = (lang: string) =>
    typeof name[lang] === "string" ? name[lang] : "";
  return {
    name: { en: word("en"), pt: word("pt") },
    text: {
      en: lines(text.en, `${path}.text.en`),
      pt: lines(text.pt, `${path}.text.pt`),
    },
  };
}

/** Lê `public/ext-data/endgame/atlas-tree.json` (dev/game-data/build-atlas-tree.mjs). */
export function parseAtlasTree(json: string): Result<AtlasTree, JsonReadError> {
  return readJson(json, (raw) => {
    const root = asObject(raw, "$");
    const links = new Map<number, Set<number>>();
    const link = (from: number, to: number) =>
      links.set(from, (links.get(from) ?? new Set()).add(to));
    const nodes = list(root, "nodes", "$", (object, path): AtlasNode => {
      const id = requiredNumber(object, "id", path);

      for (const other of object.links as number[]) {
        link(id, other);
        link(other, id);
      }

      return {
        id,
        ...readOption(object, path),
        icon: requiredString(object, "icon", path),
        x: requiredNumber(object, "x", path),
        y: requiredNumber(object, "y", path),
        options: object.options
          ? list(object, "options", path, readOption)
          : [],
      };
    });
    return {
      start: requiredNumber(root, "start", "$"),
      nodes: new Map(nodes.map((node) => [node.id, node])),
      links,
    };
  });
}

/** Aonde ir e por onde passar, pelo nome em inglês. */
export interface AtlasStop {
  target: string;
  via: readonly string[];
}
export interface AtlasStep {
  target: AtlasNode;
  /** O que alocar, na ordem, até chegar nele. */
  path: AtlasNode[];
  /** Pontos gastos ao terminar este passo. */
  total: number;
}

/** O caminho mais curto até cada alvo, a partir do que os passos de antes já pegaram. */
export function atlasRoute(
  tree: AtlasTree,
  stops: readonly AtlasStop[],
): AtlasStep[] {
  const have = new Set([tree.start]);
  const byName = new Map(
    [...tree.nodes.values()].map((node) => [node.name.en, node]),
  );
  return stops.flatMap(({ target: name, via }): AtlasStep[] => {
    const target = byName.get(name);

    if (!target) {
      return [];
    }

    const path = [...via, name].flatMap((stop) => {
      const node = byName.get(stop);
      const way = node ? shortest(tree, have, node.id) : [];
      way.forEach((id) => have.add(id));
      return way;
    });
    return [
      {
        target,
        path: path.map((id) => tree.nodes.get(id)!),
        total: have.size - 1,
      },
    ];
  });
}

function shortest(
  tree: AtlasTree,
  from: ReadonlySet<number>,
  to: number,
): number[] {
  const cameFrom = new Map<number, number>();
  const queue = [...from];
  const seen = new Set(from);

  for (const id of queue) {
    if (id === to) {
      break;
    }

    for (const next of tree.links.get(id) ?? []) {
      if (seen.has(next)) {
        continue;
      }

      seen.add(next);
      cameFrom.set(next, id);
      queue.push(next);
    }
  }

  const path: number[] = [];

  for (let id = to; cameFrom.has(id); id = cameFrom.get(id)!) {
    path.unshift(id);
  }

  return path;
}
