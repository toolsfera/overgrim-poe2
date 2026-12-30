import {
  buildGaps,
  reasonsFor,
  type BuildForFit,
  type FitReason,
} from "../build-checker/build-fit";
import { addPool, type AddPool } from "./add-pool";
import { effectsFor, type Essence, type EssenceSlot } from "./essences";
import type { ModTierData } from "./mod-tiers";
import { omenGroup, type Omen, type OmenGroupId } from "./omens";

/**
 * Diagnóstico de crafting de um item: slots livres, mods que servem à build e a
 * próxima ação. Regras explicáveis, na ordem em que valem; cada conselho leva o
 * motivo e só cita moeda, essência ou presságio que existe nos dados do jogo.
 */

export type AffixSide = "prefix" | "suffix";

export interface DiagnosisMod {
  label: string;
  /** Prefixo ou sufixo, quando os dados de tier acharam o mod. */
  gen?: AffixSide;
  /** Tier atual (1 = melhor) e o melhor que o nível do item permite. */
  rank?: number;
  bestRankAtLevel?: number;
  fractured: boolean;
  desecrated: boolean;
  /** Refs em inglês dos stats, para cruzar com a build. */
  refs: string[];
  /** Grupo do mod nos dados de tier: o jogo não rola dois do mesmo grupo. */
  group?: string;
}

export interface DiagnosisItem {
  rarity: "normal" | "magic" | "rare" | "unique" | "other";
  corrupted: boolean;
  mirrored: boolean;
  sanctified: boolean;
  slot?: EssenceSlot;
  mods: DiagnosisMod[];
  /** Qualidade atual e a moeda de qualidade da peça (sem ela, a peça não usa). */
  quality?: number;
  qualityClass?: QualityClass;
  /** Encaixes de runa: quantos tem e o máximo da classe. */
  sockets?: { current: number; max: number };
  /** Base em inglês e nível do item: dizem o que ainda pode rolar nele. */
  base?: string;
  itemLevel?: number;
}

/** Moeda de qualidade: armaduras, armas marciais ou armas de conjurador. */
export type QualityClass = "armour" | "martial" | "caster";
export const MAX_QUALITY = 20;

export interface DiagnosisCatalog {
  essences: Essence[];
  omens: Omen[];
  /** Mods por base: sem eles, o plano não diz o que pode entrar no espaço livre. */
  tiers?: ModTierData;
}

/** Mod do item com o veredito da build. */
export interface JudgedMod extends DiagnosisMod {
  /** Lacunas da build que ele cobre; vazio = não ajuda no que falta. */
  reasons: FitReason[];
}

export type Advice =
  | { kind: "locked"; reason: "corrupted" | "mirrored" | "sanctified" }
  | { kind: "unique" }
  | { kind: "make-magic" }
  | {
      kind: "essence";
      /** Perfeita: troca um mod aleatório de um raro; as outras: mágico vira raro. */
      perfect: boolean;
      essences: EssencePick[];
      omens: Omen[];
    }
  | { kind: "regal" }
  | {
      kind: "fracture";
      mod: string;
      /** Poucos mods úteis: a fratura é aleatória e tende a travar um inútil. */
      odds?: { useful: number; total: number };
    }
  | {
      kind: "exalt";
      side: AffixSide | "any";
      omens: Omen[];
      /** Preenche o espaço que a anulação abriu. */
      refill?: boolean;
      /** O que pode entrar em cada lado livre e o que disso ajuda a build. */
      pools?: AddPool[];
      /** Os dois lados têm espaço e o presságio puxa para o lado útil. */
      steered?: boolean;
    }
  | {
      kind: "desecrate";
      side: AffixSide | "any";
      omens: Omen[];
      refill?: boolean;
      /** Só há um espaço: é isto ou o Exaltado, não os dois. */
      instead?: boolean;
    }
  | { kind: "annul"; side: AffixSide | "any"; mods: string[]; omens: Omen[] }
  | { kind: "quality"; currency: QualityClass; quality: number }
  | { kind: "socket"; current: number; max: number }
  | { kind: "done" }
  | { kind: "vaal"; omens: Omen[] };

export interface EssencePick {
  essence: Essence;
  /** Texto do mod garantido nesta peça (inglês, como nos dados). */
  effect: string;
  covers: FitReason[];
}

