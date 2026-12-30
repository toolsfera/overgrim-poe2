import {
  DEFAULT_SKIN_ID,
  SKIN_BANNER_SLUGS,
  type SkinBannerSlug,
  type SkinIconSlug,
  type SkinId,
  type SkinMemeSlug,
} from "@ipc/ext/skins";

export type GrayShade =
  "100" | "200" | "300" | "400" | "500" | "600" | "700" | "800" | "900";

export interface SkinPalette {
  bg: string;
  panel: string;
  raised: string;
  line: string;
  fieldLine: string;
  accent: string;
  gold: string;
  ink: string;
  muted: string;
  glow: string;
  gray: Record<GrayShade, string>;
}

export interface SkinDefinition {
  id: SkinId;
  /** A clara troca também sombras, vereditos e raridades (theme/light.css). */
  mode?: "light";
  palette: SkinPalette;
}

export const SKINS: readonly SkinDefinition[] = [
  {
    id: "overgrim",
    palette: {
      bg: "#0a0a0a",
      panel: "#131313",
      raised: "#1e1d1e",
      line: "#3a3638",
      fieldLine: "#746c6e",
      accent: "#a82a35",
      gold: "#f4f0ee",
      ink: "#e4e1df",
      muted: "#b9b5b4",
      glow: "#e2242c",
      gray: {
        100: "#f3f1f0",
        200: "#e2dfde",
        300: "#d0cdcb",
        400: "#bdb9b8",
        500: "#aca8a6",
        600: "#95908f",
        700: "#3c393a",
        800: "#201f20",
        900: "#111011",
      },
    },
  },
  {
    id: "forja-wraeclast",
    palette: {
      bg: "#0e0c0b",
      panel: "#181412",
      raised: "#221e1a",
      line: "#39312a",
      fieldLine: "#756657",
      accent: "#9f7749",
      gold: "#e3c697",
      ink: "#eae6df",
      muted: "#c0bab1",
      glow: "#b84f40",
      gray: {
        100: "#f5efe6",
        200: "#e4ded4",
        300: "#d2ccc3",
        400: "#bfb9b0",
        500: "#b0a9a1",
        600: "#99928a",
        700: "#403c38",
        800: "#231f1c",
        900: "#14100e",
      },
    },
  },
  {
    id: "templo-vaal",
    palette: {
      bg: "#0c090a",
      panel: "#151111",
      raised: "#1f191a",
      line: "#372c2c",
      fieldLine: "#6b5454",
      accent: "#985c55",
      gold: "#e5c598",
      ink: "#ede5e1",
      muted: "#c3b7b5",
      glow: "#2ea87e",
      gray: {
        100: "#f5ebe7",
        200: "#e3d7d4",
        300: "#d5cac6",
        400: "#c3b7b5",
        500: "#b3a7a5",
        600: "#9c918f",
        700: "#393333",
        800: "#1e1919",
        900: "#120d0e",
      },
    },
  },
  {
    id: "fenda-abismo",
    palette: {
      bg: "#0a0a0c",
      panel: "#131215",
      raised: "#1c1b20",
      line: "#36333c",
      fieldLine: "#655f71",
      accent: "#8375aa",
      gold: "#d4c0f1",
      ink: "#e8e6ed",
      muted: "#bcb9c3",
      glow: "#9b70cc",
      gray: {
        100: "#f1edf8",
        200: "#dedbe5",
        300: "#cfcbd5",
        400: "#bcb9c3",
        500: "#aca9b3",
        600: "#95929b",
        700: "#37363a",
        800: "#1d1c20",
        900: "#100f12",
      },
    },
  },
  {
    id: "catedral-templaria",
    palette: {
      bg: "#0d0e10",
      panel: "#16181b",
      raised: "#212428",
      line: "#3a4048",
      fieldLine: "#677485",
      accent: "#6283a7",
      gold: "#c8dff5",
      ink: "#e8eef4",
      muted: "#b5bcc4",
      glow: "#4f9ceb",
      gray: {
        100: "#eef3f8",
        200: "#dce4ec",
        300: "#c8cfd8",
        400: "#b5bcc4",
        500: "#a5acb4",
        600: "#8e959d",
        700: "#3c3f43",
        800: "#1f2225",
        900: "#121417",
      },
    },
  },
  {
    id: "alquimista-arcano",
    palette: {
      bg: "#0c0f0d",
      panel: "#151917",
      raised: "#202522",
      line: "#39423c",
      fieldLine: "#66796d",
      accent: "#708a57",
      gold: "#d9cb97",
      ink: "#e9eee8",
      muted: "#b5beb7",
      glow: "#3eb172",
      gray: {
        100: "#edf3ec",
        200: "#dbe3da",
        300: "#c8cfc7",
        400: "#b6bdb5",
        500: "#a5ada5",
        600: "#8e968e",
        700: "#3c3f3c",
        800: "#1f221f",
        900: "#111412",
      },
    },
  },
  {
    id: "tatico-sombrio",
    palette: {
      bg: "#0c0d0f",
      panel: "#151619",
      raised: "#1f2126",
      line: "#373b44",
      fieldLine: "#646c7e",
      accent: "#917d5e",
      gold: "#e4c597",
      ink: "#eaedf2",
      muted: "#b5bbc4",
      glow: "#d48328",
      gray: {
        100: "#eef0f4",
        200: "#dce0e7",
        300: "#c9ced7",
        400: "#b6bbc4",
        500: "#a6abb4",
        600: "#8f949d",
        700: "#3c3e42",
        800: "#1f2125",
        900: "#121317",
      },
    },
  },
  {
    id: "necromante-sangue",
    palette: {
      bg: "#0b0909",
      panel: "#141010",
      raised: "#1e1819",
      line: "#382d2e",
      fieldLine: "#675052",
      accent: "#8d5152",
      gold: "#e6cfa8",
      ink: "#efe6e4",
      muted: "#c3b7b8",
      glow: "#bd5150",
      gray: {
        100: "#f4ecea",
        200: "#e4d8d6",
        300: "#d6cac8",
        400: "#c3b7b6",
        500: "#b2a6a6",
        600: "#9c908f",
        700: "#373131",
        800: "#1c1718",
        900: "#100b0c",
      },
    },
  },
  {
    id: "cristal-glacial",
    palette: {
      bg: "#0b0d0e",
      panel: "#15181a",
      raised: "#202328",
      line: "#3c434a",
      fieldLine: "#677686",
      accent: "#4e88aa",
      gold: "#d4f1ff",
      ink: "#ebf2f7",
      muted: "#b4bcc4",
      glow: "#01aaca",
      gray: {
        100: "#edf5fa",
        200: "#dce6ed",
        300: "#c6cfd6",
        400: "#b3bcc3",
        500: "#a4acb3",
        600: "#8d959c",
        700: "#3d4144",
        800: "#1d2124",
        900: "#0f1215",
      },
    },
  },
  {
    id: "forja-lava",
    palette: {
      bg: "#0c0a09",
      panel: "#161210",
      raised: "#201b19",
      line: "#3b312d",
      fieldLine: "#6b564e",
      accent: "#a9705b",
      gold: "#eec09e",
      ink: "#efe8e3",
      muted: "#c2b8b3",
      glow: "#da6f54",
      gray: {
        100: "#f8efe9",
        200: "#e3d9d3",
        300: "#d5cbc5",
        400: "#c2b8b2",
        500: "#b2a8a3",
        600: "#9b918c",
        700: "#383330",
        800: "#1c1816",
        900: "#110d0b",
      },
    },
  },
  {
    id: "sem-marca",
    mode: "light",
    palette: {
      bg: "#f7f8fa",
      panel: "#ffffff",
      raised: "#ffffff",
      line: "#dde0e6",
      fieldLine: "#858a94",
      accent: "#a9b7d1",
      gold: "#0c0d10",
      ink: "#14151a",
      muted: "#474b55",
      glow: "#d5101d",
      gray: {
        100: "#0c0d10",
        200: "#1b1d23",
        300: "#2b2e36",
        400: "#3e424c",
        500: "#4d515c",
        600: "#636874",
        700: "#dde1e8",
        800: "#eef0f4",
        900: "#ffffff",
      },
    },
  },
];

