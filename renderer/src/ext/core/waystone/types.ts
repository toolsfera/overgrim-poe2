/** Texto exibido ao usuário; `pt` cai para `en` quando ausente. */
export interface LocalizedText {
  en: string;
  pt?: string;
}

/**
 * Eixos dos presets (SPEC D9). `base` vale para qualquer build e fica sempre ativo;
 * o usuário escolhe um preset de `damage` e um de `defense`.
 */
export type PresetAxis = "base" | "damage" | "defense";

/** `deadly` faz o veredito ser "pular"; `warning` soma `severity` ao score de perigo. */
export type DangerDecision = "deadly" | "warning";

export type Severity = 1 | 2 | 3;

export interface PresetMod {
  /** Texto de referência do stat no EE2 (`ref` em stats.ndjson), ex.: "Monsters are Evasive". */
  statRef: string;
  decision: DangerDecision;
  severity: Severity;
  note?: LocalizedText;
}

export interface WaystonePreset {
  id: string;
  axis: PresetAxis;
  name: LocalizedText;
  /** Patch do jogo para o qual a lista foi revisada, ex.: "0.4". */
  patch: string;
  mods: PresetMod[];
}

/** Ajuste do usuário para um stat; tem prioridade sobre os presets. */
export interface UserModOverride {
  statRef: string;
  decision: DangerDecision | "ignore";
  severity?: Severity;
}

/** Propriedades do waystone que o parser do EE2 já extrai (ParsedItem.map*). */
export type WaystoneProperty =
  | "packSize"
  | "itemRarity"
  | "magicMonsters"
  | "rareMonsters"
  | "waystoneDropChance"
  | "monsterRarity"
  | "monsterEffectiveness"
  | "revives";

export interface WaystoneInput {
  tier?: number;
  properties: Partial<Record<WaystoneProperty, number>>;
  mods: WaystoneMod[];
}

export interface WaystoneMod {
  statRef: string;
  roll?: number;
  /** Texto para exibir, no idioma do cliente do jogo. O motor não usa. */
  label?: string;
}

export interface WaystoneWeights {
  patch: string;
  value: {
    pointsPerTier: number;
    /** Pontos por unidade da propriedade (ex.: por 1% de pack size). */
    properties: Partial<Record<WaystoneProperty, number>>;
    /**
     * Pontos por unidade do roll de mods que NÃO aparecem nas propriedades
     * (ex.: quantidade de itens), para não contar o mesmo bônus duas vezes.
     */
    mods: Record<string, number>;
    /** Faixas do score de valor mostradas ao usuário no lugar do número. */
    bands: { mediumAt: number; highAt: number };
  };
  danger: {
    /** Pontos de perigo por unidade da propriedade (ex.: efetividade dos monstros). */
    properties: Partial<Record<WaystoneProperty, number>>;
  };
  verdict: {
    cautionAtDanger: number;
    skipAtDanger: number;
  };
}

export type Verdict = "run" | "caution" | "skip";

export interface DangerHit {
  statRef: string;
  decision: DangerDecision;
  severity: Severity;
  roll?: number;
  /** Presets que marcaram o stat; vazio quando veio de um ajuste do usuário. */
  presetIds: string[];
  fromUser: boolean;
}

export interface ScoreContribution {
  source:
    | { kind: "tier" }
    | { kind: "property"; property: WaystoneProperty }
    | { kind: "mod"; statRef: string };
  points: number;
}

export interface WaystoneEvaluation {
  danger: {
    score: number;
    hits: DangerHit[];
    contributions: ScoreContribution[];
  };
  value: { score: number; contributions: ScoreContribution[] };
  verdict: Verdict;
}