export interface Diagnosis {
  /** Afixos por lado: quantos tem e o máximo da raridade. */
  prefixes: { used: number; max: number };
  suffixes: { used: number; max: number };
  /** Mods sem lado conhecido (não entram na conta de slots). */
  unknownSide: number;
  mods: JudgedMod[];
  /** Lacunas da build que nenhum mod do item cobre. */
  missing: FitReason[];
  /** Conselhos em ordem: o primeiro é o próximo passo. */
  advice: Advice[];
  /**
   * O resto do caminho do craft, em ordem, depois dos passos de agora. Genérico (sem
   * mods nem presságios): serve para entender aonde o item vai.
   */
  later: Advice[];
}

const MAX_AFFIXES = { magic: 1, rare: 3 } as const;
const MIN_MODS_TO_FRACTURE = 4;
const SIDE_ONLY = /\bonly (prefix|suffix) modifiers\b/i;

export function diagnoseItem(
  item: DiagnosisItem,
  build: BuildForFit | null,
  catalog: DiagnosisCatalog,
): Diagnosis {
  const gaps = build ? buildGaps(build) : null;
  const mods: JudgedMod[] = item.mods.map((mod) => ({
    ...mod,
    reasons:
      build && gaps
        ? dedupe(mod.refs.flatMap((ref) => reasonsFor(ref, gaps, build)))
        : [],
  }));
  const max =
    item.rarity === "magic" || item.rarity === "rare"
      ? MAX_AFFIXES[item.rarity]
      : 0;
  const count = (side: AffixSide) =>
    mods.filter((mod) => mod.gen === side).length;
  const prefixes = { used: count("prefix"), max };
  const suffixes = { used: count("suffix"), max };
  const unknownSide = mods.filter((mod) => !mod.gen).length;
  const missing = build && gaps ? missingGaps(gaps, mods) : [];
  const helps = (text: string) =>
    Boolean(build && gaps && reasonsFor(text, gaps, build).length);
  const advice = adviseFor(item, mods, missing, catalog, helps, {
    prefix: Math.max(0, max - prefixes.used),
    suffix: Math.max(0, max - suffixes.used),
    unknown: unknownSide,
    judged: Boolean(build),
  });

  return {
    prefixes,
    suffixes,
    unknownSide,
    mods,
    missing,
    advice,
    later: laterAdvice(item, mods, advice, Boolean(build)),
  };
}

/** Etapas do craft na ordem em que acontecem. */
const STAGE: Record<Advice["kind"], number> = {
  "locked": -1,
  "unique": -1,
  "make-magic": 0,
  "essence": 1,
  "regal": 1,
  "fracture": 2,
  "exalt": 3,
  "desecrate": 4,
  "annul": 5,
  "quality": 6,
  "socket": 6,
  "done": 7,
  "vaal": 8,
};

function laterAdvice(
  item: DiagnosisItem,
  mods: JudgedMod[],
  now: Advice[],
  judged: boolean,
): Advice[] {
  if (
    item.rarity !== "normal" &&
    item.rarity !== "magic" &&
    item.rarity !== "rare"
  ) {
    return [];
  }

  if (!now.length || now.some((advice) => STAGE[advice.kind] < 0)) {
    return [];
  }

  const current = Math.min(...now.map((advice) => STAGE[advice.kind]));
  const has = (kind: Advice["kind"]) =>
    now.some((advice) => advice.kind === kind);
  const path: Advice[] = [];

  if (item.rarity === "normal" && !has("essence")) {
    path.push({ kind: "regal" });
  }

  if (!mods.some((mod) => mod.fractured)) {
    path.push({ kind: "fracture", mod: "" });
  }

  path.push({ kind: "exalt", side: "any", omens: [] });

  if (!mods.some((mod) => mod.desecrated)) {
    path.push({ kind: "desecrate", side: "any", omens: [] });
  }

  path.push({ kind: "annul", side: "any", mods: [], omens: [] });

  if (!has("quality") && !has("socket")) {
    path.push(...polishAdvice(item));
  }

  path.push({ kind: "done" }, { kind: "vaal", omens: [] });
  const rest = path.filter(
    (advice) => STAGE[advice.kind] > current && !has(advice.kind),
  );

  if (!has("annul")) {
    return rest;
  }

  // Anular abre um espaço: o caminho volta a encher ele, e a fratura passa a valer
  // quando sobrar mais mod útil do que inútil.
  const refill: Advice[] = [
    { kind: "exalt", side: "any", omens: [], refill: true },
  ];

  if (!mods.some((mod) => mod.desecrated)) {
    refill.push({ kind: "desecrate", side: "any", omens: [], refill: true });
  }

  const odds = fractureOdds(mods, judged);

  if (odds && !has("fracture")) {
    refill.push({ kind: "fracture", mod: "", odds });
  }

  return [...refill, ...rest.filter((advice) => advice.kind !== "exalt")];
}

