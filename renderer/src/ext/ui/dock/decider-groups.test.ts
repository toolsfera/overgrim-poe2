import { describe, expect, it } from "vitest";
import {
  deciderGroup,
  groupForDecider,
  isSideWidgetType,
} from "./decider-groups";

describe("grupos da barra inferior", () => {
  it("reconhece apenas widgets de apoio como laterais", () => {
    expect(isSideWidgetType("item-search")).toBe(true);
    expect(isSideWidgetType("stash-search")).toBe(true);
    expect(isSideWidgetType("notepad")).toBe(true);
    expect(isSideWidgetType("ext-campaign-now")).toBe(true);
    expect(isSideWidgetType("timer")).toBe(true);

    expect(isSideWidgetType("ext-build-checker")).toBe(false);
    expect(isSideWidgetType("ext-gems")).toBe(false);
    expect(isSideWidgetType("menu")).toBe(false);
    expect(isSideWidgetType("settings")).toBe(false);
    expect(isSideWidgetType("price-check")).toBe(false);
    expect(isSideWidgetType("item-check")).toBe(false);
    expect(isSideWidgetType("delve-grid")).toBe(false);
    expect(isSideWidgetType("ext-gem-steps")).toBe(false);
    expect(isSideWidgetType("experience-tracker")).toBe(false);
  });

  it("agrupa na ordem fixa e oculta grupos vazios", () => {
    const items = [
      "timer",
      "notepad",
      "item-search",
      "ext-campaign-now",
      "stash-search",
    ];
    expect(groupForDecider(items, (t) => t)).toEqual([
      { group: "quick_trade", items: ["item-search", "stash-search"] },
      { group: "craft_notes", items: ["notepad"] },
      { group: "session", items: ["timer", "ext-campaign-now"] },
    ]);
    expect(groupForDecider(["notepad"], (t) => t)).toEqual([
      { group: "craft_notes", items: ["notepad"] },
    ]);
  });

  it("tipo solto desconhecido cai em craft e notas", () => {
    expect(deciderGroup("library")).toBe("craft_notes");
    expect(deciderGroup("widget-futuro")).toBe("craft_notes");
  });
});
