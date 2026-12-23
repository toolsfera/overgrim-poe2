import type { Rgba } from "../../core/loot-filter/types";

/** Cores de efeito e de ícone do minimapa aceitas pelo filtro. */
export const FILTER_COLORS = [
  "Red",
  "Green",
  "Blue",
  "Brown",
  "White",
  "Yellow",
  "Cyan",
  "Grey",
  "Orange",
  "Pink",
  "Purple",
] as const;

export const MINIMAP_SHAPES = [
  "Circle",
  "Diamond",
  "Hexagon",
  "Square",
  "Star",
  "Triangle",
  "Cross",
  "Moon",
  "Raindrop",
  "Kite",
  "Pentagon",
  "UpsideDownHouse",
] as const;

/** Borda invisível: a linha fica, mas com alfa 0 (vence a borda de blocos com `Continue`). */
export const NO_BORDER: Rgba = { r: 0, g: 0, b: 0, a: 0 };

export function isNoBorder(c: Rgba | undefined): boolean {
  return c?.a === 0;
}

export interface LabelPreset {
  id: string;
  text: Rgba;
  border: Rgba;
  background: Rgba;
}

/** Combinações prontas de texto, borda e fundo do rótulo. */
export const LABEL_PRESETS: LabelPreset[] = [
  {
    id: "gold",
    text: { r: 40, g: 24, b: 0 },
    border: { r: 255, g: 236, b: 140 },
    background: { r: 232, g: 172, b: 28, a: 255 },
  },
  {
    id: "diamond",
    text: { r: 0, g: 44, b: 72 },
    border: { r: 255, g: 255, b: 255 },
    background: { r: 176, g: 238, b: 255, a: 255 },
  },
  {
    id: "ruby",
    text: { r: 255, g: 232, b: 232 },
    border: { r: 255, g: 90, b: 110 },
    background: { r: 150, g: 0, b: 28, a: 255 },
  },
  {
    id: "emerald",
    text: { r: 222, g: 255, b: 232 },
    border: { r: 90, g: 232, b: 146 },
    background: { r: 0, g: 104, b: 58, a: 255 },
  },
  {
    id: "sapphire",
    text: { r: 224, g: 232, b: 255 },
    border: { r: 120, g: 160, b: 255 },
    background: { r: 22, g: 50, b: 160, a: 255 },
  },
  {
    id: "amethyst",
    text: { r: 246, g: 228, b: 255 },
    border: { r: 196, g: 128, b: 255 },
    background: { r: 88, g: 30, b: 140, a: 255 },
  },
  {
    id: "silver",
    text: { r: 20, g: 22, b: 30 },
    border: { r: 255, g: 255, b: 255 },
    background: { r: 192, g: 198, b: 208, a: 255 },
  },
  {
    id: "bronze",
    text: { r: 255, g: 236, b: 212 },
    border: { r: 214, g: 142, b: 80 },
    background: { r: 132, g: 74, b: 32, a: 255 },
  },
  {
    id: "fire",
    text: { r: 255, g: 255, b: 255 },
    border: { r: 255, g: 222, b: 0 },
    background: { r: 230, g: 70, b: 0, a: 255 },
  },
  {
    id: "obsidian",
    text: { r: 232, g: 232, b: 242 },
    border: { r: 124, g: 124, b: 146 },
    background: { r: 14, g: 14, b: 20, a: 240 },
  },
  {
    id: "classic",
    text: { r: 255, g: 0, b: 0 },
    border: { r: 255, g: 0, b: 0 },
    background: { r: 255, g: 255, b: 255, a: 255 },
  },
];

export const SOUND_IDS = Array.from({ length: 16 }, (_, i) => i + 1);

const CSS_COLORS: Record<string, string> = {
  red: "#e53935",
  green: "#43a047",
  blue: "#3f6fe0",
  brown: "#8b5a2b",
  white: "#f5f5f5",
  yellow: "#f2d230",
  cyan: "#26c6da",
  grey: "#9e9e9e",
  orange: "#fb8c00",
  pink: "#ec6fb0",
  purple: "#9c52d6",
};

/** Cor CSS aproximada de um nome de cor do filtro. */
export function cssColorOf(name: string): string {
  return CSS_COLORS[name.toLowerCase()] ?? "#9e9e9e";
}

/** Pontos (viewBox 12x12) de cada forma de ícone, para `<polygon>`. */
export const SHAPE_POINTS: Record<string, string> = {
  Diamond: "6,0 12,6 6,12 0,6",
  Hexagon: "3,1 9,1 12,6 9,11 3,11 0,6",
  Square: "1,1 11,1 11,11 1,11",
  Star: "6,0.5 7.7,4.4 11.9,4.6 8.6,7.3 9.7,11.4 6,9.1 2.3,11.4 3.4,7.3 0.1,4.6 4.3,4.4",
  Triangle: "6,1 11.5,11 0.5,11",
  Cross:
    "4.5,0 7.5,0 7.5,4.5 12,4.5 12,7.5 7.5,7.5 7.5,12 4.5,12 4.5,7.5 0,7.5 0,4.5 4.5,4.5",
  Kite: "6,0 10,5 6,12 2,5",
  Pentagon: "6,0 12,4.5 9.5,12 2.5,12 0,4.5",
  UpsideDownHouse: "0,0 12,0 12,6 6,12 0,6",
};

/** Caminhos (viewBox 12x12) das formas curvas. */
export const SHAPE_PATHS: Record<string, string> = {
  Moon: "M8 0.5 A5.5 5.5 0 1 0 8 11.5 A4.4 4.4 0 1 1 8 0.5 Z",
  Raindrop: "M6 0 C6 0 11 5 11 7.5 A5 5 0 0 1 1 7.5 C1 5 6 0 6 0 Z",
};

export function rgbaCss(c: Rgba | undefined): string | undefined {
  if (!c) return undefined;
  const a = c.a === undefined ? 1 : c.a / 255;
  return `rgba(${c.r}, ${c.g}, ${c.b}, ${a.toFixed(3)})`;
}

const hex2 = (n: number) =>
  Math.max(0, Math.min(255, Math.round(n)))
    .toString(16)
    .padStart(2, "0");

/** `#rrggbb` para o `<input type="color">` (sem alfa). */
export function rgbaToHex(c: Rgba | undefined): string {
  return c ? `#${hex2(c.r)}${hex2(c.g)}${hex2(c.b)}` : "#000000";
}

/** Cor nova do input, mantendo o alfa que já existia. */
export function hexToRgba(hex: string, previous?: Rgba): Rgba {
  const n = parseInt(hex.slice(1), 16);
  const rgba: Rgba = { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  // Alfa 0 é "sem borda": escolher uma cor nova volta a mostrar.
  if (previous?.a !== undefined && previous.a > 0) rgba.a = previous.a;
  return rgba;
}

/** Arte do nível: de um monte de loot (0) a uma única estrela (6). */
export function strictnessImage(level: number): string {
  return `/images/ext/loot-filter/strictness-${level}.webp`;
}
