import type { XpWidget } from "../../adapters/ee2/overlay";

type XpLayout = Pick<XpWidget, "anchor" | "otherAnchor" | "thin">;

export function defaultXpAnchor(thin: boolean): XpWidget["anchor"] {
  return thin ? { pos: "bc", x: 51.2, y: 98.4 } : { pos: "bc", x: 68, y: 98 };
}

/** Cada formato conserva a última posição em que ficou. */
export function setXpFormat(widget: XpLayout, thin: boolean): void {
  if (Boolean(widget.thin) === thin) {
    return;
  }

  const previous = { ...widget.anchor };
  widget.anchor = widget.otherAnchor ?? defaultXpAnchor(thin);
  widget.otherAnchor = previous;
  widget.thin = thin;
}
