import {
  profileStorage,
  storageName,
  type KeyStorage,
} from "./profile-storage";

const STORAGE_KEY = storageName("side-pinned");

/** A coluna lateral fica aberta mesmo vazia. */
export function loadSidePinned(
  storage: KeyStorage | undefined = profileStorage,
): boolean {
  try {
    return storage?.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function saveSidePinned(
  pinned: boolean,
  storage: KeyStorage | undefined = profileStorage,
): void {
  try {
    storage?.setItem(STORAGE_KEY, pinned ? "1" : "0");
  } catch {
    // A escolha vale só nesta sessão.
  }
}
