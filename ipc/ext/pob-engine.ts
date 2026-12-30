/**
 * Contrato da rota que faz contas com o motor do Path of Building instalado.
 * POST com `{ xml, worn, query }`: a build inteira vai junto, e o main só relê o que mudou.
 */
export const POB_ENGINE_ROUTE = "/ext-api/pob-engine";
/** Margem para a build colada (o XML passa de 1 MB só em builds com muitas variações). */
export const POB_ENGINE_MAX_BYTES = 8 * 1024 * 1024;
export const POB_ENGINE_MAX_MODS = 600;

/** Uma peça no texto do PoB e o lugar dela com o nome que ele dá ("Ring 1"). */
export interface EnginePiece {
  slot: string;
  text: string;
  /** Arma de duas mãos: a outra mão fica vazia. */
  clearsOffhand?: boolean;
}
/** A build como o PoB salvou e as peças trocadas depois. */
export interface EngineBuild {
  xml: string;
  worn?: EnginePiece[];
  /** Trocas de reforço feitas no jogo depois disso. */
  swaps?: EngineSwap[];
}

/** Quem causa o dano da habilidade. */
export type DamageOwner = "you" | "minion";

export interface EngineSupport {
  /** Posição no grupo, para dizer qual sai na troca. */
  slot: number;
  name: string;
  /** Quanto rende hoje, em %, contra a habilidade sem ele. */
  gain: number;
}
export interface EngineSkill {
  index: number;
  name: string;
  /** Id da gema no jogo (`SkillGemSummonSpectre`): o PoB chama algumas por outro nome. */
  id?: string;
  damage: number;
  owner: DamageOwner;
  supports: EngineSupport[];
  /** Sem dano próprio: quanto rende à habilidade de maior dano. */
  helps?: { index: number; gain: number };
}
export interface EngineSkills {
  level: number;
  /** Vida efetiva (EHP) e vida da build. */
  effectiveLife?: number;
  life?: number;
  skills: EngineSkill[];
}
export interface EngineOption {
  name: string;
  gain: number;
  /** Gema de linhagem: cai no jogo, não sai de gema bruta. */
  lineage?: boolean;
}
export interface EngineOptions {
  damage: number;
  options: EngineOption[];
}
/** `false`: o PoB não entende o texto do mod. */
export type EngineModGain = { damage: number; life: number } | false;

/** O que a peça muda, em %, na habilidade de maior dano; `false` se o PoB não a conhece. */
export type EngineItemGain =
  | {
      skill?: string;
      id?: string;
      damage: number;
      life: number;
      /** Linhas da peça que o PoB não lê: não entraram na conta. */
      unread: string[];
    }
  | false;

/** Uma troca de reforço numa habilidade, pelo id dela; sem `put` só sai, sem `take` só entra. */
export interface EngineSwap {
  skill: string;
  put?: string;
  take?: string;
}
/** O que a troca muda, em %; `false` se o PoB não achou a habilidade ou as gemas. */
export type EngineSwapGain =
  | {
      damage: number;
      life: number;
      /** O dano ganho contra o da habilidade mais forte: compara trocas de habilidades diferentes. */
      share: number;
      /** O dano é o da própria habilidade; senão, o da mais forte. */
      own: boolean;
    }
  | false;

export type EngineQuery =
  | { op: "skills" }
  /** Sem `slot`, o reforço entra a mais. */
  | { op: "supports"; index: number; slot?: number }
  | { op: "mods"; index: number; mods: string[][] }
  /** `without`: o que se perde ao tirar a peça, em vez do que ela muda ao entrar. */
  | { op: "item"; slot: string; text: string; without?: boolean }
  | { op: "swaps"; swaps: EngineSwap[] };

export interface EngineResults {
  skills: EngineSkills;
  supports: EngineOptions;
  mods: EngineModGain[];
  item: EngineItemGain;
  swaps: EngineSwapGain[];
}

export type PobEngineError =
  /** O PoB não está instalado nos lugares conhecidos. */
  "not-found" | "unsupported" | "timeout" | "failed";

export type PobEngineResponse<
  Op extends EngineQuery["op"] = EngineQuery["op"],
> =
  | { ok: true; result: EngineResults[Op] }
  | { ok: false; error: PobEngineError; detail?: string };

const isIndex = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= 1 && (value as number) <= 200;

/** Lugares do corpo no PoB. */
const SLOT =
  /^(?:(?:Weapon|Ring) [12]|Helmet|Body Armour|Gloves|Boots|Amulet|Belt)$/;
const MAX_ITEM_TEXT = 8000;

function isPiece(value: unknown): value is EnginePiece {
  const { slot, text } = (value ?? {}) as Partial<EnginePiece>;
  return (
    typeof slot === "string" &&
    SLOT.test(slot) &&
    typeof text === "string" &&
    text.length <= MAX_ITEM_TEXT
  );
}

const MAX_SWAPS = 100;
const isName = (value: unknown) =>
  typeof value === "string" && value.length > 0 && value.length <= 100;

function isSwap(value: unknown): value is EngineSwap {
  const { skill, put, take } = (value ?? {}) as Partial<EngineSwap>;
  return (
    isName(skill) &&
    (put !== undefined || take !== undefined) &&
    [put, take].every((name) => name === undefined || isName(name))
  );
}

const isSwapList = (value: unknown): value is EngineSwap[] =>
  Array.isArray(value) && value.length <= MAX_SWAPS && value.every(isSwap);

/** A build que veio da tela, conferida; `null` sem o XML ou com uma peça estranha. */
export function readEngineBuild(value: unknown): EngineBuild | null {
  const { xml, worn, swaps } = (value ?? {}) as Record<string, unknown>;

  if (typeof xml !== "string" || !xml) {
    return null;
  }

  const build: EngineBuild = { xml };

  if (worn !== undefined) {
    if (!Array.isArray(worn) || worn.length > 20 || !worn.every(isPiece)) {
      return null;
    }

    build.worn = worn;
  }

  if (swaps !== undefined) {
    if (!isSwapList(swaps)) {
      return null;
    }

    build.swaps = swaps;
  }

  return build;
}

/** A pergunta que veio da tela, conferida; `null` se não é nenhuma das conhecidas. */
export function readEngineQuery(value: unknown): EngineQuery | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }

  const {
    op: operation,
    index,
    slot,
    mods,
    text,
    without,
    swaps,
  } = value as Record<string, unknown>;

  if (operation === "skills") {
    return { op: operation };
  }

  if (operation === "item") {
    const piece = { slot, text };
    return isPiece(piece)
      ? {
          op: operation,
          slot: piece.slot,
          text: piece.text,
          ...(without === true ? { without } : {}),
        }
      : null;
  }

  if (operation === "swaps") {
    return isSwapList(swaps) ? { op: operation, swaps } : null;
  }

  if (!isIndex(index)) {
    return null;
  }

  if (operation === "supports") {
    return slot === undefined
      ? { op: operation, index }
      : isIndex(slot)
        ? { op: operation, index, slot }
        : null;
  }

  if (
    operation === "mods" &&
    Array.isArray(mods) &&
    mods.length <= POB_ENGINE_MAX_MODS &&
    mods.every(
      (lines) =>
        Array.isArray(lines) &&
        lines.length > 0 &&
        lines.every((line) => typeof line === "string" && line.length <= 300),
    )
  ) {
    return { op: operation, index, mods: mods as string[][] };
  }

  return null;
}
