/**
 * Texto de um stat com o valor rolado, como o jogo mostra. Os dados do EE2 guardam
 * `# to maximum Life` sem o sinal; o jogo escreve `+120 to maximum Life`, então o `+`
 * volta quando o valor é positivo e o texto segue o padrão `# to` / `#% to`.
 */
export function statLabel(template: string, value: number | undefined): string {
  if (value === undefined) {
    return template;
  }

  const sign = value > 0 && /^#%? to /.test(template) ? "+" : "";
  return template.replace("#", `${sign}${value}`);
}

const NUMBER = String.raw`([+-]?\d+(?:[.,]\d+)?)(?:\([^)]*\))?`;

/**
 * Texto de um stat com mais de um `#` ("de # a # de dano"): o EE2 guarda só a média,
 * então os números de verdade vêm da linha do próprio item. Procura a linha que bate
 * com o padrão (aceitando a faixa "(2-4)" da cópia avançada) e devolve o padrão com os
 * números dela. Undefined com um `#` só ou sem linha que bata.
 */
export function statLabelFromLines(
  template: string,
  lines: readonly string[],
): string | undefined {
  const parts = template.split("#");

  if (parts.length < 3) {
    return undefined;
  }

  const escaped = parts.map((part) =>
    part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
  );
  const exp = new RegExp(`^${escaped.join(NUMBER)}`);

  for (const line of lines) {
    const match = line.trim().match(exp);

    if (!match) {
      continue;
    }

    let i = 1;
    return template.replace(/#/g, () => match[i++]);
  }

  return undefined;
}
