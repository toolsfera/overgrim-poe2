export const LOOT_FILTER_SOURCE_ROUTE = "/ext-api/loot-filter/source";
export const LOOT_FILTER_WRITE_ROUTE = "/ext-api/loot-filter/write";
/** Abre a pasta de filtros do PoE2 no Explorer (POST, sem corpo). */
export const LOOT_FILTER_OPEN_FOLDER_ROUTE = "/ext-api/loot-filter/open-folder";

export const LOOT_FILTER_STYLES = [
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
export type LootFilterStyle = (typeof LOOT_FILTER_STYLES)[number];

export const LOOT_FILTER_MAX_BYTES = 2 * 1024 * 1024;

export interface LootFilterSourceResponse {
  text: string;
  sha: string | null;
  origin: "github" | "cache" | "bundled";
  style: LootFilterStyle;
  /** O estilo pedido não estava disponível e veio o padrão. */
  fellBackToDefault: boolean;
}

export interface LootFilterWriteRequest {
  name: string;
  content: string;
}

export interface LootFilterWriteResponse {
  path: string;
  /** Sons próprios copiados para a pasta do jogo (0 = já estavam lá ou o filtro não usa). */
  soundsCopied?: number;
  /** A cópia dos sons falhou (o filtro foi gravado mesmo assim). */
  soundsFailed?: boolean;
}

/** Subpasta, ao lado do `.filter`, com os sons próprios do app (`CustomAlertSound`). */
export const LOOT_FILTER_SOUND_FOLDER = "Overgrim";

/** Nomes aceitos de som próprio: `ec-01.mp3`…`ec-16.mp3`, `top-<categoria>.mp3` e `cat-<categoria>.mp3`. */
export const LOOT_FILTER_SOUND_FILE = /^(?:ec-\d{2}|(?:top|cat)-[a-z]+)\.mp3$/;

/** Corpo do 403 quando o Windows ("Acesso controlado a pastas") nega a gravação. */
export interface LootFilterBlockedResponse {
  error: "blocked";
  /** Pasta onde o usuário cria o arquivo à mão. */
  folder: string;
  /** Executável a liberar, se preferir liberar o app. */
  appPath: string;
}

export function isLootFilterStyle(value: unknown): value is LootFilterStyle {
  return LOOT_FILTER_STYLES.some((style) => style === value);
}

/** Nome de arquivo seguro: sem pasta, sem ponto, só letras, números, espaço, `_` e `-`. */
export function isValidFilterName(name: unknown): name is string {
  return (
    typeof name === "string" &&
    /^[A-Za-z0-9 _-]{1,40}$/.test(name) &&
    name.trim().length > 0
  );
}
