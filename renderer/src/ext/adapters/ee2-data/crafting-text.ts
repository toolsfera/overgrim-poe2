import { cleanEffect } from "./clean-text";
import { AppConfig } from "@/web/Config";
import { extraIcon } from "../ext-data/item-icons";
import { ITEM_BY_REF, STAT_BY_REF_V2, STATS_ITERATOR } from "@/assets/data";
import type { Stat, StatOrGroup } from "@/assets/data/interfaces";
import {
  fillStatTemplate,
  type EssenceEffect,
} from "../../core/crafting/essences";
import {
  englishStatRef,
  fillValues,
  statRefVariants,
} from "../../core/crafting/augments";

const templates = new Map<number, string | undefined>();

/** Texto do stat no idioma dos dados do EE2 ("# de vida máxima"), pelo id de trade. */
export function statTemplate(hash: number): string | undefined {
  if (templates.has(hash)) {
    return templates.get(hash);
  }

  const id = `.stat_${hash}"`;
  let found: string | undefined;

  for (const line of STATS_ITERATOR(id) as Generator<StatOrGroup>) {
    const stats: Stat[] = "stats" in line ? line.stats : [line];
    const stat = stats.find((stat) =>
      Object.values(stat.trade.ids).some((ids) =>
        ids.some((t) => t.endsWith(`.stat_${hash}`)),
      ),
    );
    const matcher = stat?.matchers.find(
      (matcher) => !matcher.negate && matcher.value === undefined,
    );

    if (matcher) {
      found = cleanEffect(matcher.string);
      break;
    }
  }

  templates.set(hash, found);
  return found;
}

/** O efeito da essência no idioma dos dados; o texto em inglês do PoB se faltar algo. */
export function essenceEffectText(effect: EssenceEffect): string {
  if (!effect.stats.length) {
    return effect.text;
  }

  const lines: string[] = [];

  for (const stat of effect.stats) {
    const template = statTemplate(stat.hash);
    const line = template ? fillStatTemplate(template, stat) : undefined;

    if (!line) {
      return effect.text;
    }

    lines.push(line);
  }

  return lines.join(" / ");
}

/** Nome de um item (essência, presságio, moeda) no idioma dos dados do EE2. */
export function localItemName(name: string): string {
  return ITEM_BY_REF("ITEM", name)?.[0]?.name ?? name;
}

/** Ícone do item no CDN do jogo, como o EE2 já usa; só endereços https. */
export function itemIcon(name: string): string | undefined {
  const icon = ITEM_BY_REF("ITEM", name)?.[0]?.icon;
  return icon?.startsWith("https://") ? icon : extraIcon("ITEM", name);
}

/** Ícone de um único, pelo nome em inglês. */
export function uniqueIcon(name: string): string | undefined {
  const icon = ITEM_BY_REF("UNIQUE", name)?.[0]?.icon;
  return icon?.startsWith("https://") ? icon : undefined;
}

const lineCache = new Map<string, string | undefined>();

/**
 * Uma linha de stat em inglês ("+80 to maximum Life") no idioma dos dados do
 * EE2, achada pela referência em inglês que o EE2 guarda. Undefined se o stat
 * não estiver lá ou os números não baterem; quem chama mostra o inglês.
 */
export function translateStatLine(line: string): string | undefined {
  if (lineCache.has(line)) {
    return lineCache.get(line);
  }

  const { ref, values, plus } = englishStatRef(line);
  let found: string | undefined;

  for (const variant of statRefVariants(ref)) {
    const entry = STAT_BY_REF_V2(variant.ref);

    if (!entry) {
      continue;
    }

    const stats: Stat[] = "stats" in entry ? entry.stats : [entry];
    const stat = stats.find((stat) => stat.ref === variant.ref);

    if (!stat) {
      continue;
    }

    for (const matcher of stat.matchers) {
      if (Boolean(matcher.negate) !== variant.negate) {
        continue;
      }

      if (matcher.value !== undefined) {
        // Texto fixo para um valor ("custos convertidos" quando é 100%).
        if (values.length === 1 && Number(values[0]) === matcher.value) {
          found = matcher.string.includes("#") ? undefined : matcher.string;
        }
      } else {
        found = fillValues(matcher.string, values, plus);
      }

      if (found) {
        break;
      }
    }

    if (found) {
      break;
    }
  }

  lineCache.set(line, found);
  return found;
}

/**
 * Linhas de um efeito no idioma do EE2. O PoB quebra alguns stats em duas
 * linhas; se uma linha sozinha não acha tradução, tenta juntar com a seguinte.
 */
export function translateStatLines(
  lines: string[],
): Array<{ text: string; translated: boolean }> {
  const out: Array<{ text: string; translated: boolean }> = [];

  for (let i = 0; i < lines.length; i++) {
    const single = translateStatLine(lines[i]);

    if (single) {
      out.push({ text: single, translated: true });
      continue;
    }

    const next = lines[i + 1];
    const joined =
      next !== undefined
        ? (translateStatLine(`${lines[i]}\n${next}`) ??
          translateStatLine(`${lines[i]} ${next}`))
        : undefined;

    if (joined) {
      out.push({ text: joined, translated: true });
      i++;
    } else {
      out.push({ text: lines[i], translated: false });
    }
  }

  return out;
}

const tierCache = new Map<string, { text: string; translated: boolean }>();

/** Pontos de missão não são um stat: o EE2 não tem a tradução. O texto é o do jogo. */
function questPointsText(text: string): string | undefined {
  const points = /^\+(\d+) Weapon Set Passive Skill Points$/.exec(text)?.[1];
  return points && AppConfig().language === "pt"
    ? `+${points} pontos de habilidades passivas de conjunto de armas`
    : undefined;
}

/**
 * Texto de um tier do PoB ("+(5-8) to Strength", às vezes em várias linhas) no
 * idioma do EE2, com as faixas como estão. Sem tradução, o inglês marcado.
 */
export function tierModText(text: string): {
  text: string;
  translated: boolean;
} {
  const cached = tierCache.get(text);

  if (cached) {
    return cached;
  }

  const points = questPointsText(text);

  if (points) {
    return { text: points, translated: true };
  }

  const lines = translateStatLines(text.split(/\n| \/ /));
  const result = {
    text: lines.map((line) => line.text.trim()).join(" / "),
    translated: lines.every((line) => line.translated),
  };
  tierCache.set(text, result);
  return result;
}
