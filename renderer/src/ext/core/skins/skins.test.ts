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
    expect(SKINS.map((s) => s.id)).toEqual([...SKIN_IDS]);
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
      const h = hex.replace(/^#/, "");
      const [r, g, b] = [0, 2, 4].map((i) => {
        const v = parseInt(h.slice(i, i + 2), 16) / 255;
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }

    function ratio(a: string, b: string): number {
      const la = relLum(a);
      const lb = relLum(b);
      return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
    }

    for (const { id, palette: p } of SKINS) {
      expect(ratio(p.ink, p.panel), `${id} ink/panel`).toBeGreaterThanOrEqual(
        12,
      );
      expect(
        ratio(p.muted, p.panel),
        `${id} muted/panel`,
      ).toBeGreaterThanOrEqual(6);
      expect(
        ratio(p.muted, p.raised),
        `${id} muted/raised`,
      ).toBeGreaterThanOrEqual(5.5);
      expect(ratio(p.gold, p.panel), `${id} gold/panel`).toBeGreaterThanOrEqual(
        8.5,
      );
      expect(
        ratio(p.gray["400"], p.gray["800"]),
        `${id} g400/g800`,
      ).toBeGreaterThanOrEqual(6);
      expect(
        ratio(p.gray["500"], p.gray["800"]),
        `${id} g500/g800`,
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        ratio(p.gray["600"], p.gray["900"]),
        `${id} g600/g900`,
      ).toBeGreaterThanOrEqual(3.9);
    }
  });

  // A fórmula da WCAG superestima fundo escuro. A APCA mede como o olho lê: 60 é o mínimo
  // para texto corrido, 45 para texto grande e 40 para rótulo desativado.
  it("todas as skins mantêm o texto legível pela APCA, sobre a superfície mais clara", () => {
    const luminance = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map(
        (i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.4,
      );
      const y = 0.2126729 * r + 0.7151522 * g + 0.072175 * b;
      return y + Math.max(0, 0.022 - y) ** 1.414;
    };
    // Texto escuro sobre claro tem outros expoentes; o resultado é sempre a força do contraste.
    const apca = (text: string, bg: string) => {
      const [t, b] = [luminance(text), luminance(bg)];
      const force = b > t ? b ** 0.56 - t ** 0.57 : t ** 0.62 - b ** 0.65;
      return (force * 1.14 - 0.027) * 100;
    };

    for (const { id, palette: p } of SKINS) {
      const minimums = [
        ["ink", p.ink, 85],
        ["muted", p.muted, 60],
        ["gold", p.gold, 60],
        ["gray-400", p.gray["400"], 60],
        ["gray-500", p.gray["500"], 50],
        ["gray-600", p.gray["600"], 40],
      ] as const;

      for (const [name, color, min] of minimums) {
        expect(apca(color, p.raised), `${id} ${name}`).toBeGreaterThanOrEqual(
          min,
        );
      }
    }
  });
});
