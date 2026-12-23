/**
 * O texto do jogo em português põe um espaço invisível (U+3164) antes de alguns "+" e escreve a
 * perda como "+-15%". Só para mostrar: quem compara com o jogo usa o texto original.
 */
export function cleanEffect(text: string): string {
  return text
    .replace(/\u3164/g, "")
    .replace(/\+-/g, "-")
    .trim();
}
