import type { Result } from "neverthrow";
import {
  FieldError,
  asObject,
  optionalNumber,
  readJson,
  requiredString,
  type JsonReadError,
} from "../shared/json-reader";

/**
 * Presságios: o que cada um faz, agrupados pela moeda ou mecânica que mudam.
 * Dados gerados do RePoE (src/ext/dev/game-data/build-crafting-data.mjs); a
 * tradução fica em omens.pt.json e só vale enquanto o texto em inglês for o mesmo.
 */

export interface Omen {
  id: string;
  /** Nome em inglês, como nos dados do jogo. */
  name: string;
  dropLevel: number;
  /** Descrição do jogo em inglês; vazia quando os dados não trazem. */
  text: string;
}

/** Tradução à mão: o texto em inglês que ela traduz e o texto traduzido. */
export type OmenTranslations = Record<string, { en: string; pt: string }>;

export type OmenGroupId =
  | "exalted"
  | "regal"
  | "chaos"
  | "annulment"
  | "alchemy"
  | "essence"
  | "desecration"
  | "divine"
  | "vaal"
  | "chance"
  | "waystone"
  | "logbook"
  | "other";

export interface OmenGroupSpec {
  id: OmenGroupId;
  /** Moeda do jogo que o grupo muda, para nome e ícone no idioma do jogo. */
  currency?: string;
}

/** Ordem na tela: crafting primeiro, depois mapas, expedição e o resto. */
export const OMEN_GROUPS: readonly OmenGroupSpec[] = [
  { id: "exalted", currency: "Exalted Orb" },
  { id: "regal", currency: "Regal Orb" },
  { id: "chaos", currency: "Chaos Orb" },
  { id: "annulment", currency: "Orb of Annulment" },
  { id: "alchemy", currency: "Orb of Alchemy" },
  { id: "essence" },
  { id: "desecration" },
  { id: "divine", currency: "Divine Orb" },
  { id: "vaal", currency: "Vaal Orb" },
  { id: "chance", currency: "Orb of Chance" },
  { id: "waystone" },
  { id: "logbook", currency: "Expedition Logbook" },
  { id: "other" },
];

/**
 * Regras na ordem em que valem: a primeira que bate decide. Pedra-guia antes do
 * Orbe do Caos (os de mapa também usam caos) e anulação antes de profanação
 * (Presságio da Luz anula modificadores profanados).
 */
const RULES: Array<[OmenGroupId, RegExp]> = [
  ["waystone", /\bWaystone\b/],
  ["exalted", /\bExalted Orb\b/],
  ["regal", /\bRegal Orb\b/],
  ["chaos", /\bChaos Orb\b/],
  ["annulment", /\bOrb of Annulment\b/],
  ["alchemy", /\bOrb of Alchemy\b/],
  ["essence", /\bEssence\b/],
  ["divine", /\bDivine Orb\b/],
  ["vaal", /\bVaal Orb\b/],
  ["chance", /\bOrb of Chance\b/],
  ["desecration", /\bDesecrat/],
  ["logbook", /\bLogbook\b/],
];

export function omenGroup(omen: Omen): OmenGroupId {
  return RULES.find(([, exp]) => exp.test(omen.text))?.[0] ?? "other";
}

export interface OmenSection {
  group: OmenGroupSpec;
  omens: Omen[];
}

/** Presságios por grupo, na ordem da tela; grupos vazios somem. */
export function omenSections(omens: Omen[]): OmenSection[] {
  const byGroup = new Map<OmenGroupId, Omen[]>();

  for (const omen of omens) {
    const id = omenGroup(omen);
    byGroup.set(id, [...(byGroup.get(id) ?? []), omen]);
  }

  return OMEN_GROUPS.filter((spec) => byGroup.has(spec.id)).map((group) => ({
    group,
    omens: byGroup.get(group.id)!,
  }));
}

const PREAMBLE = /^While this item is active in your inventory,?\s*/i;

/** A frase sem o "enquanto estiver ativo no inventário", que vale para todos. */
export function omenEffectEn(text: string): string {
  const body = text.replace(PREAMBLE, "").trim();

  if (!body) {
    return "";
  }

  const sentence = body[0].toUpperCase() + body.slice(1);
  return /[.!?]$/.test(sentence) ? sentence : `${sentence}.`;
}

