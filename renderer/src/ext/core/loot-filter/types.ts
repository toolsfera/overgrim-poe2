import type { MapShapes } from "./map-icons";

/** Ação do bloco no `.filter` do PoE2. */
export type BlockAction = "Show" | "Hide" | "Minimal";

/**
 * Marcador de rigor do NeverSink no cabeçalho (`%D4`, `%H7`, `%DS3`, `%HS2`, `%R`, `%RH1`).
 * `D` comenta o bloco, `H` esconde; `R` nunca muda. Com `S` (suave), o bloco antes perde
 * som, efeito e ícone por um nível e só depois é comentado ou escondido.
 */
export interface StrictnessMarker {
  kind: "D" | "H" | "R";
  soft?: boolean;
  /** Ausente em `%D`, `%H` e `%R` sem número. */
  level?: number;
}

/** Linha do corpo de um bloco, sem o `#` de comentário e sem o tab inicial. */
export interface BodyLine {
  commented: boolean;
  /** Primeira palavra da linha (`BaseType`, `SetFontSize`, `Continue`…). */
  keyword: string;
  /** Texto depois do tab, como está no arquivo. */
  text: string;
}

export interface FilterBlock {
  kind: "block";
  /** Chave estável entre versões: `type|tier|n` (n = repetição do par), ou `#seção|índice`. */
  key: string;
  /** Código da seção `[[NNNN]]` onde o bloco está (ex.: `2600`). */
  section: string;
  commented: boolean;
  action: BlockAction;
  marker?: StrictnessMarker;
  /** `currency`, `leveling->rare->weapons`… (sem o `$type->`). */
  type?: string;
  /** `s`, `a`, `bows`… (sem o `$tier->`). */
  tier?: string;
  /** Texto do cabeçalho depois da ação (` # %D4 $type->… !tag`), preservado. */
  headerRest: string;
  lines: BodyLine[];
}

/** Linhas fora de blocos (comentários, separadores, linhas vazias), preservadas. */
export interface TextChunk {
  kind: "text";
  lines: string[];
}

export interface FilterDocument {
  eol: "\n" | "\r\n";
  items: (FilterBlock | TextChunk)[];
  /** O arquivo termina com quebra de linha. */
  trailingEol: boolean;
}

/** Linhas visuais: o que o estilo e o editor de visual trocam. */
export const VISUAL_KEYWORDS = [
  "SetFontSize",
  "SetTextColor",
  "SetBorderColor",
  "SetBackgroundColor",
  "PlayAlertSound",
  "PlayAlertSoundPositional",
  "PlayEffect",
  "MinimapIcon",
  "DisableDropSound",
  "EnableDropSound",
  "CustomAlertSound",
  "CustomAlertSoundOptional",
] as const;

export function isVisualKeyword(keyword: string): boolean {
  return (VISUAL_KEYWORDS as readonly string[]).includes(keyword);
}

/** Nome do nível de rigor como o NeverSink escreve em `# TYPE:`. */
export const STRICTNESS_NAMES = [
  "0-SOFT",
  "1-REGULAR",
  "2-SEMI-STRICT",
  "3-STRICT",
  "4-VERY-STRICT",
  "5-UBER-STRICT",
  "6-UBER-PLUS-STRICT",
] as const;

export type StrictnessLevel = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Cor RGBA como o `.filter` escreve (alfa opcional, 0–255). */
export interface Rgba {
  r: number;
  g: number;
  b: number;
  a?: number;
}

export interface FilterSound {
  id: number;
  volume: number;
}

export interface FilterEffect {
  color: string;
  temp: boolean;
}

export interface FilterMinimapIcon {
  /** 0 = grande, 1 = médio, 2 = pequeno. */
  size: 0 | 1 | 2;
  color: string;
  shape: string;
}

/** Visual de um bloco lido das linhas `Set*`, `PlayAlertSound`, `PlayEffect`, `MinimapIcon`. */
export interface FilterVisuals {
  fontSize?: number;
  textColor?: Rgba;
  borderColor?: Rgba;
  backgroundColor?: Rgba;
  sound?: FilterSound;
  effect?: FilterEffect;
  minimapIcon?: FilterMinimapIcon;
  disableDropSound?: boolean;
}

/**
 * Troca de visual pedida pelo usuário. Campo ausente = mantém o do filtro;
 * `null` em som, efeito ou ícone = remove a linha.
 */
export interface VisualOverride {
  fontSize?: number;
  textColor?: Rgba;
  borderColor?: Rgba;
  backgroundColor?: Rgba;
  sound?: FilterSound | null;
  effect?: FilterEffect | null;
  minimapIcon?: FilterMinimapIcon | null;
}

export interface TierOverride {
  /** `false` esconde o bloco (`Hide`), `true` força `Show`. Ausente = segue o rigor. */
  visible?: boolean;
  visuals?: VisualOverride;
}

/** Base movida de um bloco para outro (ambos com `BaseType ==`). */
export interface BaseMove {
  baseType: string;
  from: string;
  to: string;
}

