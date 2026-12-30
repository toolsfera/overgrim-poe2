import { computed, ref, toRef } from "vue";
import { usePoeninja } from "../../adapters/ee2/prices";
import {
  AUGMENT_GROUP_IDS,
  AUGMENT_GROUP_SLOTS,
  SHIELD_SLOTS,
  augmentCellForSlot,
  augmentCells,
  augmentSections,
  genericSlots,
  runeTier,
  type Augment,
  type AugmentCellLine,
  type AugmentGroupId,
  type AugmentSectionId,
} from "../../core/crafting/augments";
import {
  matchesSearch,
  searchHaystack,
  searchTerms,
} from "../../core/crafting/guide-search";
import { loadAugments } from "../../adapters/ext-data/load-crafting-data";
import {
  itemIcon,
  localItemName,
  translateStatLines,
} from "../../adapters/ee2-data/crafting-text";
import { useAsyncState } from "../composables/use-async-state";
import { useSort } from "../composables/sort";
import { useExtI18n } from "../i18n";
import { guideQueries } from "./guide-query-store";

/** Seções com uma linha de explicação ao lado do título. */
const SECTION_HINTS = new Set<AugmentSectionId>([
  "runeSpecial",
  "idol",
  "ancient",
  "bound",
  "legacy",
]);

/** Os dados são fixos: carregam uma vez para todas as janelas. */
const {
  data: augments,
  error,
  status,
  start,
  retry,
} = useAsyncState<Augment[]>(loadAugments, []);

