import type { MapCheckConfig } from "@/web/map-check/common";
import {
  readWaystoneSettings,
  type WaystoneSettings,
} from "../../core/waystone/settings";

/**
 * As escolhas do addon ficam dentro da config do map-check do EE2, numa chave própria.
 * O EE2 salva a config inteira como JSON, então a chave persiste sem mudar o schema dele.
 */
const KEY = "extWaystone";

type WithExtSettings = MapCheckConfig & { [KEY]?: unknown };

export function getWaystoneSettings(config: MapCheckConfig): WaystoneSettings {
  return readWaystoneSettings((config as WithExtSettings)[KEY]);
}

export function setWaystoneSettings(
  config: MapCheckConfig,
  settings: WaystoneSettings,
): void {
  (config as WithExtSettings)[KEY] = settings;
}
