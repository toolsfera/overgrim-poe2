// @ts-check
/** O que os geradores de passivas dividem: baixar do RePoE, limpar o texto e escrever a figura. */

const SITE = "https://repoe-fork.github.io/poe2";
export const LANGS = /** @type {const} */ ({ en: "", pt: "Portuguese/" });

/** @returns {Promise<any>} */
export async function repoe(
  /** @type {string} */ lang,
  /** @type {string} */ file,
) {
  const url = `${SITE}/${lang}${file}.min.json`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response.json();
}

/** "[SinisterJewelSockets|Sinister] [Jewel] Socket" vira "Sinister Jewel Socket". */
export const plain = (/** @type {string} */ text) =>
  text.replace(/\[(?:[^\]|]*\|)?([^\]]*)\]/g, "$1").trim();

const ICONS = "Art/2DArt/SkillIcons/passives/";
/** "Lich/LichUnholyMight": o app completa com o endereço (ui/passive-icon.ts). */
export const iconPath = (/** @type {string} */ icon) =>
  icon.startsWith(ICONS) && icon.endsWith(".dds")
    ? icon.slice(ICONS.length, -".dds".length)
    : "";
