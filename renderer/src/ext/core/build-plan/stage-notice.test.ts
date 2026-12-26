import { describe, expect, it } from "vitest";
import {
  isSnoozed,
  shouldAnnounce,
  snooze,
  SNOOZE_HOURS,
  stageId,
} from "./stage-notice";

const NOW = 1_000_000;
const HOUR = 60 * 60 * 1000;

describe("aviso da etapa da build", () => {
  it("aparece sozinho uma vez por etapa", () => {
    const stage = stageId(40);
    expect(shouldAnnounce({}, stage, NOW)).toBe(true);
    expect(shouldAnnounce({ announced: stage }, stage, NOW)).toBe(false);
    expect(shouldAnnounce({ announced: stage }, stageId(50), NOW)).toBe(true);
  });

  it("lembrar depois cala até a hora marcada", () => {
    const stage = stageId(40);
    const memory = { snoozed: snooze(stage, NOW) };
    expect(shouldAnnounce(memory, stage, NOW)).toBe(false);
    expect(isSnoozed(memory, stage, NOW + (SNOOZE_HOURS - 1) * HOUR)).toBe(
      true,
    );
    expect(isSnoozed(memory, stage, NOW + SNOOZE_HOURS * HOUR)).toBe(false);
  });

  it("etapa nova ou respec novo avisa mesmo calado", () => {
    const memory = { snoozed: snooze(stageId(40), NOW) };
    expect(isSnoozed(memory, stageId(50), NOW)).toBe(false);
    expect(isSnoozed(memory, stageId(40, 45), NOW)).toBe(false);
  });
});
