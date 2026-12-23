// @ts-check
/**
 * Captura as cenas da vitrine em 1920×1080 (PNG). Os prints do jogo usados como fundo
 * ficam fora do repo: passe uma pasta com <cena>.(jpg|png) para cada cena.
 *
 *   npx vite --port 5199   (no renderer)
 *   node src/ext/dev/showcase/capture.mjs --url http://localhost:5199 \
 *     --bg-dir /caminho/prints --out /caminho/saida [--lang pt] [--skin templo-vaal]
 *
 * As cenas de price check usam a janela real do EE2, que busca dados no /proxy/ do
 * processo main (que não roda aqui). A captura responde essas chamadas:
 * - poe.ninja pelo proxy do EE2 (api.exiledexchange2.dev): busca real;
 * - ligas: nomes reais lidos do poe.ninja;
 * - busca e ofertas do trade: EXEMPLO (trade-example.mjs).
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import {
  fetchResponse,
  leaguesResponse,
  searchResponse,
} from "./trade-example.mjs";

/** Botas de exemplo em pt, como o Ctrl+C do jogo, para a cena do teste de busca. */
const SAMPLE_BOOTS = `Classe do Item: Botas
Raridade: Raro
Passo Sombrio
Botas de Couro Gasto
--------
Evasão: 84
--------
Nível do Item: 72
--------
Velocidade de movimento aumentada em 30%
+68 de vida máxima
+31% à resistência a dano de fogo
+12 à Destreza`;

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, arg, i, all) => {
    if (arg.startsWith("--")) acc.push([arg.slice(2), all[i + 1]]);
    return acc;
  }, /** @type {[string, string][]} */ ([])),
);
const base = args.url ?? "http://localhost:5199";
const out = args.out ?? ".";
const lang = args.lang ?? "pt";
const skin = args.skin ? `&skin=${args.skin}` : "";
const scenes = (
  args.scenes ??
  "waystone,price-unique,price-rare,price-meme,price-tiers,price-gem,memes,build,ranking,ranking-mods,essences,essences-scroll,essences-search,omens,omens-scroll,omens-search,augments,augments-scroll,augments-search,game-search,game-search-blocks,game-search-tester,mods,bases,gems,gems-supports,campaign,campaign-now,lore,lore-act2,lookup,settings,settings-about,settings-skins,settings-hotkeys,quality,menu,xp,controls,sockets,craft-log"
).split(",");

/** Ligas atuais, do poe.ninja (economia). */
async function currentLeagues(page) {
  const res = await page.request.get(
    "https://poe.ninja/poe2/api/data/index-state",
  );
  const data = await res.json();
  return data.economyLeagues.map((l) => l.name);
}

