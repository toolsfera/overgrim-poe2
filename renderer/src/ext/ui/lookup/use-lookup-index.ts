import { gameLocale } from "../game-names";
import { ref, shallowRef } from "vue";
import type { Result } from "neverthrow";
import {
  indexEntries,
  type IndexedEntry,
  type LookupEntry,
} from "../../core/lookup/lookup";
import {
  loadAugments,
  loadBases,
  loadCampaign,
  loadEssences,
  loadGems,
  loadOmens,
  loadOmenTranslations,
  loadUniqueMods,
} from "../../adapters/ext-data/load-crafting-data";
import {
  essenceEffectText,
  itemIcon,
  localItemName,
  tierModText,
} from "../../adapters/ee2-data/crafting-text";
import { omenEffect } from "../../core/crafting/omens";
import {
  gemIcon,
  genericGemIcon,
  isKnownGem,
  localGemDescription,
  localGemName,
} from "../../adapters/ee2-data/gem-text";
import {
  localBaseName,
  uniqueCatalog,
} from "../../adapters/ee2-data/known-uniques";
import { gemToCut } from "../../core/reference/gems";
import { isRunicVariant } from "../../core/reference/bases";

export interface LookupRow extends IndexedEntry {
  icon: string | undefined;
  /** Gema sem ícone nos dados do EE2: o ícone é a gema bruta do mesmo tipo. */
  genericIcon?: boolean;
  /** O que a coisa faz, no idioma da tela, pronto para ler na própria busca. */
  lines: () => string[];
}

/** Resultado de um loader que pode faltar sem derrubar a busca toda. */
async function orEmpty<T>(
  load: () => Promise<Result<T, string>>,
  empty: T,
): Promise<T> {
  try {
    return (await load()).unwrapOr(empty);
  } catch {
    return empty;
  }
}

/**
 * Índice da busca geral, montado uma vez com os dados de todos os guias. Um
 * guia que não carregou só fica fora da busca.
 */
let cached: Promise<LookupRow[]> | undefined;

export interface LookupLabels {
  className: (id: string) => string;
  tagName: (tag: string) => string;
  actLabel: (act: number) => string;
  slotName: (slot: string) => string;
}

async function build({
  className,
  tagName,
  actLabel,
  slotName,
}: LookupLabels): Promise<LookupRow[]> {
  const [
    essences,
    omens,
    omenTexts,
    augments,
    bases,
    gems,
    campaign,
    uniqueMods,
  ] = await Promise.all([
    orEmpty(loadEssences, []),
    orEmpty(loadOmens, []),
    orEmpty(loadOmenTranslations, {}),
    orEmpty(loadAugments, []),
    orEmpty(loadBases, []),
    orEmpty(loadGems, []),
    orEmpty(loadCampaign, { areas: [], rewards: [] }),
    orEmpty(loadUniqueMods, new Map()),
  ]);
  const local = (lines: readonly string[]) =>
    lines.map((line) => tierModText(line).text);
  const entries: (LookupEntry &
    Pick<LookupRow, "icon" | "genericIcon" | "lines">)[] = [];
  const item = (name: string) => ({
    label: localItemName(name),
    icon: itemIcon(name),
    names: [localItemName(name), name],
  });

  const catalog = uniqueCatalog();
  for (const u of catalog.known) {
    const label = catalog.localName.get(u.name) ?? u.name;
    const mods = uniqueMods.get(u.name);
    entries.push({
      kind: "unique",
      id: u.name,
      label,
      detail: localBaseName(u.bases[0] ?? ""),
      names: [label, u.name],
      text: mods ? [...mods.implicits, ...mods.mods].map((l) => l.text) : [],
      icon: catalog.icon.get(u.name),
      lines: () =>
        mods ? local([...mods.implicits, ...mods.mods].map((l) => l.text)) : [],
    });
  }
  for (const g of gems) {
    if (!isKnownGem(g.name)) continue;
    const label = localGemName(g.name);
    entries.push({
      kind: "gem",
      id: g.name,
      label,
      detail: g.tags.map(tagName).join(", "),
      names: [label, g.name, gemToCut(g.name), localGemName(gemToCut(g.name))],
      text: [g.type, ...g.tags, ...g.weapons],
      icon: gemIcon(g.name) ?? genericGemIcon(g.support),
      genericIcon: !gemIcon(g.name),
      lines: () => {
        const text = localGemDescription(g.name) ?? g.description;
        return text ? [text] : [];
      },
    });
  }
  for (const b of bases) {
    if (isRunicVariant(b.name)) continue;
    entries.push({
      kind: "base",
      id: b.name,
      ...item(b.name),
      detail: className(b.type),
      text: b.implicits,
      group: b.type,
      lines: () => local(b.implicits),
    });
  }
  for (const e of essences) {
    entries.push({
      kind: "essence",
      id: e.name,
      ...item(e.name),
      detail: "",
      text: [...new Set(e.effects.map((effect) => effect.text))],
      lines: () => [...new Set(e.effects.map(essenceEffectText))],
    });
  }
  for (const o of omens) {
    entries.push({
      kind: "omen",
      id: o.name,
      ...item(o.name),
      detail: "",
      text: o.text ? [o.text] : [],
      lines: () => [omenEffect(o, omenTexts, gameLocale()).text],
    });
  }
  for (const a of augments) {
    entries.push({
      kind: "augment",
      id: a.name,
      ...item(a.name),
      detail: "",
      text: a.slots.flatMap((s) => s.lines),
      lines: () =>
        a.slots.map(
          (s) => `${slotName(s.slot)}: ${local(s.lines).join(" / ")}`,
        ),
    });
  }
  const rewardText = new Map<string, string[]>();
  for (const r of campaign.rewards) {
    rewardText.set(r.area, [
      ...(rewardText.get(r.area) ?? []),
      r.quest,
      ...r.stats,
      ...r.options.flat(),
    ]);
  }
  for (const area of campaign.areas) {
    entries.push({
      kind: "area",
      id: area.name,
      label: area.name,
      detail: actLabel(area.act),
      names: [area.name],
      text: rewardText.get(area.id) ?? [],
      icon: undefined,
      lines: () => local(rewardText.get(area.id) ?? []),
    });
  }

  const icons = new Map(entries.map((e) => [`${e.kind}:${e.id}`, e]));
  // Quem joga em português procura pelo texto que vê no jogo: ele entra junto com o inglês.
  const searchable = entries.map((e) => ({
    ...e,
    text: [...e.text, ...e.lines()],
  }));
  return indexEntries(searchable).map((e) => {
    const source = icons.get(`${e.kind}:${e.id}`);
    return {
      ...e,
      icon: source?.icon,
      genericIcon: source?.genericIcon,
      lines: source?.lines ?? (() => []),
    };
  });
}

export function useLookupIndex(labels: LookupLabels) {
  const rows = shallowRef<LookupRow[]>([]);
  const ready = ref(false);
  cached ??= build(labels);
  cached
    .then((list) => {
      rows.value = list;
      ready.value = true;
    })
    .catch(() => (ready.value = true));
  return { rows, ready };
}
