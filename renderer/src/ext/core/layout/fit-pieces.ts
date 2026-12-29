/** Uma peça para escolher pela arte. */
export interface PieceOption {
  id: string;
  label: string;
  art?: string;
  /** A pessoa veste esta. */
  worn: boolean;
  /** Dica ao passar o mouse; sem ela, a de peça vestida. */
  hint?: string;
}
export interface PieceGroup {
  label: string;
  slots: readonly PieceOption[];
}

/**
 * As peças do grupo com as que a pessoa veste na frente, já com a arte do item dela. Dentro de
 * cada parte vale a ordem do guia; sem build, a lista sai como entrou.
 */
export function wornFirst<T extends { id: string; art: string }>(
  slots: readonly T[],
  wornArt: ReadonlyMap<string, string>,
): Array<T & { worn: boolean }> {
  const marked = slots.map((slot) => ({
    ...slot,
    art: wornArt.get(slot.id) ?? slot.art,
    worn: wornArt.has(slot.id),
  }));
  return [...marked.filter((s) => s.worn), ...marked.filter((s) => !s.worn)];
}

/**
 * Quais peças cabem à vista e quais ficam para o painel. As vestidas entram sempre; o espaço que
 * sobra é dividido de uma em uma entre os grupos. A escolhida nunca some: vinda do painel, toma o
 * lugar da última do grupo que não é vestida nem escolhida, e as outras não mudam de lugar.
 */
export function fitPieces<T extends { id: string; worn: boolean }>(
  groups: ReadonlyArray<readonly T[]>,
  /** Quantas peças cabem na fileira, somando os grupos. */
  room: number,
  selected: readonly string[],
): Array<{ face: T[]; rest: T[] }> {
  const count = groups.map((g) => Math.max(1, g.filter((s) => s.worn).length));
  let left = room - count.reduce((sum, n) => sum + n, 0);

  for (; left > 0; left--) {
    // Quem mostra menos ganha primeiro; no empate, a ordem da tabela.
    const growing = groups.flatMap((g, i) => (count[i] < g.length ? [i] : []));

    if (!growing.length) {
      break;
    }

    count[growing.reduce((a, b) => (count[b] < count[a] ? b : a))]++;
  }

  return groups.map((slots, i) => {
    const face = slots.slice(0, count[i]);
    const on = (slot: T) => selected.includes(slot.id);

    for (const picked of slots.slice(count[i]).filter(on)) {
      const last = face[face.length - 1];

      if (!last.worn && !on(last)) {
        face.pop();
      }

      face.push(picked);
    }

    return { face, rest: slots.filter((slot) => !face.includes(slot)) };
  });
}
