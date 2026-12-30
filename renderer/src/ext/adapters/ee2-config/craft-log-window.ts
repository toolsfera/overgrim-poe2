import type { Widget } from "@/web/overlay/widgets";
import { CRAFT_LOG_TARGET } from "../host/craft-log-hotkey";

/** Janela que só abre pela tecla e fecha ao voltar para o jogo, como a de preço. */
export function craftLogWindow(wmId = 0): Widget {
  return {
    wmId,
    wmType: CRAFT_LOG_TARGET,
    wmTitle: "",
    wmWants: "hide",
    wmZorder: "exclusive",
    wmFlags: ["hide-on-blur", "menu::skip"],
  };
}

/** Garante uma janela só, também em configs em que ela era um widget solto do menu. */
export function withCraftLogWindow(widgets: Widget[]): Widget[] {
  const others = widgets.filter((widget) => widget.wmType !== CRAFT_LOG_TARGET);
  const saved = widgets.find((widget) => widget.wmType === CRAFT_LOG_TARGET);
  const nextId = Math.max(0, ...widgets.map((widget) => widget.wmId)) + 1;
  return [...others, craftLogWindow(saved?.wmId ?? nextId)];
}