/** Quantos mods ajudam, quando a fratura (aleatória) ainda não vale a pena. */
function fractureOdds(mods: JudgedMod[], judged: boolean) {
  if (!judged || mods.some((mod) => mod.fractured)) {
    return undefined;
  }

  if (mods.length < MIN_MODS_TO_FRACTURE) {
    return undefined;
  }

  const useful = mods.filter((mod) => mod.reasons.length).length;
  return useful * 2 < mods.length ? { useful, total: mods.length } : undefined;
}

interface Slots {
  prefix: number;
  suffix: number;
  unknown: number;
  /** Há build: dá para dizer se um mod serve ou não. */
  judged: boolean;
}

function adviseFor(
  item: DiagnosisItem,
  mods: JudgedMod[],
  missing: FitReason[],
  catalog: DiagnosisCatalog,
  helps: (text: string) => boolean,
  slots: Slots,
): Advice[] {
  if (item.corrupted) {
    return [{ kind: "locked", reason: "corrupted" }];
  }

  if (item.mirrored) {
    return [{ kind: "locked", reason: "mirrored" }];
  }

  if (item.sanctified) {
    return [{ kind: "locked", reason: "sanctified" }];
  }

  if (item.rarity === "unique") {
    return [...polishAdvice(item), { kind: "unique" }];
  }

  if (item.rarity === "other") {
    return [];
  }

  const essences = (perfect: boolean) =>
    item.slot
      ? essencePicks(catalog.essences, item.slot, missing, perfect)
      : [];

  if (item.rarity === "normal") {
    const picks = essences(false);
    return picks.length
      ? [{ kind: "make-magic" }, essenceAdvice(false, picks, [])]
      : [{ kind: "make-magic" }];
  }

  if (item.rarity === "magic") {
    const picks = essences(false);
    return picks.length
      ? [essenceAdvice(false, picks, [])]
      : [{ kind: "regal" }];
  }

  // Raro.
  const advice: Advice[] = [];
  const open = slots.prefix + slots.suffix;
  const known = slots.unknown === 0;

  const fracturable =
    mods.length >= MIN_MODS_TO_FRACTURE && !mods.some((mod) => mod.fractured);
  // A fratura trava um mod aleatório: só vale com pelo menos metade dos mods úteis.
  const keeper =
    fracturable && !fractureOdds(mods, slots.judged)
      ? mods.find(
          (mod) => isTopTier(mod) && (!slots.judged || mod.reasons.length),
        )
      : undefined;

  if (keeper) {
    advice.push({ kind: "fracture", mod: keeper.label });
  }

  if (open > 0 && known) {
    const pools = openPools(item, mods, slots, catalog.tiers, helps);
    // Presságio de lado só quando os dois lados têm espaço e só um deles tem o que
    // a build quer; com um lado só, a moeda já cai nele e o presságio é desperdício.
    const steer = slots.judged ? steerSide(slots, pools) : undefined;
    const side = steer ?? sideOf(slots);
    advice.push({
      kind: "exalt",
      side,
      omens: addOmens(catalog.omens, "exalted", steer, open),
      pools: pools.length ? pools : undefined,
      steered: steer !== undefined,
    });

    if (!mods.some((mod) => mod.desecrated)) {
      advice.push({
        kind: "desecrate",
        side,
        omens: addOmens(catalog.omens, "desecration", steer, open),
        instead: open === 1,
      });
    }
  }

  const useless = slots.judged
    ? mods.filter((mod) => !mod.reasons.length && !mod.fractured)
    : [];

  if (useless.length && (open === 0 || !known)) {
    const picks = essences(true);
    const side = uselessSide(useless);

    if (picks.length) {
      advice.push(
        essenceAdvice(
          true,
          picks,
          omensFor(catalog.omens, "essence", side, "remove").filter((omen) =>
            protects(omen, mods, useless, side),
          ),
        ),
      );
    }

    advice.push({
      kind: "annul",
      side,
      mods: useless.map((mod) => mod.label),
      omens: annulOmens(catalog.omens, mods, useless, side),
    });
  }

  advice.push(...polishAdvice(item));

  if (open === 0 && known && (!slots.judged || !useless.length)) {
    advice.push({ kind: "done" });
    advice.push({
      kind: "vaal",
      omens: omensFor(catalog.omens, "vaal", "any", "any"),
    });
  }

  return advice;
}

function essenceAdvice(
  perfect: boolean,
  essences: EssencePick[],
  omens: Omen[],
): Advice {
  return { kind: "essence", perfect, essences, omens };
}