export type HighlightPurpose = "build" | "craft" | "market";

export interface PersonalHighlight {
  baseType: string;
  itemClass: string;
  minItemLevel: number;
  purpose: HighlightPurpose;
  /** Visual só deste item, por cima do estilo da lista. */
  visuals?: VisualOverride;
}

export interface PersonalHighlights {
  enabled: boolean;
  entries: PersonalHighlight[];
}

/** Categorias dos drops destacados. */
export type CurationGroup =
  "currency" | "socketables" | "fragment" | "gem" | "essence" | "omen";

/**
 * Onde um estilo de "Meus destaques" vale: todos os drops, uma categoria deles, ou as bases
 * de um motivo. O mais específico ganha.
 */
export type HighlightStyleId =
  "drops" | `drops-${CurationGroup}` | HighlightPurpose;
export type HighlightStyles = Partial<Record<HighlightStyleId, VisualOverride>>;

export type CurationStyle = "label" | "marker";

export interface CuratedDrop {
  blockKey: string;
  baseType: string;
  style: CurationStyle;
  /** Visual só deste item, por cima do estilo da lista. */
  visuals?: VisualOverride;
}

export type BuildDefence = "armour" | "evasion" | "energyShield";

/** O que a build veste e o que o filtro faz com isso (aba Build). */
export interface BuildFilter {
  /** Classes de arma e mão secundária (nomes de `Class` do filtro, ex. `Bows`). */
  weaponClasses: string[];
  defences?: BuildDefence[];
  /** Bases dos únicos que a build e o guia pedem. */
  uniques?: string[];
  /** Os nomes deles, para a tela. */
  uniqueNames?: string[];
  /** Mostra os raros da build que o rigor esconderia. Ausente = desligado. */
  showRares?: "best" | "all";
  showUniques?: boolean;
  /** Esconde o equipamento comum que a build não usa. Ausente = ligado. */
  hideUnused?: boolean;
}

/** O que o filtro nunca esconde nesta liga, pelo preço. */
export interface MarketProtection {
  league: string;
  /** Bases dos únicos caros: no chão, o único só mostra a base. */
  bases: string[];
  /** Os outros itens caros (moedas, omens, gemas...), pelo nome. */
  items?: string[];
}

/** Estilos do repositório do NeverSink (pasta `(STYLE) X`), mais o padrão. */
export const FILTER_STYLES = [
  "default",
  "aura",
  "cobalt",
  "darkmode",
  "mythic",
  "nebula",
  "sunprism",
  "vaal",
  "zen",
] as const;
export type FilterStyleId = (typeof FILTER_STYLES)[number];

/** Tudo o que o usuário escolheu. Guardado no `tool-storage` (`loot-filter`). */
export interface FilterOverrides {
  version: 1;
  strictness: StrictnessLevel;
  style: FilterStyleId;
  /** Por chave de bloco (`FilterBlock.key`). */
  tiers: Record<string, TierOverride>;
  moves: BaseMove[];
  build?: BuildFilter;
  personalHighlights?: PersonalHighlights;
  curatedDrops?: CuratedDrop[];
  highlightStyles?: HighlightStyles;
  marketProtection?: MarketProtection;
  /** Desligou o "nunca esconder itens caros". Ausente = ligado. */
  marketOff?: boolean;
  /** A partir de quantos divines um item nunca some. Ausente = 10. */
  marketMinDivine?: number;
  /** Nome do arquivo no jogo, sem `.filter`. */
  name?: string;
  /** Grava o arquivo sozinho 1 s depois da última mudança. */
  autoSave?: boolean;
  /** Fonte uniforme no jogo (28, os mais raros 36). Ausente = ligado. */
  uniformFont?: boolean;
  /** Sons próprios do app (`CustomAlertSound`) no lugar dos do jogo. Ausente = ligado. */
  customSounds?: boolean;
  /** Uma forma para cada assunto nas marcas do mapa. Ausente = as do NeverSink. */
  mapIcons?: boolean;
  /** As formas que a pessoa trocou nesse conjunto. */
  mapShapes?: MapShapes;
}

/** Item como o filtro enxerga (nomes em inglês, como no `.filter`). */
export interface FilterItem {
  /** Nome de `Class` do filtro: `Stackable Currency`, `Bows`, `Body Armours`… */
  itemClass: string;
  baseType: string;
  rarity: "Normal" | "Magic" | "Rare" | "Unique";
  /** Nível da área onde o item caiu (entrada do simulador). */
  areaLevel: number;
  itemLevel?: number;
  quality?: number;
  sockets?: number;
  stackSize?: number;
  corrupted?: boolean;
  mirrored?: boolean;
  identified?: boolean;
  width?: number;
  height?: number;
  waystoneTier?: number;
  gemLevel?: number;
  /** Defesas da base, sem qualidade nem mods. */
  baseDefences?: Partial<Record<BuildDefence, number>>;
}