const SKIN_BY_ID = new Map<SkinId, SkinDefinition>(
  SKINS.map((definition) => [definition.id, definition]),
);

export function getSkin(id: SkinId): SkinDefinition {
  return SKIN_BY_ID.get(id) ?? SKIN_BY_ID.get(DEFAULT_SKIN_ID)!;
}

/** Converte `#rrggbb` em `"r g b"` para uso em `rgb(var(--ext-gray-*) / <alpha-value>)`. */
export function hexToRgbTriplet(hex: string): string {
  const clean = hex.trim().replace(/^#/, "");

  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    throw new Error(`Invalid hex color: ${hex}`);
  }

  const value = parseInt(clean.slice(0, 2), 16);
  const amount = parseInt(clean.slice(2, 4), 16);
  const right = parseInt(clean.slice(4, 6), 16);
  return `${value} ${amount} ${right}`;
}

export function skinBannerUrl(id: SkinId, slug: SkinBannerSlug): string {
  return `/images/ext/skins/${id}/banners/${slug}.webp`;
}

export function skinMemeUrl(id: SkinId, slug: SkinMemeSlug): string {
  return `/images/ext/skins/${id}/memes/${slug}.webp`;
}

export function skinIconUrl(id: SkinId, slug: SkinIconSlug): string {
  return `/images/ext/skins/${id}/icons/${slug}.webp`;
}