function isTopTier(mod: DiagnosisMod): boolean {
  return (
    mod.rank !== undefined &&
    (mod.rank === 1 ||
      (mod.bestRankAtLevel !== undefined && mod.rank <= mod.bestRankAtLevel))
  );
}

function sideOf(slots: Slots): AffixSide | "any" {
  if (slots.prefix && !slots.suffix) {
    return "prefix";
  }

  if (slots.suffix && !slots.prefix) {
    return "suffix";
  }

  return "any";
}

/** Qualidade e encaixes: valem em qualquer ponto, mas sempre antes da Vaal. */
function polishAdvice(item: DiagnosisItem): Advice[] {
  const advice: Advice[] = [];
  const quality = item.quality ?? 0;

  if (item.qualityClass && quality < MAX_QUALITY) {
    advice.push({ kind: "quality", currency: item.qualityClass, quality });
  }

  if (item.sockets && item.sockets.current < item.sockets.max) {
    advice.push({ kind: "socket", ...item.sockets });
  }

  return advice;
}

/**
 * Presságios da Anulação que não arriscam um mod útil: o da Luz só tira mods
 * profanados (vale se todo profanado é inútil); o Maior tira dois (vale se todos
 * os mods ao alcance são inúteis); os de lado já vêm filtrados pelo lado.
 */
function annulOmens(
  omens: Omen[],
  mods: JudgedMod[],
  useless: JudgedMod[],
  side: AffixSide | "any",
): Omen[] {
  const removable = mods.filter((mod) => !mod.fractured);
  const inReach =
    side === "any" ? removable : removable.filter((mod) => mod.gen === side);
  const isUseless = (mod: JudgedMod) => useless.includes(mod);
  return omensFor(omens, "annulment", side, "remove").filter((omen) => {
    if (/\bdesecrated modifiers\b/i.test(omen.text)) {
      const desecrated = removable.filter((mod) => mod.desecrated);
      return desecrated.length > 0 && desecrated.every(isUseless);
    }

    if (/\btwo modifiers\b/i.test(omen.text)) {
      return inReach.length >= 2 && inReach.every(isUseless);
    }

    return protects(omen, mods, useless, side);
  });
}

/**
 * Presságio de lado que remove ("remove only suffix modifiers"): só vale se protege
 * um mod útil do outro lado. Se o outro lado não tem nada útil, qualquer remoção
 * já tira um inútil e o presságio é gasto à toa.
 */
function protects(
  omen: Omen,
  mods: JudgedMod[],
  useless: JudgedMod[],
  side: AffixSide | "any",
): boolean {
  if (!SIDE_ONLY.test(omen.text) || side === "any") {
    return true;
  }

  return mods.some(
    (mod) =>
      !mod.fractured &&
      mod.gen !== undefined &&
      mod.gen !== side &&
      !useless.includes(mod),
  );
}

/** O que pode entrar em cada lado com espaço, quando há dados da base. */
function openPools(
  item: DiagnosisItem,
  mods: JudgedMod[],
  slots: Slots,
  tiers: ModTierData | undefined,
  helps: (text: string) => boolean,
): AddPool[] {
  if (!tiers || !item.base || !item.itemLevel) {
    return [];
  }

  const taken = new Set(mods.flatMap((mod) => (mod.group ? [mod.group] : [])));
  const sides: AffixSide[] = [];

  if (slots.prefix) {
    sides.push("prefix");
  }

  if (slots.suffix) {
    sides.push("suffix");
  }

  return sides.flatMap((side) => {
    const pool = addPool(
      tiers,
      item.base!,
      item.itemLevel!,
      side,
      taken,
      helps,
    );
    return pool ? [pool] : [];
  });
}

/** Com os dois lados livres, o lado que tem o que a build quer (se só um tem). */
function steerSide(slots: Slots, pools: AddPool[]): AffixSide | undefined {
  if (!slots.prefix || !slots.suffix || pools.length !== 2) {
    return undefined;
  }

  const helpful = pools.filter((pool) => pool.useful.length);
  return helpful.length === 1 ? helpful[0].side : undefined;
}

/**
 * Presságios para Exaltado e Profanar, só os que ajudam neste item: o de lado quando
 * há um lado a escolher, o Maior (dois mods) quando cabem dois e não há lado a
 * preferir, e o Eco Abissal (rerrolar a revelação), que sempre vale. Ficam de fora
 * os situacionais (catalisador, mesmo tipo, chefes do abismo) e o que corrompe.
 */
