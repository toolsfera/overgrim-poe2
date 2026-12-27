import { describe, expect, it } from "vitest";
import { gearNote, gemsNote } from "./report-note";

describe("o que as caixas do relatório dizem", () => {
  it("sem guia, nunca é tudo certo", () => {
    expect(gemsNote(0, 0, false)).toEqual({ key: "compare", n: 0 });
    expect(gemsNote(0, 7, false)).toEqual({ key: "low", n: 7, count: 7 });
    expect(gearNote(0, false)).toEqual({ key: "fine", n: 0 });
    expect(gearNote(6, false).count).toBe(6);
  });

  it("com guia, gema atrasada também conta", () => {
    expect(gemsNote(0, 0, true)).toEqual({ key: "pending", n: 0, count: 0 });
    expect(gemsNote(0, 7, true).key).toBe("low");
    expect(gemsNote(3, 7, true)).toEqual({ key: "pending", n: 3, count: 3 });
    expect(gearNote(0, true).count).toBe(0);
  });
});
