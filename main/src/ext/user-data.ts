/**
 * [ext] Pasta de dados do app. Precisa ser o primeiro import do main.ts:
 * server.ts e outros leem userData já no import.
 */
import { app } from "electron";
import path from "node:path";
import { APP_NAME } from "../../../ipc/ext/brand";

export const devProfileDir = process.env.VITE_DEV_SERVER_URL
  ? process.env.OVERGRIM_DEV_PROFILE_DIR
  : undefined;

// O modo dev usa uma pasta dele. Os lançadores de teste escolhem a pasta da execução.
if (process.env.VITE_DEV_SERVER_URL) {
  app.setPath(
    "userData",
    devProfileDir ?? path.join(app.getPath("appData"), `${APP_NAME} Dev`),
  );
}
