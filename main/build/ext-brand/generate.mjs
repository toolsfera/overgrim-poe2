// @ts-check
/**
 * [ext] Gera a arte própria do addon (ícones do app e imagens do instalador NSIS).
 * Arte original: nada de assets da GGG. Fontes: icon-full.png e icon-small.png (o
 * mesmo capuz, mais claro e sem borda, para 32 px ou menos). O ícone é o mesmo em todas as skins.
 *
 * Uso (Playwright com Chromium, ou `playwright-core` com o Edge instalado):
 *   node main/build/ext-brand/generate.mjs
 *
 * Saídas (binários versionados; rode de novo ao mudar a arte):
 *   main/build/icons/*            ícones do electron-builder e do modo dev
 *   renderer/public/icon.{png,ico} ícones da bandeja/janela no app empacotado
 *   main/build/ext-brand/installer-{sidebar,header}.bmp
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../../..");
// Embutida: uma página sem endereço não carrega file://.
const fontUrl = `data:font/ttf;base64,${fs
  .readFileSync(path.join(root, "renderer/src/assets/font/Fontin-SmallCaps-Hinted.ttf"))
  .toString("base64")}`;

const C = {
  bg: "#0c0708",
  panel: "#24090c",
  red: "#a8191d",
  redHi: "#f0383a",
  ink: "#efe2df",
};

const sources = Object.fromEntries(
  ["full", "small"].map((v) => [
    v,
    `data:image/png;base64,${fs.readFileSync(path.join(here, `icon-${v}.png`)).toString("base64")}`,
  ]),
);

/** O ícone do app, na versão inteira ou na dos tamanhos pequenos. */
function emblem(/** @type {"full" | "small"} */ variant) {
  return `<img src="${sources[variant]}" style="display:block;width:100%;height:100%" alt="">`;
}

const fontFace = `@font-face { font-family: "BrandFont"; src: url("${fontUrl}"); }`;

function sidebarHtml() {
  return `<style>${fontFace}
  body { margin:0; width:164px; height:314px; overflow:hidden;
    background: linear-gradient(180deg, ${C.panel} 0%, ${C.bg} 70%) !important; font-family: "BrandFont", serif; }
  .frame { position:absolute; inset:6px; border:1px solid ${C.red}; }
  .frame::after { content:""; position:absolute; inset:3px; border:1px solid rgba(240,56,58,.22); }
  .emblem { position:absolute; left:34px; top:44px; width:96px; height:96px; }
  .name { position:absolute; top:156px; width:100%; text-align:center; color:${C.ink};
    font-size:26px; letter-spacing:1px; }
  .sub { position:absolute; top:190px; width:100%; text-align:center; color:${C.red};
    font-size:11px; letter-spacing:2px; }
  .rule { position:absolute; top:216px; left:30px; right:30px; height:1px; background:${C.red}; }
  .rule::after { content:""; position:absolute; left:50%; top:-4px; width:8px; height:8px;
    background:${C.redHi}; transform:translateX(-50%) rotate(45deg); }
  </style>
  <div class="frame"></div>
  <div class="emblem">${emblem("full")}</div>
  <div class="name">Overgrim</div><div class="sub">PATH OF EXILE 2</div><div class="rule"></div>`;
}

function headerHtml() {
  return `<style>${fontFace}
  body { margin:0; width:150px; height:57px; overflow:hidden; background:${C.bg} !important;
    font-family: "BrandFont", serif; }
  .line { position:absolute; left:0; right:0; bottom:0; height:2px; background:${C.red}; }
  .emblem { position:absolute; left:8px; top:7px; width:42px; height:42px; }
  .name { position:absolute; left:58px; top:10px; color:${C.ink}; font-size:20px; }
  .sub { position:absolute; left:59px; top:33px; color:${C.red}; font-size:8px; letter-spacing:1px; }
  </style>
  <div class="emblem">${emblem("small")}</div>
  <div class="name">Overgrim</div><div class="sub">PATH OF EXILE 2</div><div class="line"></div>`;
}

/** PNG RGBA de um HTML numa área exata, com fundo transparente. */
async function render(browser, html, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await page.setContent(`<!doctype html><html><body style="margin:0;background:transparent">${html}</body></html>`);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((img) => img.decode()));
  });
  const png = await page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width, height } });
  await page.close();
  return png;
}

/** Pixels RGBA crus de um PNG (decodificados pelo próprio Chromium). */
async function decodePng(browser, png) {
  const page = await browser.newPage();
  const data = await page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const canvas = new OffscreenCanvas(img.width, img.height);
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0);
    return { w: img.width, h: img.height, px: Array.from(ctx.getImageData(0, 0, img.width, img.height).data) };
  }, png.toString("base64"));
  await page.close();
  return { w: data.w, h: data.h, px: Uint8Array.from(data.px) };
}

