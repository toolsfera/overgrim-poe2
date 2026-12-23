import { EXT_CLIENT_HEADER } from "@ipc/ext/ai";
import { APP_NOTICES_ROUTE, type AppNotice } from "@ipc/ext/app-notices";

/** Vazio fora do app (vitrine) ou com o processo principal antigo. */
export async function fetchAppNotices(): Promise<AppNotice[]> {
  try {
    const response = await fetch(APP_NOTICES_ROUTE, {
      headers: { [EXT_CLIENT_HEADER]: "1" },
    });
    return response.ok ? ((await response.json()) as AppNotice[]) : [];
  } catch {
    return [];
  }
}
