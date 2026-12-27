/** O que falta para o app ficar útil, na ordem em que ajuda mais. */
export const FIRST_STEPS = ["log", "price", "build", "filter"] as const;
export type FirstStep = (typeof FIRST_STEPS)[number];

export interface FirstStepRow {
  id: FirstStep;
  done: boolean;
  /** O primeiro que falta: o único em destaque. */
  next: boolean;
}

export function firstStepRows(
  done: Readonly<Record<FirstStep, boolean>>,
): FirstStepRow[] {
  const next = FIRST_STEPS.find((id) => !done[id]);
  return FIRST_STEPS.map((id) => ({ id, done: done[id], next: id === next }));
}

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export function boxesOverlap(a: Box, b: Box): boolean {
  return (
    a.left < a.right &&
    a.top < a.bottom &&
    b.left < b.right &&
    b.top < b.bottom &&
    a.left < b.right &&
    a.right > b.left &&
    a.top < b.bottom &&
    a.bottom > b.top
  );
}
