import { describe, expect, it } from "vitest";
import { overlayLayoutFor } from "./overlay-layout";

describe("overlayLayoutFor", () => {
  it("usa modo confortável em 4K, QHD e Full HD com teto na coluna lateral", () => {
    expect(overlayLayoutFor({ width: 3840, height: 2160 })).toEqual({
      tier: "comfortable",
      sideWidth: 460,
      showMenuLabels: true,
      showStepInline: true,
      showDeciderHeaders: true,
      showDeciderSubs: true,
      narrowWidth: false,
    });
    expect(overlayLayoutFor({ width: 2560, height: 1440 }).sideWidth).toBe(460);
    expect(overlayLayoutFor({ width: 1920, height: 1080 })).toEqual({
      tier: "comfortable",
      sideWidth: 442,
      showMenuLabels: true,
      showStepInline: true,
      showDeciderHeaders: true,
      showDeciderSubs: true,
      narrowWidth: false,
    });
  });

  it("usa modo compacto em 1680×1080 e 1680×1050", () => {
    expect(overlayLayoutFor({ width: 1680, height: 1080 })).toEqual({
      tier: "compact-1680",
      sideWidth: 390,
      showMenuLabels: false,
      showStepInline: false,
      showDeciderHeaders: true,
      showDeciderSubs: true,
      narrowWidth: false,
    });
    expect(overlayLayoutFor({ width: 1680, height: 1050 }).tier).toBe(
      "compact-1680",
    );
  });

  it("usa modo notebook em 1536×864, 1366×768 e 1280×720", () => {
    expect(overlayLayoutFor({ width: 1536, height: 864 })).toEqual({
      tier: "notebook",
      sideWidth: 360,
      showMenuLabels: false,
      showStepInline: false,
      showDeciderHeaders: false,
      showDeciderSubs: false,
      narrowWidth: false,
    });
    expect(overlayLayoutFor({ width: 1366, height: 768 })).toEqual({
      tier: "notebook",
      sideWidth: 340,
      showMenuLabels: false,
      showStepInline: false,
      showDeciderHeaders: false,
      showDeciderSubs: false,
      narrowWidth: true,
    });
    expect(overlayLayoutFor({ width: 1280, height: 720 }).narrowWidth).toBe(
      true,
    );
  });
});
