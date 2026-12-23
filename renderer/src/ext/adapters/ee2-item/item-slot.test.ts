import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import type {
  EquipmentSlot,
  SnapshotItem,
} from "../../core/build-checker/types";
import { fitsWithWeapon } from "./item-slot";

function wearing(gear: Partial<Record<EquipmentSlot, string>>) {
  return {
    items: Object.entries(gear).map(
      ([slot, baseType]) => ({ slot, baseType }) as SnapshotItem,
    ),
  };
}

describe("fitsWithWeapon", () => {
  beforeAll(async () => {
    setupTests();
    await init("en");
  });

  it("arma de duas mãos ocupa a mão secundária", () => {
    const greatclub = wearing({ weapon1: "Felled Greatclub" });
    expect(fitsWithWeapon("Shield", greatclub)).toBe(false);
    expect(fitsWithWeapon("Focus", greatclub)).toBe(false);
    expect(fitsWithWeapon("Helmet", greatclub)).toBe(true);
  });

  it("acha a base de uma arma mágica pelo nome", () => {
    const magic = wearing({ weapon1: "Heavy Felled Greatclub of the Fox" });
    expect(fitsWithWeapon("Shield", magic)).toBe(false);
  });

  it("arma de uma mão deixa livre, e aljava só vai com arco", () => {
    const wand = wearing({ weapon1: "Withered Wand" });
    expect(fitsWithWeapon("Focus", wand)).toBe(true);
    expect(fitsWithWeapon("Quiver", wand)).toBe(false);
    const bow = wearing({ weapon1: "Ironwood Shortbow" });
    expect(fitsWithWeapon("Quiver", bow)).toBe(true);
    expect(fitsWithWeapon("Shield", bow)).toBe(false);
  });

  it("quem já usa escudo com arma de duas mãos continua comparando", () => {
    const both = wearing({
      weapon1: "Felled Greatclub",
      weapon2: "Splintered Tower Shield",
    });
    expect(fitsWithWeapon("Shield", both)).toBe(true);
  });
});
