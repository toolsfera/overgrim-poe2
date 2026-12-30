import type { Widget, WidgetManager } from "../../adapters/ee2/overlay";
import { isOffGame, OFF_GAME_FLAG } from "./hud-mode";

/** Só servem na tela durante o jogo: abertos, já estão fixos. */
const ALWAYS_PINNED = ["ext-gem-steps", "experience-tracker"] as const;
/** Abrem com o overlay e somem com ele, a não ser que a pessoa fixe. */
const PINNABLE = ["ext-campaign-now", "notepad", "image-strip"] as const;

/** O que se pode fixar, na ordem em que aparece na lista. */
export const PIN_TYPES: readonly string[] = [...ALWAYS_PINNED, ...PINNABLE];

const LEAVES_WITH_OVERLAY = "invisible-on-blur";
const staysByNature = (type: string) =>
  (ALWAYS_PINNED as readonly string[]).includes(type);

type PinState = Pick<Widget, "wmType" | "wmWants" | "wmFlags">;

/** Fica no grupo "Fixos" do menu, mesmo fechado agora. */
export function isPinKind({ wmType, wmFlags }: PinState): boolean {
  return (
    staysByNature(wmType) ||
    (PIN_TYPES.includes(wmType) &&
      !wmFlags.includes(LEAVES_WITH_OVERLAY) &&
      !wmFlags.includes("uninitialized"))
  );
}

/** Está à vista durante o jogo. */
export function isPinned(widget: PinState): boolean {
  return isPinKind(widget) && widget.wmWants === "show" && !isOffGame(widget);
}

export function pinWidget(wm: WidgetManager, wmId: number): void {
  for (const flag of [LEAVES_WITH_OVERLAY, OFF_GAME_FLAG, "menu::skip"]) {
    wm.setFlag(wmId, flag, false);
  }

  wm.show(wmId);
}

/** As anotações e as imagens voltam a ser janelas comuns; o que só serve no jogo fecha. */
export function unpinWidget(
  wm: WidgetManager,
  { wmId, wmType }: Pick<Widget, "wmId" | "wmType">,
): void {
  wm.setFlag(wmId, OFF_GAME_FLAG, false);

  if (staysByNature(wmType)) {
    wm.hide(wmId);
  } else {
    wm.setFlag(wmId, LEAVES_WITH_OVERLAY, true);
  }
}
