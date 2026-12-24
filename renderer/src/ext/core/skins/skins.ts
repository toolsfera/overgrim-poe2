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
      bg: "#0f0c0a",
      panel: "#191411",
      raised: "#241d17",
      line: "#3d3024",
      fieldLine: "#7a644e",
      accent: "#b88446",
      gold: "#ebb964",
      ink: "#efe5d6",
      muted: "#c4b9aa",
      glow: "#c93b2b",
      gray: {
        100: "#f5efe6",
        200: "#e7ddce",
        300: "#d8cbb9",
        400: "#c5b8a6",
        500: "#b7a896",
        600: "#a0917e",
        700: "#463a2e",
        800: "#261e18",
        900: "#15100d",
      },
    },
  },
  {
    id: "templo-vaal",
    palette: {
      bg: "#0d090a",
      panel: "#171011",
      raised: "#231719",
      line: "#422628",
      fieldLine: "#7d4a4c",
      accent: "#b5453c",
      gold: "#ecb45e",
      ink: "#f0e4df",
      muted: "#cab4b1",
      glow: "#2ea87e",
      gray: {
        100: "#f5ebe7",
        200: "#e8d6d1",
        300: "#ddc7c1",
        400: "#cdb3af",
        500: "#bea39e",
        600: "#a88c88",
        700: "#462d2c",
        800: "#241617",
        900: "#140c0d",
      },
    },
  },
  {
    id: "fenda-abismo",
    palette: {
      bg: "#0b0910",
      panel: "#14101c",
      raised: "#1e182a",
      line: "#3a2c52",
      fieldLine: "#6b558f",
      accent: "#8c5ce6",
      gold: "#d1b0ff",
      ink: "#eae4f5",
      muted: "#beb6cf",
      glow: "#a855f7",
      gray: {
        100: "#f1edf9",
        200: "#e0d8ef",
        300: "#d2c7e6",
        400: "#c0b4d7",
        500: "#b0a3cb",
        600: "#9a8bb6",
        700: "#3b2f52",
        800: "#1f182c",
        900: "#110d19",
      },
    },
  },
  {
    id: "catedral-templaria",
    palette: {
      bg: "#0b0e13",
      panel: "#131820",
      raised: "#1c2430",
      line: "#314054",
      fieldLine: "#5c7594",
      accent: "#7698bd",
      gold: "#c8dff5",
      ink: "#e7eef6",
      muted: "#b0bdcb",
      glow: "#4da6ff",
      gray: {
        100: "#eef3f8",
        200: "#dae4ef",
        300: "#c3d0df",
        400: "#aebdce",
        500: "#9cadc2",
        600: "#8496ac",
        700: "#324052",
        800: "#1a222d",
        900: "#0f141b",
      },
    },
  },
  {
    id: "alquimista-arcano",
    palette: {
      bg: "#0b0f0d",
      panel: "#131a16",
      raised: "#1c2620",
      line: "#314539",
      fieldLine: "#5e7c69",
      accent: "#7fa35a",
      gold: "#d6c278",
      ink: "#e8efe6",
      muted: "#b2bfb5",
      glow: "#38c47a",
      gray: {
        100: "#edf3ec",
        200: "#d8e4d7",
        300: "#c3d2c1",
        400: "#b0c0af",
        500: "#9db19b",
        600: "#859a84",
        700: "#334333",
        800: "#1b241d",
        900: "#0f1511",
      },
    },
  },
  {
    id: "tatico-sombrio",
    palette: {
      bg: "#0c0d10",
      panel: "#14161b",
      raised: "#1e2128",
      line: "#363b47",
      fieldLine: "#636c80",
      accent: "#9e8a6b",
      gold: "#ebb765",
      ink: "#eaedf2",
      muted: "#b5bbc4",
      glow: "#e89235",
      gray: {
        100: "#eef0f4",
        200: "#dce0e7",
        300: "#c9ced7",
        400: "#b5bbc6",
        500: "#a4abb9",
        600: "#8c94a3",
        700: "#383e4a",
        800: "#1d2129",
        900: "#111318",
      },
    },
  },
  {
    id: "necromante-sangue",
    palette: {
      bg: "#0d0809",
      panel: "#170e10",
      raised: "#241518",
      line: "#472429",
      fieldLine: "#7d434b",
      accent: "#a83842",
      gold: "#e6cfa8",
      ink: "#f0e6e4",
      muted: "#c9b4b7",
      glow: "#d92638",
      gray: {
        100: "#f4ecea",
        200: "#e7d7d5",
        300: "#dcc8c5",
        400: "#ccb4b1",
        500: "#bea2a0",
        600: "#a88b8a",
        700: "#432b2d",
        800: "#221417",
        900: "#130a0c",
      },
    },
  },
  {
    id: "cristal-glacial",
    palette: {
      bg: "#080d12",
      panel: "#101821",
      raised: "#182433",
      line: "#2c445c",
      fieldLine: "#52789e",
      accent: "#5fa8d3",
      gold: "#d4f1ff",
      ink: "#e8f3fa",
      muted: "#abbece",
      glow: "#38d9ff",
      gray: {
        100: "#edf5fa",
        200: "#d7e7f2",
        300: "#bcd1e0",
        400: "#a7bed0",
        500: "#93afc5",
        600: "#7b98b0",
        700: "#2c4257",
        800: "#15212d",
        900: "#0b1219",
      },
    },
  },
  {
    id: "forja-lava",
    palette: {
      bg: "#0f0907",
      panel: "#1a100c",
      raised: "#281711",
      line: "#4d281a",
      fieldLine: "#87472f",
      accent: "#d95b26",
      gold: "#ffae42",
      ink: "#f5e6dc",
      muted: "#cdb5a8",
      glow: "#ff4500",
      gray: {
        100: "#f8efe9",
        200: "#ebd7cb",
        300: "#e1c7b7",
        400: "#d2b3a2",
        500: "#c4a291",
        600: "#ac8c7b",
        700: "#462d22",
        800: "#24150f",
        900: "#140b08",
      },
    },
  },
];

const SKIN_BY_ID = new Map<SkinId, SkinDefinition>(SKINS.map((s) => [s.id, s]));

export function getSkin(id: SkinId): SkinDefinition {
  return SKIN_BY_ID.get(id) ?? SKIN_BY_ID.get(DEFAULT_SKIN_ID)!;
}

/** Converte `#rrggbb` em `"r g b"` para uso em `rgb(var(--ext-gray-*) / <alpha-value>)`. */
export function hexToRgbTriplet(hex: string): string {
  const clean = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    throw new Error(`Invalid hex color: ${hex}`);
  }
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `${r} ${g} ${b}`;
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
    "--ext-skin-emblem": `url("${skinEmblemUrl(id)}")`,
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
