import { watch } from "vue";
import { AppConfig } from "../../adapters/ee2/config";
import type { Anchor, Widget } from "../../adapters/ee2/overlay";
import {
  getAddonSettings,
  setAddonSettings,
} from "../../adapters/ee2-config/addon-settings";
import { movingHud } from "./hud-mode";

type Placed = Widget & { anchor?: Anchor };

/** Guarda onde tudo estava ao entrar no modo de mover, para "Desfazer". */
export function usePlacesUndo() {
  let before = read();
  watch(movingHud, (enabled) => {
    if (enabled) {
      before = read();
    }
  });

  function read() {
    const config = AppConfig();
    const { dockSide, dockPos } = getAddonSettings(config).layout;
    return {
      dock: { dockSide, dockPos },
      widgets: (config.widgets as Placed[]).flatMap(
        ({ wmId, anchor, wmFlags }) =>
          anchor
            ? [{ wmId, anchor: { ...anchor }, wmFlags: [...wmFlags] }]
            : [],
      ),
    };
  }

  return {
    undo() {
      const config = AppConfig();

      for (const { wmId, anchor, wmFlags } of before.widgets) {
        const widget = (config.widgets as Placed[]).find(
          (widget) => widget.wmId === wmId,
        );

        if (!widget) {
          continue;
        }

        widget.anchor = { ...anchor };
        widget.wmFlags = [...wmFlags];
      }

      const settings = getAddonSettings(config);
      setAddonSettings(config, {
        ...settings,
        layout: { ...settings.layout, ...before.dock },
      });
    },
  };
}
