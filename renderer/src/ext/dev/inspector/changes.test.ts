import { describe, expect, it } from "vitest";
import { changesAsJson, nudge, type StyleChange } from "./changes";

describe("inspetor de desenvolvimento", () => {
  it("muda só o número em que o cursor está", () => {
    expect(nudge("8px 12px", 1, 1)).toBe("9px 12px");
    expect(nudge("8px 12px", 6, 10)).toBe("8px 22px");
    expect(nudge("1.5rem", 2, 0.1)).toBe("1.6rem");
    expect(nudge("auto", 2, 1)).toBe("auto");
  });

  it("junta as mudanças do mesmo elemento, com o antes e o depois", () => {
    const base: Omit<StyleChange, "prop" | "before" | "value"> = {
      selector: "nav.ext-tabs",
      inside: "section.ext-panel",
      text: "Resumo",
      file: "ui/components/AppTabs.vue",
      everyone: "",
    };
    const json = changesAsJson(
      [
        { ...base, prop: "gap", before: "4px", value: "8px" },
        { ...base, prop: "padding", before: "0px", value: "4px" },
        {
          ...base,
          everyone: "ext-tab",
          prop: "color",
          before: "red",
          value: "blue",
        },
      ],
      "1920x1080",
    );
    expect(JSON.parse(json)).toEqual({
      tela: "1920x1080",
      elementos: [
        {
          arquivo: "ui/components/AppTabs.vue",
          vale: "só este elemento",
          elemento: "nav.ext-tabs",
          dentroDe: "section.ext-panel",
          texto: "Resumo",
          mudancas: {
            gap: { antes: "4px", depois: "8px" },
            padding: { antes: "0px", depois: "4px" },
          },
        },
        {
          arquivo: "ui/components/AppTabs.vue",
          vale: "todos os .ext-tab",
          mudancas: { color: { antes: "red", depois: "blue" } },
        },
      ],
    });
  });
});
