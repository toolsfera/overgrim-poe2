import { describe, expect, it } from "vitest";
import { EE2_ICONS } from "./ee2-icons";

/** Fora da troca de propósito: modificadores do Font Awesome, não desenhos. */
const MODIFIERS = new Set(["spin", "solid", "fw"]);
const sources = import.meta.glob("../../../web/**/*.{vue,ts}", {
  as: "raw",
  eager: true,
});

describe("ícones das telas do EE2", () => {
  it("todo ícone de fonte usado lá tem um glifo nosso", () => {
    const missing = new Set<string>();

    for (const code of Object.values(sources)) {
      for (const [, name] of code.matchAll(/\bfa-([a-z]+(?:-[a-z]+)*)\b/g)) {
        if (!EE2_ICONS[name] && !MODIFIERS.has(name)) {
          missing.add(name);
        }
      }
    }

    expect([...missing]).toEqual([]);
  });
});
