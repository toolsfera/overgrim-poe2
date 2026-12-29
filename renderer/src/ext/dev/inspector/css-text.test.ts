import { describe, expect, it } from "vitest";
import { changesAsCss, nudge } from "./css-text";

describe("inspetor de desenvolvimento", () => {
  it("muda só o número em que o cursor está", () => {
    expect(nudge("8px 12px", 1, 1)).toBe("9px 12px");
    expect(nudge("8px 12px", 6, 10)).toBe("8px 22px");
    expect(nudge("1.5rem", 2, 0.1)).toBe("1.6rem");
    expect(nudge("auto", 2, 1)).toBe("auto");
  });

  it("junta as mudanças do mesmo seletor e diz o valor de antes", () => {
    const base = { selector: ".ext-tabs", file: "ui/components/ExtTabs.vue" };
    expect(
      changesAsCss([
        { ...base, prop: "gap", before: "4px", value: "8px" },
        { ...base, prop: "padding", before: "0px", value: "4px" },
      ]),
    ).toBe(
      "/* ui/components/ExtTabs.vue */\n.ext-tabs {\n  gap: 8px; /* antes: 4px */\n  padding: 4px; /* antes: 0px */\n}",
    );
  });
});
