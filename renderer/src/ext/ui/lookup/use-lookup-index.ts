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

  for (const unique of catalog.known) {
    const label = catalog.localName.get(unique.name) ?? unique.name;
    const mods = uniqueMods.get(unique.name);
    entries.push({
      kind: "unique",
      id: unique.name,
      label,
      detail: localBaseName(unique.bases[0] ?? ""),
      names: [label, unique.name],
      text: mods
        ? [...mods.implicits, ...mods.mods].map((implicit) => implicit.text)
        : [],
      icon: catalog.icon.get(unique.name),
      lines: () =>
        mods
          ? local(
              [...mods.implicits, ...mods.mods].map(
                (implicit) => implicit.text,
              ),
            )
          : [],
    });
  }

  for (const gem of gems) {
    if (!isKnownGem(gem.name)) {
      continue;
    }

    const label = localGemName(gem.name);
    entries.push({
      kind: "gem",
      id: gem.name,
      label,
      detail: gem.tags.map(tagName).join(", "),
      names: [
        label,
        gem.name,
        gemToCut(gem.name),
        localGemName(gemToCut(gem.name)),
      ],
      text: [gem.type, ...gem.tags, ...gem.weapons],
      icon: gemIcon(gem.name) ?? genericGemIcon(gem.support),
      genericIcon: !gemIcon(gem.name),
      lines: () => {
        const text = localGemDescription(gem.name) ?? gem.description;
        return text ? [text] : [];
      },
    });
  }

  for (const base of bases) {
    if (isRunicVariant(base.name)) {
      continue;
    }

    entries.push({
      kind: "base",
      id: base.name,
      ...item(base.name),
      detail: className(base.type),
      text: base.implicits,
      group: base.type,
      lines: () => local(base.implicits),
    });
  }

  for (const essence of essences) {
    entries.push({
      kind: "essence",
      id: essence.name,
      ...item(essence.name),
      detail: "",
      text: [...new Set(essence.effects.map((effect) => effect.text))],
      lines: () => [...new Set(essence.effects.map(essenceEffectText))],
    });
  }

  for (const omen of omens) {
    entries.push({
      kind: "omen",
      id: omen.name,
      ...item(omen.name),
      detail: "",
      text: omen.text ? [omen.text] : [],
      lines: () => [omenEffect(omen, omenTexts, gameLocale()).text],
    });
  }

  for (const augment of augments) {
    entries.push({
      kind: "augment",
      id: augment.name,
      ...item(augment.name),
      detail: "",
      text: augment.slots.flatMap((slot) => slot.lines),
      lines: () =>
        augment.slots.map(
          (slot) => `${slotName(slot.slot)}: ${local(slot.lines).join(" / ")}`,
        ),
    });
  }

  const rewardText = new Map<string, string[]>();

  for (const reward of campaign.rewards) {
    rewardText.set(reward.area, [
      ...(rewardText.get(reward.area) ?? []),
      reward.quest,
      ...reward.stats,
      ...reward.options.flat(),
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

  const icons = new Map(
    entries.map((entry) => [`${entry.kind}:${entry.id}`, entry]),
  );
  // Quem joga em português procura pelo texto que vê no jogo: ele entra junto com o inglês.
  const searchable = entries.map((entry) => ({
    ...entry,
    text: [...entry.text, ...entry.lines()],
  }));
  return indexEntries(searchable).map((entry) => {
    const source = icons.get(`${entry.kind}:${entry.id}`);
    return {
      ...entry,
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