/** As seções do guia, já com peça, busca e ordem aplicadas. */
export function useAugments() {
  const { t, locale } = useExtI18n();
  const ninja = usePoeninja();
  start();
  ninja.queuePricesFetch();

  function divines(name: string): number | undefined {
    // Ler a taxa refaz a tabela quando os preços chegam.
    if (!ninja.xchgRate.value) {
      return undefined;
    }

    return ninja.findPriceByQuery({ ns: "ITEM", name })?.primaryValue;
  }

  const slotName = (slot: string) =>
    t(`crafting.augments.slot.${slot.replace(/ /g, "_")}`);

  /** A peça escolhida: sobra a coluna do grupo dela e só o que encaixa nela. */
  const slot = ref("");
  const groups = computed(() =>
    AUGMENT_GROUP_IDS.filter(
      (group) => !slot.value || AUGMENT_GROUP_SLOTS[group].includes(slot.value),
    ),
  );
  const slotGroups = computed(() =>
    AUGMENT_GROUP_IDS.map((group) => ({
      label: t(`crafting.augments.group.${group}`),
      slots: AUGMENT_GROUP_SLOTS[group].map((id) => ({
        id,
        label: slotName(id),
      })),
    })),
  );

  /** "Tarja, Broquel" ou "Escudos" quando são os quatro. */
  function slotLabel(slots: string[]) {
    const shields = SHIELD_SLOTS.every((section) => slots.includes(section));
    const rest = shields
      ? slots.filter((section) => !SHIELD_SLOTS.includes(section))
      : slots;
    return [
      ...(shields ? [t("crafting.augments.shields")] : []),
      ...rest.map(slotName),
    ].join(", ");
  }

  /**
   * Rótulo da linha. A genérica só leva rótulo se a célula tem outras linhas:
   * as peças que sobram ("Cetro") ou "Demais" nas armas de ataque.
   */
  function where(
    group: AugmentGroupId,
    line: AugmentCellLine,
    cell: AugmentCellLine[],
  ) {
    if (line.slots.length) {
      return slotLabel(line.slots);
    }

    if (cell.length === 1) {
      return "";
    }

    const rest = genericSlots(group, cell);
    return rest ? slotLabel(rest) : t("crafting.augments.others");
  }

  /** Runas comuns pela família no idioma do jogo, depois pela versão. */
  function sortRunes(list: Augment[]) {
    const key = (augment: Augment) => {
      const { family, tier } = runeTier(augment.name);
      return { family: localItemName(family), tier };
    };
    return list
      .map((augment) => ({ a: augment, k: key(augment) }))
      .sort(
        (left, right) =>
          left.k.family.localeCompare(right.k.family, locale.value) ||
          left.k.tier - right.k.tier,
      )
      .map((entry) => entry.a);
  }

  const allSections = computed(() => {
    return augmentSections(augments.value).map(({ id, augments: found }) => {
      const list = id === "rune" ? sortRunes(found) : found;
      const title = t(`crafting.augments.section.${id}`);
      return {
        id,
        title,
        hint: SECTION_HINTS.has(id)
          ? t(`crafting.augments.section_hint.${id}`)
          : "",
        rows: list.flatMap((augment) => {
          const full = augmentCells(augment);
          const raw = { ...full };

          if (slot.value) {
            for (const group of groups.value) {
              raw[group] = augmentCellForSlot(raw[group], slot.value);
            }
          }

          if (slot.value && !groups.value.some((group) => raw[group].length)) {
            return [];
          }

          const parts: string[] = [augment.name, title];
          const view = (from: typeof full) =>
            Object.fromEntries(
              AUGMENT_GROUP_IDS.map((group) => [
                group,
                from[group].map((line) => {
                  const shown = {
                    where: where(group, line, from[group]),
                    lines: translateStatLines(line.lines),
                    bonded: translateStatLines(line.bonded),
                  };
                  parts.push(
                    shown.where,
                    ...shown.lines.map((line) => line.text),
                    ...shown.bonded.map((line) => line.text),
                    ...line.lines,
                  );
                  return shown;
                }),
              ]),
            );
          const cells = view(raw);
          const name = localItemName(augment.name);
          const tags = [
            augment.level > 0
              ? t("crafting.augments.level", [augment.level])
              : "",
            augment.limit === 1 && id === "soulCore"
              ? t("crafting.augments.one_per_item")
              : "",
          ]
            .filter(Boolean)
            .join(", ");
          const row = {
            id: augment.name,
            name,
            tags,
            icon: itemIcon(augment.name),
            cells,
            // Sem peça escolhida é a mesma coisa: não refaz a conta.
            all: slot.value ? view(full) : cells,
            value: divines(augment.name),
            haystack: searchHaystack([name, ...parts]),
          };
          return [row];
        }),
      };
    });
  });

  const query = toRef(guideQueries, "augments");
  const total = computed(() =>
    allSections.value.reduce(
      (total, section) => total + section.rows.length,
      0,
    ),
  );
  const sections = computed(() => {
    const terms = searchTerms(query.value);
    return allSections.value
      .map((section) => ({
        ...section,
        rows: section.rows.filter((row) => matchesSearch(row.haystack, terms)),
      }))
      .filter((section) => section.rows.length);
  });
  const { sort, sorted, sortBy, ariaSort } = useSort(
    computed(() => sections.value.flatMap((section) => section.rows)),
    {
      name: { value: (row) => row.name },
      price: { value: (row) => row.value, first: "desc" },
    },
    { key: "", direction: "asc" },
  );
  /** Ordenada, a tabela junta tudo numa lista só; sem ordem escolhida, volta aos grupos. */
  const ordered = computed(() =>
    sort.key
      ? [
          {
            ...sections.value[0],
            id: "all" as never,
            title: "",
            rows: sorted.value,
          },
        ]
      : sections.value,
  );
  const shown = computed(() =>
    sections.value.reduce((total, section) => total + section.rows.length, 0),
  );

  return {
    error,
    status,
    retry,
    slot,
    slotName,
    slotGroups,
    groups,
    query,
    total,
    sections,
    sort,
    sortBy,
    ariaSort,
    ordered,
    shown,
  };
}

type Augments = ReturnType<typeof useAugments>;
export type AugmentSection = Augments["ordered"]["value"][number];
export type AugmentRow = AugmentSection["rows"][number];
export type AugmentSortKey = Parameters<Augments["sortBy"]>[0];
export type AugmentAriaSort = Augments["ariaSort"];