/** O logo é o Encapuzado em toda skin: só a moldura em volta dele muda. */
export function skinEmblemUrl(id: SkinId): string {
  return `/images/ext/skins/${id}/emblem.webp`;
}

/** Tile que se repete no fundo dos painéis. */
export function skinTextureUrl(id: SkinId): string {
  return `/images/ext/skins/${id}/panel-tile.webp`;
}

export function skinFrameUrls(id: SkinId) {
  const base = `/images/ext/skins/${id}`;
  return {
    corner: `${base}/frame-corner.webp`,
    crest: `${base}/frame-crest.webp`,
    side: `${base}/frame-side.webp`,
    foot: `${base}/frame-foot.webp`,
  };
}

export function skinCssVars(skin: SkinDefinition): Record<string, string> {
  const { palette, id } = skin;
  const frames = skinFrameUrls(id);
  const vars: Record<string, string> = {
    "--ext-bg": palette.bg,
    "--ext-panel": palette.panel,
    "--ext-panel-raised": palette.raised,
    "--ext-line": palette.line,
    "--ext-field-line": palette.fieldLine,
    "--ext-bronze": palette.accent,
    "--ext-gold": palette.gold,
    "--ext-ink": palette.ink,
    "--ext-muted": palette.muted,
    "--ext-glow": palette.glow,
    "--ext-skin-texture": `url("${skinTextureUrl(id)}")`,
    "--ext-skin-frame-corner": `url("${frames.corner}")`,
    "--ext-skin-frame-crest": `url("${frames.crest}")`,
    "--ext-skin-frame-side": `url("${frames.side}")`,
    "--ext-skin-frame-foot": `url("${frames.foot}")`,
  };

  for (const [shade, hex] of Object.entries(palette.gray) as Array<
    [GrayShade, string]
  >) {
    vars[`--ext-gray-${shade}`] = hexToRgbTriplet(hex);
  }

  for (const slug of SKIN_BANNER_SLUGS) {
    vars[`--ext-banner-${slug}`] = `url("${skinBannerUrl(id, slug)}")`;
  }

  return vars;
}
