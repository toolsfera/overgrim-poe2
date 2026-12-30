/**
 * Os dados do jogo que o app traz em `public/ext-data` e pode trocar sem reinstalar. Código puro e
 * sem imports: o main, o renderer e `dev/game-data/patch.mjs` (que roda no Node) usam o mesmo.
 */
export const GAME_DATA_ROUTE = "/ext-api/game-data";
export const GAME_DATA_CHECK_ROUTE = "/ext-api/game-data/check";
export const GAME_DATA_APPLY_ROUTE = "/ext-api/game-data/apply";

/** Sobe quando um JSON muda de formato: app antigo ignora dados que não sabe ler. */
export const GAME_DATA_SCHEMA = 1;
export const MANIFEST_FILE = "manifest.json";
export const GAME_DATA_LIMITS = {
  files: 200,
  fileBytes: 4 * 1024 * 1024,
  totalBytes: 16 * 1024 * 1024,
} as const;

export interface GameDataChange {
  pt: string;
  en: string;
}

export interface GameDataVersion {
  /** Versão como o jogo escreve ("1.0.0c"). */
  game: string;
  /** Versão da exportação do RePoE de onde os dados saíram ("1.0.0.5.3"). */
  export: string;
  /** Quando os dados mudaram pela última vez (ISO); é o que diz qual é o mais novo. */
  builtAt: string;
  /** O que mudou para quem usa o app, em frases curtas. */
  changes: GameDataChange[];
}

export interface GameDataManifest extends GameDataVersion {
  schema: number;
  /** Caminho dentro de `ext-data` -> conteúdo esperado (com fim de linha `\n`). */
  files: Record<string, { sha256: string; size: number }>;
}

export interface GameDataStatus {
  /** Versão do jogo instalado, pelo log; `null` se a pessoa não deixa ler ou não achou. */
  installed: string | null;
  /** Versão que o projeto viu sair, para quem não deixa ler o log; `null` se não se sabe. */
  latest: string | null;
  using: GameDataVersion;
  /** Já baixado e conferido, esperando recarregar. */
  ready: GameDataVersion | null;
  /** Há dados novos, mas num formato que só uma versão mais nova do app sabe ler. */
  needsApp: boolean;
  checkedAt: number | null;
  /** Por que a última procura não deu certo. */
  error: string | null;
}

/** Só JSON em pastas de nome simples: nada de `..`, script ou o próprio manifesto. */
export function isGameDataFile(path: string): boolean {
  return /^(?:[a-z0-9-]+\/)+[a-z0-9-]+(?:\.[a-z0-9-]+)*\.json$/.test(path);
}

const GAME = /^(\d+)\.(\d+)\.(\d+)([a-z]?)$/;

function gameParts(version: string): number[] | null {
  const match = GAME.exec(version);

  if (!match) {
    return null;
  }

  const letter = match[4] ? match[4].charCodeAt(0) - 96 : 0;
  return [Number(match[1]), Number(match[2]), Number(match[3]), letter];
}

export const isGameVersion = (version: unknown): version is string =>
  typeof version === "string" && GAME.test(version);

/** Negativo se `a` é mais velha que `b`. Versão que não dá para ler não é nem mais nova nem mais velha. */
export function compareGameVersions(left: string, right: string): number {
  const leftParts = gameParts(left);
  const rightParts = gameParts(right);

  if (!leftParts || !rightParts) {
    return 0;
  }

  const index = leftParts.findIndex((part, i) => part !== rightParts[i]);
  return index < 0 ? 0 : leftParts[index] - rightParts[index];
}

/**
 * A versão do jogo a partir da do RePoE, tendo um par conhecido: se 1.0.0.5.x é a 1.0.0c, a 1.0.0.6
 * é a 1.0.0d. O quinto número é correção rápida e não muda a letra. Conta que pode falhar quando a GGG
 * pula uma letra: quem roda a atualização confirma.
 */
export function gameVersionFromExport(
  exported: string,
  known: Pick<GameDataVersion, "game" | "export">,
): string {
  const now = exported.split(".").map(Number);
  const before = known.export.split(".").map(Number);
  const base = now.slice(0, 3).join(".");
  const parts = gameParts(known.game);

  if (!parts || base !== before.slice(0, 3).join(".")) {
    return base;
  }

  const letter = parts[3] + ((now[3] ?? 0) - (before[3] ?? 0));
  return letter > 0 && letter <= 26
    ? base + String.fromCharCode(96 + letter)
    : base;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

/** Um manifesto feito para uma versão do app depois desta. */
export const isNewerFormat = (raw: unknown): boolean =>
  isRecord(raw) &&
  typeof raw.schema === "number" &&
  raw.schema > GAME_DATA_SCHEMA;

/** O manifesto validado; `null` se faltar algo, passar do limite ou for de outro formato. */
export function readManifest(raw: unknown): GameDataManifest | null {
  if (!isRecord(raw) || raw.schema !== GAME_DATA_SCHEMA) {
    return null;
  }

  const { game, builtAt, files, changes } = raw;

  if (typeof game !== "string" || !GAME.test(game)) {
    return null;
  }

  if (typeof raw.export !== "string" || !/^[\d.]{1,30}$/.test(raw.export)) {
    return null;
  }

  if (
    typeof builtAt !== "string" ||
    !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(builtAt)
  ) {
    return null;
  }

  if (!isRecord(files) || !Array.isArray(changes)) {
    return null;
  }

  const list = Object.entries(files);

  if (!list.length || list.length > GAME_DATA_LIMITS.files) {
    return null;
  }

  let total = 0;
  const checked: GameDataManifest["files"] = {};

  for (const [path, file] of list) {
    if (!isGameDataFile(path) || !isRecord(file)) {
      return null;
    }

    const { sha256, size } = file;

    if (typeof sha256 !== "string" || !/^[0-9a-f]{64}$/.test(sha256)) {
      return null;
    }

    if (typeof size !== "number" || !Number.isInteger(size) || size < 0) {
      return null;
    }

    if (size > GAME_DATA_LIMITS.fileBytes) {
      return null;
    }

    total += size;
    checked[path] = { sha256, size };
  }

  if (total > GAME_DATA_LIMITS.totalBytes) {
    return null;
  }

  return {
    schema: GAME_DATA_SCHEMA,
    game,
    export: raw.export,
    builtAt,
    files: checked,
    changes: changes.flatMap((change) =>
      isRecord(change) &&
      typeof change.pt === "string" &&
      typeof change.en === "string"
        ? [{ pt: change.pt.slice(0, 300), en: change.en.slice(0, 300) }]
        : [],
    ),
  };
}
