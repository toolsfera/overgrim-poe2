import { describe, expect, it } from "vitest";
import type { XpWidget } from "@/web/leveling/widget";
import { defaultXpAnchor, setXpFormat } from "./xp-format";

type Layout = Pick<XpWidget, "anchor" | "otherAnchor" | "thin">;

describe("formato da faixa de experiência", () => {
  it("preserva o painel de uma configuração antiga quando o formato é o mesmo", () => {
    const anchor = { pos: "tl", x: 7, y: 9 } as const;
    const widget: Layout = { anchor };

    setXpFormat(widget, false);

    expect(widget).toEqual({ anchor });
  });

  it("abre a linha fina na barra do jogo e lembra a posição dos dois formatos", () => {
    const original = { pos: "tl", x: 12, y: 10 } as const;
    const widget: Layout = { anchor: original };

    setXpFormat(widget, true);
    expect(widget.anchor).toEqual(defaultXpAnchor(true));
    expect(widget.otherAnchor).toEqual(original);

    const movedThin = { pos: "bc", x: 50, y: 91 } as const;
    widget.anchor = movedThin;
    setXpFormat(widget, false);
    expect(widget.anchor).toEqual(original);

    setXpFormat(widget, true);
    expect(widget.anchor).toEqual(movedThin);
    expect(widget.otherAnchor).toEqual(original);
  });

  it("usa a posição padrão do painel se a linha fina não tem posição anterior", () => {
    const widget: Layout = { anchor: defaultXpAnchor(true), thin: true };

    setXpFormat(widget, false);

    expect(widget.thin).toBe(false);
    expect(widget.anchor).toEqual(defaultXpAnchor(false));
  });
});