/** Responde o /proxy/ do main: dados reais do poe.ninja e trade de exemplo. */
async function routeProxy(page) {
  const leagues = await currentLeagues(page);
  // As rotas do addon iriam para o app aberto e gravariam no perfil de verdade.
  await page.route(/\/ext-api\//, (route) =>
    route.fulfill({ status: 404, body: "" }),
  );
  await page.route(/\/proxy\//, async (route) => {
    const url = new URL(route.request().url());
    const target = decodeURIComponent(url.pathname.replace(/^\/proxy\//, ""));
    if (process.env.SHOWCASE_DEBUG) console.info("proxy", target);
    const json = (body) => route.fulfill({ json: body });
    if (target.startsWith("api.exiledexchange2.dev/")) {
      const real = await route.fetch({ url: `https://${target}${url.search}` });
      return route.fulfill({ response: real });
    }
    if (target.endsWith("/api/trade2/data/leagues"))
      return json(leaguesResponse(leagues));
    if (/\/api\/trade2\/data\//.test(target)) return json({ result: [] });
    if (/\/api\/trade2\/search\//.test(target)) return json(searchResponse());
    const fetchIds = target.match(/\/api\/trade2\/fetch\/([^?]+)/);
    if (fetchIds) return json(fetchResponse(fetchIds[1].split(",")));
    return route.fulfill({ status: 404, body: "" });
  });
}

function backgroundFor(scene) {
  if (!args["bg-dir"]) return null;
  for (const ext of ["jpg", "jpeg", "png", "webp"]) {
    const file = path.join(args["bg-dir"], `${scene}.${ext}`);
    if (fs.existsSync(file)) {
      const mime = ext === "png" ? "png" : ext === "webp" ? "webp" : "jpeg";
      return `data:image/${mime};base64,${fs.readFileSync(file).toString("base64")}`;
    }
  }
  return null;
}

const { chromium } = createRequire(import.meta.url)("playwright");
// Proxy de saída (quando houver) para as buscas reais; o localhost do Vite passa direto.
const browser = await chromium.launch(
  process.env.HTTPS_PROXY
    ? {
        proxy: {
          server: process.env.HTTPS_PROXY,
          bypass: "localhost,127.0.0.1",
        },
      }
    : {},
);
try {
  fs.mkdirSync(out, { recursive: true });
  for (const scene of scenes) {
    const page = await browser.newPage({
      viewport: { width: 1920, height: 1080 },
      deviceScaleFactor: 1,
    });
    if (process.env.SHOWCASE_DEBUG) {
      page.on("console", (m) =>
        console.info("console", m.type(), m.text().slice(0, 200)),
      );
      page.on("pageerror", (e) =>
        console.info("pageerror", e.message.slice(0, 300)),
      );
    }
    await routeProxy(page);
    await page.goto(
      `${base}/ext-showcase.html?scene=${scene}&lang=${lang}${skin}`,
    );
    await page.waitForSelector(".showcase");
    await page.waitForTimeout(1500);
    if (["price-rare", "price-meme", "price-tiers"].includes(scene)) {
      // Dispara a busca do trade se o EE2 não buscou sozinho.
      const search = page.locator(".showcase__pricewin button.btn", {
        hasText: /^\s*(Search|Buscar|Pesquisar)\s*$/,
      });
      if (await search.count()) await search.first().click();
    }
    if (
      scene.startsWith("price-") ||
      scene.startsWith("omens") ||
      scene.startsWith("augments")
    ) {
      await page.waitForTimeout(4000);
    }
    if (scene.startsWith("game-search")) {
      // Abre a busca de botas no montador e salva de novo, como o jogador faria.
      await page
        .locator(".ext-sgs__list button", { hasText: "Editar" })
        .first()
        .click();
      await page.waitForTimeout(300);
      await page
        .locator(".ext-sb .ext-sr button", { hasText: /^\s*Salvar\s*$/ })
        .click();
      const way = page.locator(".ext-gs__block--waystone input[type=checkbox]");
      for (const i of [0, 1, 2]) await way.nth(i).check();
      const vendor = page.locator(
        ".ext-gs__block--vendor input[type=checkbox]",
      );
      for (const i of [0, 1, 4]) await vendor.nth(i).check();
      if (scene === "game-search") {
        await page.evaluate(() => {
          const box =
            document.querySelector(".showcase .ext-frame > :first-child") ??
            document.querySelector(".showcase > *");
          if (box) box.scrollTop = 0;
        });
      }
      if (scene === "game-search-tester") {
        await page
          .locator(".ext-sb .ext-sr button", { hasText: "Testar" })
          .click();
        await page.locator(".ext-st textarea").fill(SAMPLE_BOOTS);
        await page.waitForTimeout(800);
        await page.evaluate(() => {
          const box =
            document.querySelector(".showcase .ext-frame > :first-child") ??
            document.querySelector(".showcase > *");
          const tester = /** @type {HTMLElement | null} */ (
            document.querySelector(".ext-st")
          );
          if (box && tester) {
            box.scrollTop = tester.offsetTop - 380;
          }
        });
      }
      if (scene === "game-search-blocks") {
        await page.evaluate(() => {
          const box =
            document.querySelector(".showcase .ext-frame > :first-child") ??
            document.querySelector(".showcase > *");
          const way = /** @type {HTMLElement | null} */ (
            document.querySelector(".ext-gs__block--waystone")
          );
          if (box && way) box.scrollTop = way.offsetTop - 20;
        });
      }
      await page.waitForTimeout(500);
    } else if (scene.endsWith("-search")) {
      // Aplica a primeira busca salva, como o jogador faria.
      await page.locator(".ext-gsearch__apply").first().click();
      await page.waitForTimeout(1500);
    }
    if (scene === "ranking-mods") {
      // Abre os mods dos dois primeiros únicos do ranking.
      await page.waitForSelector(".ext-ur__toggle");
      for (const b of (await page.locator(".ext-ur__toggle").all()).slice(
        0,
        2,
      )) {
        await b.click();
      }
    }
    if (scene === "lookup") {
      // Espera o índice montar e desce uma linha com a seta.
      await page.waitForSelector(".ext-look__row");
      await page.keyboard.press("ArrowDown");
    }
    if (scene === "mods") {
      // Abre os grupos que o item tem, como o jogador faria.
      await page.waitForTimeout(800);
      for (const g of await page
        .locator(".ext-mods__group--item summary")
        .all()) {
        await g.click();
      }
    }
    if (scene === "settings-about") {
      // Mostra o fim da página do addon: aviso e fontes.
      await page.waitForTimeout(800);
      await page.evaluate(() => {
        const body = document.querySelector(".showcase__settings-body");
        if (body) body.scrollTop = body.scrollHeight;
      });
    }
    if (scene.endsWith("-scroll")) {
      // Mostra o guia rolado até o meio, com o cabeçalho fixo.
      await page.evaluate(() => {
        const box =
          document.querySelector(".showcase .ext-frame > :first-child") ??
          document.querySelector(".showcase > *");
        if (box) box.scrollTop = box.scrollHeight * 0.55;
      });
      // Os ícones carregam sob demanda ao aparecer.
      await page.waitForTimeout(2500);
    }
    const bg = backgroundFor(scene);
    if (bg) {
      await page.evaluate((url) => {
        document
          .querySelector(".showcase")
          ?.setAttribute("style", `--showcase-bg: url("${url}")`);
      }, bg);
    }
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    const file = path.join(out, `${scene}-${lang}.png`);
    await page.screenshot({
      path: file,
      clip: { x: 0, y: 0, width: 1920, height: 1080 },
    });
    console.info(file);
    await page.close();
  }
} finally {
  await browser.close();
}
