import { effectScope, nextTick, ref } from "vue";
import { useSlowFlag } from "./use-slow-flag";

describe("useSlowFlag", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("só liga depois do atraso e desliga quando termina", async () => {
    const scope = effectScope();
    const pending = ref(true);
    const slow = scope.run(() => useSlowFlag(pending, 300))!;

    vi.advanceTimersByTime(299);
    expect(slow.value).toBe(false);
    vi.advanceTimersByTime(1);
    expect(slow.value).toBe(true);

    pending.value = false;
    await nextTick();
    expect(slow.value).toBe(false);
    scope.stop();
  });

  it("não liga se termina antes do atraso", async () => {
    const scope = effectScope();
    const pending = ref(true);
    const slow = scope.run(() => useSlowFlag(pending, 300))!;
    pending.value = false;
    await nextTick();
    vi.advanceTimersByTime(1000);
    expect(slow.value).toBe(false);
    scope.stop();
  });
});
