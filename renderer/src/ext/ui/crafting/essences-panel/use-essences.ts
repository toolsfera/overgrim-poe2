import { computed, ref, toRef } from "vue";
import {
  matchesSearch,
  searchHaystack,
  searchTerms,
} from "../../../core/crafting/guide-search";
import {
  ESSENCE_GUIDE_GROUPS,
  ESSENCE_GUIDE_GROUP_IDS,
  essenceFamilies,
  essenceGuide,
  guideCellForSlot,
  type Essence,
  type EssenceGuideGroup,
  type EssenceSlot,
} from "../../../core/crafting/essences";
import { loadEssences } from "../../../adapters/ext-data/load-crafting-data";
import {
  itemIcon,
  localItemName,
} from "../../../adapters/ee2-data/crafting-text";
import { useAsyncState } from "../../composables/use-async-state";
import { useExtI18n } from "../../i18n";
import { selectedBuild } from "../../build-checker/selected-build";
import { guideQueries } from "../guide-query-store";
import { useEssenceText } from "./use-essence-text";

/** Os dados das essências são fixos: carregam uma vez para todas as janelas. */
const {
  data: essences,
  error,
  status,
  start,
  retry,
} = useAsyncState<Essence[]>(loadEssences, []);

const GEAR_TO_ESSENCE: Partial<Record<string, EssenceSlot>> = {
  helmet: "helmet",
  body: "body",
  gloves: "gloves",
  boots: "boots",
  amulet: "amulet",
  ring1: "ring",
  ring2: "ring",
  belt: "belt",
  offhand: "shield",
};

/** As linhas do guia, já com a busca e a peça escolhida aplicadas. */
export function useEssences() {
  const { t } = useExtI18n();
  const { slotList, effectText } = useEssenceText();
  start();

  /** A peça escolhida: sobra a coluna do grupo dela e só o que funciona nela. */
  const slot = ref<EssenceSlot | "">("");
  const prioritySlot = computed(() => {
    const analysis = selectedBuild.value;

    if (!analysis?.slots) {
      return null;
    }

    for (const [gearSlot, essenceSlot] of Object.entries(GEAR_TO_ESSENCE)) {
      if (analysis.slots[gearSlot as keyof typeof analysis.slots]) {
        return { gearSlot, essenceSlot: essenceSlot! };
      }
    }

    return null;
  });
  const groups = computed(() =>
    ESSENCE_GUIDE_GROUP_IDS.filter(
      (group) =>
        !slot.value ||
        (ESSENCE_GUIDE_GROUPS[group] as readonly EssenceSlot[]).includes(
          slot.value,
        ),
    ),
  );
  const slotGroups = computed(() =>
    ESSENCE_GUIDE_GROUP_IDS.map((group) => ({
      label: t(`crafting.essences.group.${group}`),
      slots: ESSENCE_GUIDE_GROUPS[group].map((id) => ({
        id,
        label: t(`crafting.essences.slot.${id}`),
      })),
    })),
  );
  const groupHint = (group: EssenceGuideGroup) =>
    slot.value ? slotList([slot.value]) : slotList(ESSENCE_GUIDE_GROUPS[group]);

  const allRows = computed(() =>
    essenceGuide(essenceFamilies(essences.value)).map((row) => {
      // A família pelo nome da versão normal ("Essência de Corpo").
      const familyName = localItemName(row.family.main.name);
      // Busca por nome (no idioma e em inglês), versão, peça e efeito.
      const parts = [
        familyName,
        row.family.main.name,
        localItemName(row.essence.name),
        row.essence.name,
        row.family.special ? "" : t(`crafting.essences.grade.${row.grade}`),
      ];

      for (const group of ESSENCE_GUIDE_GROUP_IDS) {
        for (const line of row.cells[group].lines) {
          parts.push(slotList(line.slots), effectText(line.effects));
        }
      }

      return {
        ...row,
        special: row.family.special,
        familyName,
        icon: itemIcon(row.family.main.name),
        haystack: searchHaystack(parts),
      };
    }),
  );

  /**
   * Linhas que passam na busca. A célula do nome ocupa as linhas da família
   * (rowspan), então primeira linha e altura são refeitas depois do filtro.
   */
  const query = toRef(guideQueries, "essences");
  const rows = computed(() => {
    const terms = searchTerms(query.value);
    const kept = allRows.value
      .filter((row) => matchesSearch(row.haystack, terms))
      .flatMap((row) => {
        const [group] = groups.value;

        if (!slot.value) {
          return [row];
        }

        const cell = guideCellForSlot(row.cells[group], slot.value);
        return cell.lines.length
          ? [{ ...row, cells: { ...row.cells, [group]: cell } }]
          : [];
      });
    return kept.map((row, i) => {
      const family = row.family.main.id;
      const first = i === 0 || kept[i - 1].family.main.id !== family;
      let span = 0;

      if (first) {
        while (kept[i + span]?.family.main.id === family) {
          span++;
        }
      }

      return { ...row, first, span };
    });
  });

  /** Comuns primeiro; as corrompidas numa seção com título. */
  const blocks = computed(() => [
    { key: "regular", rows: rows.value.filter((row) => !row.special) },
    {
      key: "special",
      title: t("crafting.essences.specials"),
      hint: t("crafting.essences.specials_hint"),
      rows: rows.value.filter((row) => row.special),
    },
  ]);

  /** Com a peça escolhida, uma linha por essência e uma coluna por versão. */
  const families = computed(() => {
    const byId = new Map<string, typeof rows.value>();

    for (const row of rows.value) {
      const id = row.family.main.id;
      byId.set(id, [...(byId.get(id) ?? []), row]);
    }

    return [...byId].map(([id, list]) => {
      const [first] = list;
      return {
        id,
        name: first.familyName,
        icon: first.icon,
        special: first.special,
        rows: list,
        side: first.cells[groups.value[0]].lines[0]?.effects[0].gen,
        full: allRows.value.filter((row) => row.family.main.id === id),
      };
    });
  });
  const familyBlocks = computed(() =>
    blocks.value.map((block, i) => ({
      ...block,
      families: families.value.filter((family) => family.special === (i === 1)),
    })),
  );
  type Row = (typeof rows.value)[number];
  /** O que esta versão dá na peça escolhida. */
  const here = (row?: Row) =>
    row?.cells[groups.value[0]].lines
      .map(({ effects }) => effectText(effects))
      .join(", ") ?? "";

  return {
    error,
    status,
    retry,
    slot,
    prioritySlot,
    groups,
    slotGroups,
    groupHint,
    allRows,
    query,
    rows,
    blocks,
    families,
    familyBlocks,
    here,
  };
}

type Essences = ReturnType<typeof useEssences>;
export type EssenceRow = Essences["rows"]["value"][number];
export type EssenceBlock = Essences["blocks"]["value"][number];
export type EssenceFamily = Essences["families"]["value"][number];
export type EssenceFamilyBlock = Essences["familyBlocks"]["value"][number];
