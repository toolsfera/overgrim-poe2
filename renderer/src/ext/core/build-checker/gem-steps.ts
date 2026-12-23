/**
 * O que fazer com os reforços de uma habilidade, em pares: tire esta, ponha aquela.
 * `swap`: entra uma gema do guia no lugar de outra. `upgrade`: a mesma gema, mais forte.
 * `add`: falta e não há o que tirar. `remove`: sobra, sem nada do guia para entrar.
 */
export interface GemStep {
  kind: "swap" | "upgrade" | "add" | "remove";
  put?: string;
  take?: string;
  /** A que sai não funciona nesta habilidade: hoje ela não faz nada. */
  useless: boolean;
}

export interface GemStepInput {
  /** Reforços do guia que faltam, na ordem dele. */
  missing: readonly string[];
  /** Ligados que não funcionam na habilidade. */
  misfits: readonly string[];
  /** Ligados que o guia não usa nela. */
  extra: readonly string[];
}

/** Quanto cada passo muda na prática: o que hoje não faz nada vem antes do ajuste fino. */
const WEIGHT: Record<GemStep["kind"], number> = {
  add: 3,
  swap: 2,
  upgrade: 1,
  remove: 0,
};
const USELESS_WEIGHT = 4;
const weightOf = (step: GemStep) =>
  step.useless ? USELESS_WEIGHT : WEIGHT[step.kind];

/** O peso de tudo que há para fazer numa habilidade: a de maior peso vem primeiro. */
export const stepsWeight = (steps: readonly GemStep[]) =>
  steps.reduce((sum, step) => sum + weightOf(step), 0);

export function gemSteps(
  { missing, misfits, extra }: GemStepInput,
  /** A família da gema ("Feeding Frenzy" para a I e a II). */
  familyOf: (name: string) => string | null | undefined,
): GemStep[] {
  const useless = new Set(misfits);
  // As que não funcionam saem primeiro.
  const leaving = [...misfits, ...extra.filter((name) => !useless.has(name))];
  const steps: GemStep[] = [];
  const rest: string[] = [];
  for (const put of missing) {
    const family = familyOf(put);
    const at = family
      ? leaving.findIndex((name) => familyOf(name) === family)
      : -1;
    if (at < 0) {
      rest.push(put);
      continue;
    }
    const [take] = leaving.splice(at, 1);
    steps.push({ kind: "upgrade", put, take, useless: useless.has(take) });
  }
  for (const put of rest) {
    const take = leaving.shift();
    steps.push(
      take
        ? { kind: "swap", put, take, useless: useless.has(take) }
        : { kind: "add", put, useless: false },
    );
  }
  for (const take of leaving)
    steps.push({ kind: "remove", take, useless: useless.has(take) });
  return steps
    .map((step, index) => ({ step, index }))
    .sort((a, b) => weightOf(b.step) - weightOf(a.step) || a.index - b.index)
    .map(({ step }) => step);
}
