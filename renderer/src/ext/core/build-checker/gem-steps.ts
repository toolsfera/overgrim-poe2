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
  /** `add` que só cabe com mais encaixes do que a gema tem ao nascer: qual deles, 3, 4 ou 5. */
  socket?: number;
}

/** Toda gema de habilidade nasce com dois encaixes; os outros se abrem, um orbe para cada. */
const BASE_SOCKETS = 2;
const SOCKET_ORB: Record<number, string> = {
  3: "Lesser Jeweller's Orb",
  4: "Greater Jeweller's Orb",
  5: "Perfect Jeweller's Orb",
};
export const socketOrb = (socket: number): string | undefined =>
  SOCKET_ORB[socket];

export interface GemStepInput {
  /** Reforços do guia que faltam, na ordem dele. */
  missing: readonly string[];
  /** Ligados que não funcionam na habilidade. */
  misfits: readonly string[];
  /** Ligados que o guia não usa nela. */
  extra: readonly string[];
  /** Quantos reforços ela já tem. O PoB não diz quantos encaixes há, só o que está neles. */
  linked: number;
}

/** Quanto cada passo muda na prática: o que hoje não faz nada vem antes do ajuste fino. */
const WEIGHT: Record<GemStep["kind"], number> = {
  add: 3,
  swap: 2,
  upgrade: 1,
  remove: 0,
};
const USELESS_WEIGHT = 4;
/** Abrir encaixe custa um orbe: vem depois das trocas. */
const SOCKET_WEIGHT = 1.5;
const weightOf = (step: GemStep) =>
  step.useless
    ? USELESS_WEIGHT
    : step.socket
      ? SOCKET_WEIGHT
      : WEIGHT[step.kind];

/** O peso de tudo que há para fazer numa habilidade: a de maior peso vem primeiro. */
export const stepsWeight = (steps: readonly GemStep[]) =>
  steps.reduce((sum, step) => sum + weightOf(step), 0);

export function gemSteps(
  { missing, misfits, extra, linked }: GemStepInput,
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
    const index = family
      ? leaving.findIndex((name) => familyOf(name) === family)
      : -1;

    if (index < 0) {
      rest.push(put);
      continue;
    }

    const [take] = leaving.splice(index, 1);
    steps.push({ kind: "upgrade", put, take, useless: useless.has(take) });
  }

  let used = linked;

  for (const put of rest) {
    const take = leaving.shift();

    if (take) {
      steps.push({ kind: "swap", put, take, useless: useless.has(take) });
      continue;
    }

    used++;
    steps.push({
      kind: "add",
      put,
      useless: false,
      ...(used > BASE_SOCKETS && { socket: used }),
    });
  }

  for (const take of leaving) {
    steps.push({ kind: "remove", take, useless: useless.has(take) });
  }

  return steps
    .map((step, index) => ({ step, index }))
    .sort(
      (left, right) =>
        weightOf(right.step) - weightOf(left.step) || left.index - right.index,
    )
    .map(({ step }) => step);
}
