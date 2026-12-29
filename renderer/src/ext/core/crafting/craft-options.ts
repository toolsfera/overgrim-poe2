import { MAX_QUALITY, type DiagnosisItem } from "./item-diagnosis";

/** Métodos de craft que a Oficina lista, na ordem do jogo (moedas, depois mecânicas). */
export const CRAFT_OPTIONS = [
  "transmute",
  "augment",
  "regal",
  "alchemy",
  "chaos",
  "exalted",
  "annul",
  "divine",
  "fracture",
  "essence",
  "desecrate",
  "quality",
  "socket",
  "vaal",
  "temple",
] as const;
export type CraftOptionId = (typeof CRAFT_OPTIONS)[number];

export type CraftBlock =
  | "corrupted"
  | "mirrored"
  | "sanctified"
  | "unique"
  | "not-equipment"
  | "needs-normal"
  | "needs-magic"
  | "needs-rare"
  | "needs-magic-or-rare"
  | "magic-full"
  | "rare-full"
  | "no-mods"
  | "few-mods"
  | "has-fractured"
  | "has-desecrated"
  | "no-essence"
  | "quality-max"
  | "no-quality"
  | "sockets-full"
  | "no-sockets"
  | "needs-corrupted";

export interface CraftOption {
  id: CraftOptionId;
  /** Sem motivo: dá para usar agora. */
  block?: CraftBlock;
}

const MAX_MODS = { magic: 2, rare: 6 } as const;
const MIN_MODS_TO_FRACTURE = 4;

/**
 * Todos os métodos e se valem para o item como ele está: o que está riscado diz o
 * motivo, como no Craft of Exile. Não decide o melhor caminho; isso é o diagnóstico.
 */
export function craftOptions(item: DiagnosisItem): CraftOption[] {
  return CRAFT_OPTIONS.map((id) => ({ id, block: blockOf(id, item) }));
}

function blockOf(
  id: CraftOptionId,
  item: DiagnosisItem,
): CraftBlock | undefined {
  if (id === "temple") {
    return item.corrupted ? undefined : "needs-corrupted";
  }

  if (item.mirrored) {
    return "mirrored";
  }

  if (item.corrupted) {
    return "corrupted";
  }

  if (item.sanctified) {
    return "sanctified";
  }

  if (item.rarity === "other") {
    return "not-equipment";
  }

  const { rarity, mods } = item;
  const count = mods.length;
  const rare = rarity === "rare";
  const magic = rarity === "magic";
  // Moedas que mexem nos afixos não valem em único.
  const affixBlock = (): CraftBlock | undefined =>
    rarity === "unique" ? "unique" : undefined;

  switch (id) {
    case "transmute":
    case "alchemy":
      return affixBlock() ?? (rarity === "normal" ? undefined : "needs-normal");
    case "augment":
      if (affixBlock()) {
        return "unique";
      }

      if (!magic) {
        return "needs-magic";
      }

      return count < MAX_MODS.magic ? undefined : "magic-full";
    case "regal":
      return affixBlock() ?? (magic ? undefined : "needs-magic");
    case "chaos":
      if (affixBlock()) {
        return "unique";
      }

      if (!rare) {
        return "needs-rare";
      }

      return count ? undefined : "no-mods";
    case "exalted":
      if (affixBlock()) {
        return "unique";
      }

      if (!rare) {
        return "needs-rare";
      }

      return count < MAX_MODS.rare ? undefined : "rare-full";
    case "annul":
      if (affixBlock()) {
        return "unique";
      }

      if (!rare && !magic) {
        return "needs-magic-or-rare";
      }

      return mods.some((mod) => !mod.fractured) ? undefined : "no-mods";
    case "divine":
      return count ? undefined : "no-mods";
    case "fracture":
      if (affixBlock()) {
        return "unique";
      }

      if (!rare) {
        return "needs-rare";
      }

      if (mods.some((mod) => mod.fractured)) {
        return "has-fractured";
      }

      return count >= MIN_MODS_TO_FRACTURE ? undefined : "few-mods";
    case "essence":
      if (affixBlock()) {
        return "unique";
      }

      if (!rare && !magic) {
        return "needs-magic-or-rare";
      }

      return item.slot ? undefined : "no-essence";
    case "desecrate":
      if (affixBlock()) {
        return "unique";
      }

      if (!rare) {
        return "needs-rare";
      }

      if (mods.some((mod) => mod.desecrated)) {
        return "has-desecrated";
      }

      return count < MAX_MODS.rare ? undefined : "rare-full";
    case "quality":
      if (!item.qualityClass) {
        return "no-quality";
      }

      return (item.quality ?? 0) < MAX_QUALITY ? undefined : "quality-max";
    case "socket":
      if (!item.sockets) {
        return "no-sockets";
      }

      return item.sockets.current < item.sockets.max
        ? undefined
        : "sockets-full";
    case "vaal":
      return undefined;
  }
}
