export type OverlayTier = "comfortable" | "compact-1680" | "notebook";

export interface OverlayLayoutSpec {
  tier: OverlayTier;
  sideWidth: number;
  showMenuLabels: boolean;
  showStepInline: boolean;
  showDeciderHeaders: boolean;
  showDeciderSubs: boolean;
  narrowWidth: boolean;
}

/**
 * Faixas de layout do overlay V3 em CSS px (já considerando DPI do Windows).
 * Segue a matriz registrada em docs/dev/DESIGN.md.
 */
export function overlayLayoutFor(screen: {
  width: number;
  height: number;
}): OverlayLayoutSpec {
  const { width, height } = screen;

  if (width >= 1760 && height > 864) {
    return {
      tier: "comfortable",
      sideWidth: Math.min(460, Math.max(390, Math.round(width * 0.23))),
      showMenuLabels: true,
      showStepInline: true,
      showDeciderHeaders: true,
      showDeciderSubs: true,
      narrowWidth: false,
    };
  }

  if (width >= 1560 && height > 864) {
    return {
      tier: "compact-1680",
      sideWidth: 390,
      showMenuLabels: false,
      showStepInline: false,
      showDeciderHeaders: true,
      showDeciderSubs: true,
      narrowWidth: false,
    };
  }

  return {
    tier: "notebook",
    sideWidth: width <= 1400 ? 340 : 360,
    showMenuLabels: false,
    showStepInline: false,
    showDeciderHeaders: false,
    showDeciderSubs: false,
    narrowWidth: width <= 1400,
  };
}
