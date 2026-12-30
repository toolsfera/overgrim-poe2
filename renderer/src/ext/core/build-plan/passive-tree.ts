import type { Result } from "neverthrow";
import {
  asObject,
  FieldError,
  readJson,
  type JsonReadError,
} from "../shared/json-reader";

export interface PassiveNode {
  /** O id de texto do guia e do jogo. */
  id: string;
  /** O número do nó no jogo e no PoB; o guia usa o id de texto. */
  hash: number;
  name: string;
  namePt: string;
  /** Notável ou pedra angular: os que o jogador reconhece pelo nome. */
  notable: boolean;
  /** Não custa ponto: o início da ascendência e as opções de um nó de escolha. */
  free: boolean;
}

export interface PassiveTree {
  /** Pelo id de texto do `.build.json`, ex.: `minion_reservation2___`. */
  byId: ReadonlyMap<string, PassiveNode>;
  /** Vizinhos de cada nó, nos dois sentidos. */
  links: ReadonlyMap<number, ReadonlySet<number>>;
}

/** Lê `public/ext-data/reference/passives.json`: `id: [número, nome, 1 notável + 2 sem custo, ...vizinhos]`. */
export function parsePassiveTree(
  json: string,
): Result<PassiveTree, JsonReadError> {
  return readJson(json, (raw) => {
    const root = asObject(raw, "$");

    if (!Array.isArray(root.names)) {
      throw new FieldError("$.names", "list");
    }

    const names = root.names as [string, string][];
    const byId = new Map<string, PassiveNode>();
    const links = new Map<number, Set<number>>();
    const link = (from: number, to: number) => {
      const set = links.get(from) ?? new Set();
      links.set(from, set.add(to));
    };

    for (const [id, value] of Object.entries(asObject(root.nodes, "$.nodes"))) {
      const row = value as number[];

      if (!Array.isArray(row) || !names[row[1]]) {
        throw new FieldError(`$.nodes.${id}`, "[hash, name, notable, ...]");
      }

      const [hash, name, flags, ...neighbours] = row;
      byId.set(id, {
        id,
        hash,
        name: names[name][0],
        namePt: names[name][1],
        notable: (flags & 1) !== 0,
        free: (flags & 2) !== 0,
      });

      for (const other of neighbours) {
        link(hash, other);
        link(other, hash);
      }
    }

    return { byId, links };
  });
}
