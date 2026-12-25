// [ext] Pasta de dados do app. Precisa ser o primeiro import do main.ts: server.ts e outros leem
// userData já no import.
import { app } from "electron";
import path from "node:path";
import { APP_NAME } from "../../../ipc/ext/brand";

// O modo dev (node dev.mjs) usa uma pasta só dele, para não tocar na do app instalado.
if (process.env.VITE_DEV_SERVER_URL)
  app.setPath("userData", path.join(app.getPath("appData"), `${APP_NAME} Dev`));
