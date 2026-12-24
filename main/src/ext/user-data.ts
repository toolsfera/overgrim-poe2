// [ext] Pasta de dados do app. Precisa ser o primeiro import do main.ts: server.ts e outros leem
// userData já no import.
import { app } from "electron";
import path from "node:path";
import { APP_NAME, OLD_APP_NAMES } from "../../../ipc/ext/brand";
import { moveOldData } from "./move-old-data";

// O modo dev (node dev.mjs) usa uma pasta só dele, para não tocar na do app instalado.
const dev = process.env.VITE_DEV_SERVER_URL ? " Dev" : "";
const appData = app.getPath("appData");
if (dev) app.setPath("userData", path.join(appData, `${APP_NAME}${dev}`));

// Com `--user-data-dir` (testes) a pasta é outra e não há o que trazer.
const folder = path.join(appData, `${APP_NAME}${dev}`);
if (app.getPath("userData") === folder)
  OLD_APP_NAMES.some((name) =>
    moveOldData(path.join(appData, `${name}${dev}`), folder),
  );
