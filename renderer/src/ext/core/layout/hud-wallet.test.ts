import { describe, expect, it } from "vitest";
import {
  computeHudWallet,
  WALLET_SCALE_STEP,
  WALLET_STEP_PX,
} from "./hud-wallet";

describe("computeHudWallet", () => {
  it("não empilha widgets que não se sobrepõem", () => {
    const map = computeHudWallet(
      [
        { id: 1, left: 20, top: 20, right: 220, bottom: 220 },
        { id: 2, left: 300, top: 20, right: 500, bottom: 220 },
      ],
      [2, 1],
    );
    expect(map.size).toBe(0);
  });

  it("empilha 2 e 3 widgets sobrepostos respeitando activeOrder", () => {
    const map = computeHudWallet(
      [
        { id: 1, left: 100, top: 200, right: 400, bottom: 500 },
        { id: 2, left: 150, top: 240, right: 450, bottom: 520 },
        { id: 3, left: 200, top: 260, right: 500, bottom: 560 },
      ],
      [3, 1, 2],
      1080,
    );

    expect(map.get(3)).toEqual({
      clusterId: 3,
      depth: 0,
      total: 3,
      offsetY: 0,
      scale: 1,
      isBehind: false,
      stepDir: "up",
    });
    expect(map.get(1)).toEqual({
      clusterId: 3,
      depth: 1,
      total: 3,
      offsetY: -WALLET_STEP_PX,
      scale: 1 - WALLET_SCALE_STEP,
      isBehind: true,
      stepDir: "up",
    });
    expect(map.get(2)).toEqual({
      clusterId: 3,
      depth: 2,
      total: 3,
      offsetY: -2 * WALLET_STEP_PX,
      scale: 1 - 2 * WALLET_SCALE_STEP,
      isBehind: true,
      stepDir: "up",
    });
  });

  it("usa stepDir down quando o grupo está perto do topo", () => {
    const map = computeHudWallet(
      [
        { id: 10, left: 100, top: 12, right: 400, bottom: 260 },
        { id: 20, left: 140, top: 20, right: 420, bottom: 280 },
      ],
      [20, 10],
      1080,
    );
    expect(map.get(20)?.stepDir).toBe("down");
    expect(map.get(10)?.offsetY).toBe(WALLET_STEP_PX);
  });

  it("mantém clusters independentes separados", () => {
    const map = computeHudWallet(
      [
        { id: 1, left: 100, top: 200, right: 300, bottom: 400 },
        { id: 2, left: 120, top: 220, right: 320, bottom: 420 },
        { id: 3, left: 900, top: 200, right: 1100, bottom: 400 },
        { id: 4, left: 920, top: 220, right: 1120, bottom: 420 },
      ],
      [2, 4],
      1080,
    );
    expect(map.get(2)?.clusterId).toBe(2);
    expect(map.get(1)?.clusterId).toBe(2);
    expect(map.get(4)?.clusterId).toBe(4);
    expect(map.get(3)?.clusterId).toBe(4);
    expect(map.get(4)?.depth).toBe(0);
    expect(map.get(3)?.depth).toBe(1);
  });
});
