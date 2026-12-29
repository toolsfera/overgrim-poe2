import type { ToolStorageKey } from "@ipc/ext/tool-storage";
import { isSettingsWindowSearch } from "@ipc/ext/settings-window";
import { readToolFile, toolFileWriter } from "../host/tool-file";

export type KeyStorage = Pick<Storage, "getItem" | "setItem">;

/** O que as telas leem assim que o módulo delas carrega, sem poder esperar. */
const PROFILE_KEYS = [
  "campaign-taken",
  "campaign-fights",
  "campaign-furthest",
  "endgame",
  "stash-tabs",
  "lore-depth",
  "app-notices",
  "game-data",
  "feedback-draft",
  "side-pinned",
] as const satisfies ToolStorageKey[];
type ProfileKey = (typeof PROFILE_KEYS)[number];

/**
 * A janela de configurações também acompanha o log do jogo. Se gravasse o progresso, passaria a cópia
 * de quando ela abriu por cima do que foi marcado no overlay depois disso.
 */
const SETTINGS_WINDOW_KEYS: ProfileKey[] = ["feedback-draft"];

export const storageName = (key: ToolStorageKey) => `overgrim:${key}`;

/** Versões antigas gravavam alguns valores como texto puro (`full`), que o arquivo recusa. */
function asJson(stored: string | null | undefined): string | null {
  if (!stored) {
    return null;
  }

  try {
    JSON.parse(stored);
    return stored;
  } catch {
    return JSON.stringify(stored);
  }
}

const browserStorage = (): KeyStorage | undefined =>
  typeof localStorage === "undefined" ? undefined : localStorage;

/**
 * Lê os arquivos do perfil de uma vez e responde na hora, como o localStorage. Ele não serve para isto:
 * é separado por porta, e o app instalado abre numa porta nova a cada vez.
 */
export async function openProfileStorage(
  writable: readonly ProfileKey[] = PROFILE_KEYS,
): Promise<KeyStorage> {
  const values = new Map<string, string>();
  const writers = new Map<string, (json: string) => void>();
  await Promise.all(
    PROFILE_KEYS.map(async (key) => {
      const name = storageName(key);
      const write = writable.includes(key) ? toolFileWriter(key) : () => {};

      try {
        const file = await readToolFile(key);
        const local = file ? null : asJson(browserStorage()?.getItem(name));

        if (file) {
          values.set(name, JSON.stringify(file.value));
        }

        if (local) {
          values.set(name, local);
          write(local);
        }

        writers.set(name, write);
      } catch (error) {
        // Sem ler o arquivo não dá para saber o que há nele: gravar por cima poderia apagar.
        console.warn("Profile file not read", key, error);
      }
    }),
  );
  return {
    getItem: (name) =>
      writers.has(name)
        ? (values.get(name) ?? null)
        : (browserStorage()?.getItem(name) ?? null),
    setItem(name, json) {
      const write = writers.get(name);

      if (!write) {
        browserStorage()?.setItem(name, json);
        return;
      }

      if (values.get(name) === json) {
        return;
      }

      values.set(name, json);
      write(json);
    },
  };
}

const inApp =
  typeof window !== "undefined" &&
  /^https?:$/i.test(window.location?.protocol ?? "");

/** Quem importa este arquivo só roda depois da leitura. */
export const profileStorage: KeyStorage = inApp
  ? await openProfileStorage(
      isSettingsWindowSearch(window.location.search)
        ? SETTINGS_WINDOW_KEYS
        : PROFILE_KEYS,
    )
  : {
      getItem: (name) => browserStorage()?.getItem(name) ?? null,
      setItem: (name, json) => browserStorage()?.setItem(name, json),
    };