function addOmens(
  omens: Omen[],
  group: "exalted" | "desecration",
  steer: AffixSide | undefined,
  open: number,
): Omen[] {
  return omens.filter((omen) => {
    if (omenGroup(omen) !== group || !omenActs(omen.text, "add")) {
      return false;
    }

    const only = SIDE_ONLY.exec(omen.text)?.[1]?.toLowerCase();

    if (only) {
      return only === steer;
    }

    if (/\btwo random modifiers\b/i.test(omen.text)) {
      return open >= 2 && !steer;
    }

    return /\breroll the options\b/i.test(omen.text);
  });
}

function uselessSide(useless: JudgedMod[]): AffixSide | "any" {
  const sides = new Set(useless.map((mod) => mod.gen));

  if (sides.size !== 1) {
    return "any";
  }

  return useless[0].gen ?? "any";
}

/**
 * Presságios do grupo da moeda. Com lado definido, só os que agem nesse lado
 * ("add only prefix modifiers"); com "any", os que não falam de lado.
 */
export function omensFor(
  omens: Omen[],
  group: OmenGroupId,
  side: AffixSide | "any",
  action: "add" | "remove" | "any",
): Omen[] {
  return omens.filter((omen) => {
    if (omenGroup(omen) !== group) {
      return false;
    }

    if (action !== "any" && !omenActs(omen.text, action)) {
      return false;
    }

    const only = SIDE_ONLY.exec(omen.text)?.[1]?.toLowerCase();

    if (!only) {
      return side === "any" || group === "vaal";
    }

    return only === side;
  });
}

function omenActs(text: string, action: "add" | "remove"): boolean {
  if (action === "add") {
    return !/\bremove\b/i.test(text);
  }

  return /\bremove\b/i.test(text);
}

/** Essências que, nesta peça, dão um mod que cobre o que falta na build. */
export function essencePicks(
  essences: Essence[],
  slot: EssenceSlot,
  missing: FitReason[],
  perfect: boolean,
): EssencePick[] {
  if (!missing.length) {
    return [];
  }

  const picks: EssencePick[] = [];

  for (const essence of essences) {
    if ((essence.grade === "perfect") !== perfect) {
      continue;
    }

    for (const effect of effectsFor(essence, slot)) {
      const covers = missing.filter((gap) => textCovers(effect.text, gap));

      if (covers.length) {
        picks.push({ essence, effect: effect.text, covers });
      }
    }
  }

  // A mais forte de cada família primeiro; sem repetir a família.
  const order = ["perfect", "greater", "normal", "lesser"];
  const seen = new Set<string>();
  return picks
    .sort(
      (left, right) =>
        order.indexOf(left.essence.grade) - order.indexOf(right.essence.grade),
    )
    .filter(({ essence }) => {
      if (seen.has(essence.type)) {
        return false;
      }

      seen.add(essence.type);
      return true;
    })
    .slice(0, 4);
}

function textCovers(text: string, gap: FitReason): boolean {
  const fakeBuild: BuildForFit = {
    character: { stats: {} } as BuildForFit["character"],
    findings: [],
    gemTags: new Map(),
  };
  const gaps = gapsOf([gap]);
  return reasonsFor(text, gaps, fakeBuild).some(
    (reason) => JSON.stringify(reason) === JSON.stringify(gap),
  );
}

function gapsOf(reasons: FitReason[]) {
  const gaps: ReturnType<typeof buildGaps> = { res: [] };

  for (const reason of reasons) {
    if (reason.kind === "res") {
      gaps.res.push(reason);
    } else if (reason.kind === "chaos") {
      gaps.chaos = reason;
    } else if (reason.kind === "pool") {
      gaps.pool = reason;
    } else if (reason.kind === "spirit") {
      gaps.spirit = reason;
    }
  }

  return gaps;
}

function missingGaps(gaps: ReturnType<typeof buildGaps>, mods: JudgedMod[]) {
  const covered = new Set(
    mods.flatMap((mod) => mod.reasons.map((reason) => JSON.stringify(reason))),
  );
  const all: FitReason[] = [
    ...gaps.res,
    ...(gaps.chaos ? [gaps.chaos] : []),
    ...(gaps.pool ? [gaps.pool] : []),
    ...(gaps.spirit ? [gaps.spirit] : []),
  ];
  return all.filter((gap) => !covered.has(JSON.stringify(gap)));
}

function dedupe(reasons: FitReason[]): FitReason[] {
  const seen = new Set<string>();
  return reasons.filter((reason) => {
    const key = JSON.stringify(reason);

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
}
