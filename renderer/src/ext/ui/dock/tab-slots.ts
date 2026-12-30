/**
 * As abas da faixa, cada uma no seu lugar. Fechada, a vaga some; sobrando espaço, entra a próxima no fim.
 * A escolhida que não está à vista toma o último lugar, e nenhuma outra se mexe.
 */
export function placeTabs(
  shown: readonly number[],
  open: readonly number[],
  active: number | null,
  cap: number,
): number[] {
  const slots = shown.filter((id) => open.includes(id)).slice(0, cap);

  for (const id of open) {
    if (slots.length >= cap) {
      break;
    }

    if (!slots.includes(id)) {
      slots.push(id);
    }
  }

  if (active !== null && open.includes(active) && !slots.includes(active)) {
    slots[slots.length - 1] = active;
  }

  return slots;
}