/** BMP 24 bits (formato exigido pelo NSIS), de baixo para cima. */
function toBmp24({ w, h, px }) {
  const rowSize = Math.ceil((w * 3) / 4) * 4;
  const size = 54 + rowSize * h;
  const buf = Buffer.alloc(size);
  buf.write("BM", 0, "ascii");
  buf.writeUInt32LE(size, 2);
  buf.writeUInt32LE(54, 10);
  buf.writeUInt32LE(40, 14);
  buf.writeInt32LE(w, 18);
  buf.writeInt32LE(h, 22);
  buf.writeUInt16LE(1, 26);
  buf.writeUInt16LE(24, 28);
  buf.writeUInt32LE(rowSize * h, 34);
  for (let y = 0; y < h; y++) {
    const row = 54 + (h - 1 - y) * rowSize;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      buf[row + x * 3] = px[i + 2];
      buf[row + x * 3 + 1] = px[i + 1];
      buf[row + x * 3 + 2] = px[i];
    }
  }
  return buf;
}

/** Entrada DIB 32 bits de ICO (tamanhos pequenos, compatível com NSIS). */
function toIcoDib({ w, h, px }) {
  const maskRow = Math.ceil(w / 32) * 4;
  const buf = Buffer.alloc(40 + w * h * 4 + maskRow * h);
  buf.writeUInt32LE(40, 0);
  buf.writeInt32LE(w, 4);
  buf.writeInt32LE(h * 2, 8);
  buf.writeUInt16LE(1, 12);
  buf.writeUInt16LE(32, 14);
  buf.writeUInt32LE(w * h * 4, 20);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const o = 40 + ((h - 1 - y) * w + x) * 4;
      buf[o] = px[i + 2];
      buf[o + 1] = px[i + 1];
      buf[o + 2] = px[i];
      buf[o + 3] = px[i + 3];
    }
  }
  return buf;
}

/** ICO com DIB até 64 px e PNG a partir de 128 px (layout padrão do Windows). */
function toIco(entries) {
  const header = Buffer.alloc(6 + entries.length * 16);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(entries.length, 4);
  let offset = header.length;
  entries.forEach(({ size, data }, n) => {
    const e = 6 + n * 16;
    header[e] = size >= 256 ? 0 : size;
    header[e + 1] = size >= 256 ? 0 : size;
    header.writeUInt16LE(1, e + 4);
    header.writeUInt16LE(32, e + 6);
    header.writeUInt32LE(data.length, e + 8);
    header.writeUInt32LE(offset, e + 12);
    offset += data.length;
  });
  return Buffer.concat([header, ...entries.map((e) => e.data)]);
}

/** ICNS só com entradas PNG (macOS 10.7+). */
function toIcns(entries) {
  const chunks = entries.map(({ type, data }) => {
    const head = Buffer.alloc(8);
    head.write(type, 0, "ascii");
    head.writeUInt32BE(data.length + 8, 4);
    return Buffer.concat([head, data]);
  });
  const head = Buffer.alloc(8);
  head.write("icns", 0, "ascii");
  head.writeUInt32BE(8 + chunks.reduce((n, c) => n + c.length, 0), 4);
  return Buffer.concat([head, ...chunks]);
}

function write(rel, data) {
  const file = path.join(root, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, data);
  console.info(`${rel} (${data.length} bytes)`);
}

const require = createRequire(import.meta.url);
async function launch() {
  try {
    return await require("playwright").chromium.launch();
  } catch {
    return await require("playwright-core").chromium.launch({ channel: "msedge" });
  }
}
const browser = await launch();
try {
  const icon = async (size) =>
    render(browser, `<div style="width:${size}px;height:${size}px">${emblem(size <= 32 ? "small" : "full")}</div>`, size, size);

  const png = {};
  for (const size of [16, 24, 32, 48, 64, 78, 128, 256, 512, 1024]) png[size] = await icon(size);

  for (const size of [16, 24, 32, 48, 64, 128, 256, 512, 1024]) {
    write(`main/build/icons/${size}x${size}.png`, png[size]);
  }
  const ico = toIco(
    await Promise.all(
      [16, 24, 32, 48, 64, 128, 256].map(async (size) => ({
        size,
        data: size <= 64 ? toIcoDib(await decodePng(browser, png[size])) : png[size],
      })),
    ),
  );
  const icns = toIcns([
    { type: "ic07", data: png[128] },
    { type: "ic08", data: png[256] },
    { type: "ic09", data: png[512] },
    { type: "ic10", data: png[1024] },
    { type: "ic11", data: png[32] },
    { type: "ic12", data: png[64] },
    { type: "ic13", data: png[256] },
    { type: "ic14", data: png[512] },
  ]);
  for (const dir of ["main/build/icons", "renderer/public"]) {
    write(`${dir}/icon.png`, png[78]);
    write(`${dir}/icon.ico`, ico);
  }
  write("main/build/icons/icon.icns", icns);

  const sidebar = await decodePng(browser, await render(browser, sidebarHtml(), 164, 314));
  write("main/build/ext-brand/installer-sidebar.bmp", toBmp24(sidebar));
  const header = await decodePng(browser, await render(browser, headerHtml(), 150, 57));
  write("main/build/ext-brand/installer-header.bmp", toBmp24(header));
  console.info("OK");
} finally {
  await browser.close();
}
