import { afterEach, describe, expect, it, vi } from "vitest";
import { dismissToast, pauseToast, showToast, toasts } from "./toast-store";

describe("toast-store", () => {
  afterEach(() => {
    for (const t of toasts.value) {
      dismissToast(t.id);
    }

    vi.useRealTimers();
  });

  it("some sozinho depois do tempo de vida", () => {
    vi.useFakeTimers();
    showToast({ summary: "Salvo", life: 1000 });
    expect(toasts.value).toHaveLength(1);
    expect(toasts.value[0].severity).toBe("success");
    vi.advanceTimersByTime(1000);
    expect(toasts.value).toHaveLength(0);
  });

  it("guarda no máximo 4 e descarta o mais antigo", () => {
    for (let i = 0; i < 6; i++) {
      showToast({ summary: `t${i}` });
    }

    expect(toasts.value.map((t) => t.summary)).toEqual([
      "t2",
      "t3",
      "t4",
      "t5",
    ]);
  });

  it("pausado não some", () => {
    vi.useFakeTimers();
    const id = showToast({ summary: "Salvo", life: 1000 });
    pauseToast(id);
    vi.advanceTimersByTime(5000);
    expect(toasts.value).toHaveLength(1);
  });
});
