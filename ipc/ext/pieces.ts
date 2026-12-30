/**
 * Peças visuais do app: cada uma tem poucas opções fechadas e a escolha vale para todas as telas.
 * A primeira opção é a padrão. Para criar uma peça ou opção:
 * 1. uma linha aqui; 2. o desenho em renderer/src/ext/ui/theme/pieces.css, pelo atributo
 * `data-ext-<peça>` do <html> (os ícones são exceção: AppIcon lê a opção direto); 3. o nome dela
 * em `settings.pieces` (pt.ts e en.ts). A tela de Configurações → Skins lista sozinha.
 */
export const PIECES = {
  icons: ["lamina", "pena-lamina", "antigo"],
  button: ["forjado", "ouro", "lamina", "brasa", "discreto"],
  rows: ["faixas", "caixas", "linhas"],
  corners: ["reto", "arredondado"],
  gear: ["grade", "lista"],
  banner: ["baixo", "alto"],
  gap: ["normal", "junto", "solto"],
  frame: ["moldura", "solta"],
  titles: ["dourado", "claro"],
  surface: ["classico", "foco"],
} as const;

export type PieceId = keyof typeof PIECES;
export type PieceOption<K extends PieceId> = (typeof PIECES)[K][number];
export type Pieces = { [K in PieceId]: PieceOption<K> };

export const PIECE_IDS = Object.keys(PIECES) as PieceId[];

/** Lê o que está salvo; opção que não existe mais volta para a padrão. */
export function readPieces(value: unknown): Pieces {
  const saved = (value ?? {}) as Record<string, unknown>;
  return Object.fromEntries(
    PIECE_IDS.map((id) => {
      const options: readonly string[] = PIECES[id];
      const choice = saved[id];
      return [
        id,
        typeof choice === "string" && options.includes(choice)
          ? choice
          : options[0],
      ];
    }),
  ) as Pieces;
}
