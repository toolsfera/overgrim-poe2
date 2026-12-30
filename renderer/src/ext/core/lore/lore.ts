import type { Result } from "neverthrow";
import type { LocalizedText } from "../waystone/types";
import {
  asObject,
  FieldError,
  optionalString,
  readJson,
  requiredNumber,
  requiredOneOf,
  requiredString,
  type JsonObject,
  type JsonReadError,
} from "../shared/json-reader";

/** "draft": escrito por nós e ainda não conferido na wiki; "reviewed": conferido. */
export type LoreStatus = "draft" | "reviewed";

export interface LoreAct {
  act: number;
  title: LocalizedText;
  summary: LocalizedText;
  /** O modo detalhado; parágrafos separados por linha em branco. */
  details?: LocalizedText;
  status: LoreStatus;
}

/** Um lugar da campanha, contado quando o personagem chega nele. */
export interface LorePlace {
  /** Área (id do areas.json); o nome sai dos dados do jogo. */
  area: string;
  act: number;
  /** Resumo curto para o modo Rápido; sem ele, cai para `text`. */
  summary?: LocalizedText;
  text: LocalizedText;
}

export interface LoreCharacter {
  id: string;
  /** Nome em inglês, como o jogo e a wiki escrevem. */
  name: string;
  /** Nome no jogo em português, quando é diferente do inglês. */
  namePt?: string;
  act: number;
  kind: "npc" | "boss";
  /** Área da campanha (id do areas.json) em que a história dele se abre; sem área, abre com o ato. */
  area?: string;
  role: LocalizedText;
  summary: LocalizedText;
  /** O modo detalhado, sem contar o que só se descobre depois. */
  details?: LocalizedText;
  /** Página do personagem na wiki da comunidade. */
  wiki: string;
  /** Retrato na wiki, carregado pela URL quando a janela abre; vazio enquanto ninguém preencheu. */
  image: string;
  status: LoreStatus;
}

export interface LoreData {
  intro: LocalizedText;
  acts: LoreAct[];
  characters: LoreCharacter[];
  places: LorePlace[];
}

/** Só links e imagens da wiki da comunidade, por https. */
const WIKI_HOSTS = ["www.poe2wiki.net", "poe2wiki.net"];

export function isWikiUrl(url: string): boolean {
  try {
    const unit = new URL(url);
    return unit.protocol === "https:" && WIKI_HOSTS.includes(unit.hostname);
  } catch {
    return false;
  }
}

/** Campo com o texto nos dois idiomas. */
export function localizedField(
  obj: JsonObject,
  key: string,
  path: string,
): LocalizedText {
  const raw = asObject(obj[key], `${path}.${key}`);
  return {
    en: requiredString(raw, "en", `${path}.${key}`),
    pt: optionalString(raw, "pt", `${path}.${key}`),
  };
}

const withDetails = (obj: JsonObject, path: string) =>
  obj.details ? { details: localizedField(obj, "details", path) } : {};

function status(obj: JsonObject, path: string): LoreStatus {
  return obj.status === undefined
    ? "draft"
    : requiredOneOf(obj, "status", path, ["draft", "reviewed"] as const);
}

function list(root: JsonObject, key: string): unknown[] {
  if (!Array.isArray(root[key])) {
    throw new FieldError(`$.${key}`, "array");
  }

  return root[key] as unknown[];
}

export function parseLore(json: string): Result<LoreData, JsonReadError> {
  return readJson(json, (raw) => {
    const root = asObject(raw, "$");
    const acts = list(root, "acts").map((left, i): LoreAct => {
      const path = `$.acts[${i}]`;
      const obj = asObject(left, path);
      return {
        act: requiredNumber(obj, "act", path),
        title: localizedField(obj, "title", path),
        summary: localizedField(obj, "summary", path),
        ...withDetails(obj, path),
        status: status(obj, path),
      };
    });
    const characters = list(root, "characters").map(
      (entry, i): LoreCharacter => {
        const path = `$.characters[${i}]`;
        const obj = asObject(entry, path);
        const wiki = requiredString(obj, "wiki", path);

        if (!isWikiUrl(wiki)) {
          throw new FieldError(`${path}.wiki`, "wiki url");
        }

        const image = optionalString(obj, "image", path) ?? "";
        const area = optionalString(obj, "area", path);
        const namePt = optionalString(obj, "namePt", path);
        return {
          id: requiredString(obj, "id", path),
          name: requiredString(obj, "name", path),
          ...(namePt ? { namePt } : {}),
          act: requiredNumber(obj, "act", path),
          kind: requiredOneOf(obj, "kind", path, ["npc", "boss"] as const),
          ...(area ? { area } : {}),
          role: localizedField(obj, "role", path),
          summary: localizedField(obj, "summary", path),
          ...withDetails(obj, path),
          wiki,
          // Endereço fora da wiki fica sem retrato em vez de carregar de qualquer lugar.
          image: isWikiUrl(image) ? image : "",
          status: status(obj, path),
        };
      },
    );
    const places = (root.places === undefined ? [] : list(root, "places")).map(
      (part, i): LorePlace => {
        const path = `$.places[${i}]`;
        const obj = asObject(part, path);
        return {
          area: requiredString(obj, "area", path),
          act: requiredNumber(obj, "act", path),
          ...(obj.summary
            ? { summary: localizedField(obj, "summary", `${path}.summary`) }
            : {}),
          text: localizedField(obj, "text", path),
        };
      },
    );
    return {
      intro: localizedField(root, "intro", "$"),
      acts,
      characters,
      places,
    };
  });
}
