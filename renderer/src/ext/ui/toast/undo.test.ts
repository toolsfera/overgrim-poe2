import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  dismissToast,
  offerUndo,
  showToast,
  toasts,
  UNDO_MS,
} from "./toast-store";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  for (const { id } of toasts.value) {
    dismissToast(id);
  }

  vi.useRealTimers();
});

it("o desfazer some sozinho depois de 5 segundos", () => {
  offerUndo("search", vi.fn());
  vi.advanceTimersByTime(UNDO_MS - 1);
  expect(toasts.value).toHaveLength(1);
  vi.advanceTimersByTime(1);
  expect(toasts.value).toHaveLength(0);
});

it("só o último vale, e os avisos comuns ficam", () => {
  showToast({ summary: "Salvo", life: 9000 });
  const [first, second] = [vi.fn(), vi.fn()];
  offerUndo("search", first);
  offerUndo("craft", second);
  expect(toasts.value.map((toast) => toast.undo)).toEqual([undefined, second]);
});
