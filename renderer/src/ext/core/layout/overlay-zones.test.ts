import { describe, expect, it } from "vitest";
import { occupiedTop, sideReserve, zoneBottom, zoneTop } from "./overlay-zones";

const menu = { left: 0, right: 800, top: 8, bottom: 140 };
const strip = { left: 900, right: 1400, top: 8, bottom: 190 };

describe("espaço entre as zonas do overlay", () => {
  it("o topo vai até o que desce mais", () => {
    expect(occupiedTop([menu, strip], 1080)).toBe(190);
    expect(occupiedTop([menu, null], 1080)).toBe(140);
    expect(occupiedTop([null, undefined], 1080)).toBe(0);
  });

  it("com coluna, só conta o que está em cima dela", () => {
    expect(occupiedTop([menu, strip], 1080, { left: 0, right: 700 })).toBe(140);
    expect(occupiedTop([menu, strip], 1080, { left: 820, right: 880 })).toBe(0);
  });

  it("menu na metade de baixo não empurra ninguém", () => {
    const below = { ...menu, top: 700, bottom: 830 };
    expect(occupiedTop([below], 1080)).toBe(0);
  });

  it("sem vizinho, a zona vai até o respiro da borda", () => {
    expect([zoneTop(0, 8), zoneBottom(0, 8), sideReserve(0)]).toEqual([
      8, 8, 0,
    ]);
  });

  it("com vizinho, sobra a folga entre os dois", () => {
    expect(zoneTop(139.2, 8)).toBe(146);
    expect(zoneBottom(90, 8)).toBe(110);
    expect(sideReserve(440)).toBe(448);
  });
});