/**
 * Texto do presságio no idioma pedido. A tradução só vale se foi feita para o
 * texto atual; depois de um patch que muda o texto, volta ao inglês.
 */
export function omenEffect(
  omen: Omen,
  translations: OmenTranslations,
  locale: string,
): { text: string; translated: boolean } {
  const entry = translations[omen.id];

  if (locale === "pt" && entry && entry.en === omen.text) {
    return { text: entry.pt, translated: true };
  }

  return { text: omenEffectEn(omen.text), translated: locale !== "pt" };
}

/** O que muda de um presságio para o outro da mesma moeda, nos dois idiomas. */
const KEY_PART =
  /(só (?:sufixos|prefixos|modificadores profanados|os modificadores implícitos)|número máximo de (?:sufixos|prefixos)|dois modificadores|modificador de menor nível|do mesmo tipo|da mesma classe|sempre muda|não destrói|não dão .+?(?=\.)|de (?:Kurgal|Amanamu|Ulaman)|com (?:Medved|Olroth|Uhtred|Vorana)|toda a qualidade de catalisador|corrompe o item|o santifica|only (?:suffix|prefix|desecrated|implicit) modifiers|only reroll implicit modifiers|maximum number of (?:suffix|prefix) modifiers|two (?:random )?modifiers|lowest level modifier|same type|same item class|always result in change|not destroy|do not grant .+?(?=\.)|(?:Kurgal|Amanamu|Ulaman) modifier|(?:Medved|Olroth|Uhtred|Vorana) encounter|all catalyst quality|corrupting the item|sanctify it)/i;

/** O efeito em pedaços: os marcados (`key`) são o que diferencia o presságio dos vizinhos. */
export function omenEffectParts(
  text: string,
): Array<{ text: string; key: boolean }> {
  return text
    .split(KEY_PART)
    .map((part, i) => ({ text: part, key: i % 2 === 1 }))
    .filter((part) => part.text);
}

export function parseOmens(json: string): Result<Omen[], JsonReadError> {
  return readJson(json, (raw) => {
    const root = asObject(raw, "$");

    if (!Array.isArray(root.omens)) {
      throw new FieldError("$.omens", "array");
    }

    return root.omens.map((omen, i) => {
      const path = `$.omens[${i}]`;
      const obj = asObject(omen, path);
      return {
        id: requiredString(obj, "id", path),
        name: requiredString(obj, "name", path),
        dropLevel: optionalNumber(obj, "dropLevel", path) ?? 1,
        text: requiredString(obj, "text", path),
      };
    });
  });
}

export function parseOmenTranslations(
  json: string,
): Result<OmenTranslations, JsonReadError> {
  return readJson(json, (raw) => {
    const root = asObject(raw, "$");
    const omens = asObject(root.omens, "$.omens");
    const out: OmenTranslations = {};

    for (const [id, value] of Object.entries(omens)) {
      const path = `$.omens.${id}`;
      const obj = asObject(value, path);
      out[id] = {
        en: requiredString(obj, "en", path),
        pt: requiredString(obj, "pt", path),
      };
    }

    return out;
  });
}

/** O que o presságio limita: pôr só um lado da peça, ou o que sai dela. */
export const OMEN_AIMS = ["prefix", "suffix", "remove"] as const;
export type OmenAim = (typeof OMEN_AIMS)[number];
export type OmenAimDetail =
  OmenAim | `remove_${"prefix" | "suffix"}` | `most_${"prefix" | "suffix"}`;

/** Lido do texto em inglês do jogo, que é o que não muda com o idioma. */
export function omenAim({
  text,
}: Pick<Omen, "text">): OmenAimDetail | undefined {
  const side = /(?:only|maximum number of) (prefix|suffix)/i
    .exec(text)?.[1]
    .toLowerCase() as "prefix" | "suffix" | undefined;

  if (side && /maximum number of/i.test(text)) {
    return `most_${side}`;
  }

  if (/will remove/i.test(text)) {
    return side ? `remove_${side}` : "remove";
  }

  return side;
}
