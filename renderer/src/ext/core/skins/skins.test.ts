import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_SKIN_ID,
  isSkinId,
  SKIN_BANNER_SLUGS,
  SKIN_ICON_SLUGS,
  SKIN_IDS,
  SKIN_MEME_SLUGS,
} from "@ipc/ext/skins";
import {
  getSkin,
  hexToRgbTriplet,
  SKINS,
  skinBannerUrl,
  skinCssVars,
  skinEmblemUrl,
  skinFrameUrls,
  skinIconUrl,
  skinMemeUrl,
  skinTextureUrl,
} from "./skins";

const PUBLIC_ROOT = resolve(process.cwd(), "public");

describe("skins", () => {
  it("contém exatamente as skins do catálogo na ordem esperada", () => {
    expect(SKINS.map((definition) => definition.id)).toEqual([...SKIN_IDS]);
    expect(isSkinId(DEFAULT_SKIN_ID)).toBe(true);
    expect(isSkinId("nao-existe")).toBe(false);
    expect(getSkin(DEFAULT_SKIN_ID).id).toBe(DEFAULT_SKIN_ID);
  });

  it("converte hex em tripla RGB para o Tailwind", () => {
    expect(hexToRgbTriplet("#0f0c0a")).toBe("15 12 10");
    expect(hexToRgbTriplet("ebb964")).toBe("235 185 100");
    expect(() => hexToRgbTriplet("#fff")).toThrow();
  });

  it("gera todas as CSS vars de cor, gray, moldura e 18 banners", () => {
    const vars = skinCssVars(getSkin("templo-vaal"));
    expect(vars["--ext-bg"]).toBe(getSkin("templo-vaal").palette.bg);
    expect(vars["--ext-gray-900"]).toBe(
      hexToRgbTriplet(getSkin("templo-vaal").palette.gray["900"]),
    );
    expect(vars["--ext-skin-frame-corner"]).toContain(
      "/templo-vaal/frame-corner.webp",
    );

    for (const slug of SKIN_BANNER_SLUGS) {
      expect(vars[`--ext-banner-${slug}`]).toBe(
        `url("/images/ext/skins/templo-vaal/banners/${slug}.webp")`,
      );
    }
  });

  it("todos os arquivos das skins existem em renderer/public", () => {
    const missing: string[] = [];

    for (const id of SKIN_IDS) {
      const urls = [
        skinEmblemUrl(id),
        skinTextureUrl(id),
        ...Object.values(skinFrameUrls(id)),
        ...SKIN_BANNER_SLUGS.map((slug) => skinBannerUrl(id, slug)),
        ...SKIN_ICON_SLUGS.map((slug) => skinIconUrl(id, slug)),
        ...SKIN_MEME_SLUGS.map((slug) => skinMemeUrl(id, slug)),
      ];

      for (const url of urls) {
        const filePath = resolve(PUBLIC_ROOT, url.replace(/^\//, ""));

        if (!existsSync(filePath)) {
          missing.push(url);
        }
      }
    }

    expect(missing).toEqual([]);
  });

  it("todas as skins mantêm contraste WCAG legível", () => {
    function relLum(hex: string): number {
      const text = hex.replace(/^#/, "");
      const [red, green, blue] = [0, 2, 4].map((i) => {
        const channel = parseInt(text.slice(i, i + 2), 16) / 255;
        return channel <= 0.03928
          ? channel / 12.92
          : ((channel + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
    }

    function ratio(left: string, right: string): number {
      const leftLight = relLum(left);
      const rightLight = relLum(right);
      return (
        (Math.max(leftLight, rightLight) + 0.05) /
        (Math.min(leftLight, rightLight) + 0.05)
      );
    }

    for (const { id, palette: skinPalette } of SKINS) {
      expect(
        ratio(skinPalette.ink, skinPalette.panel),
        `${id} ink/panel`,
      ).toBeGreaterThanOrEqual(12);
      expect(
        ratio(skinPalette.muted, skinPalette.panel),
        `${id} muted/panel`,
      ).toBeGreaterThanOrEqual(6);
      expect(
        ratio(skinPalette.muted, skinPalette.raised),
        `${id} muted/raised`,
      ).toBeGreaterThanOrEqual(5.5);
      expect(
        ratio(skinPalette.gold, skinPalette.panel),
        `${id} gold/panel`,
      ).toBeGreaterThanOrEqual(8.5);
      expect(
        ratio(skinPalette.gray["400"], skinPalette.gray["800"]),
        `${id} g400/g800`,
      ).toBeGreaterThanOrEqual(6);
      expect(
        ratio(skinPalette.gray["500"], skinPalette.gray["800"]),
        `${id} g500/g800`,
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        ratio(skinPalette.gray["600"], skinPalette.gray["900"]),
        `${id} g600/g900`,
      ).toBeGreaterThanOrEqual(3.9);
    }
  });

  // A fórmula da WCAG superestima fundo escuro. A APCA mede como o olho lê: 60 é o mínimo
  // para texto corrido, 45 para texto grande e 40 para rótulo desativado.
  it("todas as skins mantêm o texto legível pela APCA, sobre a superfície mais clara", () => {
    const luminance = (hex: string) => {
      const [red, green, blue] = [1, 3, 5].map(
        (i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.4,
      );
      const entry = 0.2126729 * red + 0.7151522 * green + 0.072175 * blue;
      return entry + Math.max(0, 0.022 - entry) ** 1.414;
    };
    // Texto escuro sobre claro tem outros expoentes; o resultado é sempre a força do contraste.
    const apca = (text: string, background: string) => {
      const [ink, paper] = [luminance(text), luminance(background)];
      const force =
        paper > ink ? paper ** 0.56 - ink ** 0.57 : ink ** 0.62 - paper ** 0.65;
      return (force * 1.14 - 0.027) * 100;
    };

    for (const { id, palette: skinPalette } of SKINS) {
      const minimums = [
        ["ink", skinPalette.ink, 85],
        ["muted", skinPalette.muted, 60],
        ["gold", skinPalette.gold, 60],
        ["gray-400", skinPalette.gray["400"], 60],
        ["gray-500", skinPalette.gray["500"], 50],
        ["gray-600", skinPalette.gray["600"], 40],
      ] as const;

      for (const [name, color, min] of minimums) {
        expect(
          apca(color, skinPalette.raised),
          `${id} ${name}`,
        ).toBeGreaterThanOrEqual(min);
      }
    }
  });
});
