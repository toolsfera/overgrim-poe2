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
    if (!ninja.xchgRate.value) return undefined;
    return ninja.findPriceByQuery({ ns: "ITEM", name })?.primaryValue;
  }

  const slotName = (slot: string) =>
    t(`crafting.augments.slot.${slot.replace(/ /g, "_")}`);

  /** A peça escolhida: sobra a coluna do grupo dela e só o que encaixa nela. */
  const slot = ref("");
  const groups = computed(() =>
    AUGMENT_GROUP_IDS.filter(
      (g) => !slot.value || AUGMENT_GROUP_SLOTS[g].includes(slot.value),
    ),
  );
  const slotGroups = computed(() =>
    AUGMENT_GROUP_IDS.map((g) => ({
      label: t(`crafting.augments.group.${g}`),
      slots: AUGMENT_GROUP_SLOTS[g].map((id) => ({
        id,
        label: slotName(id),
      })),
    })),
  );

  /** "Tarja, Broquel" ou "Escudos" quando são os quatro. */
  function slotLabel(slots: string[]) {
    const shields = SHIELD_SLOTS.every((s) => slots.includes(s));
    const rest = shields
      ? slots.filter((s) => !SHIELD_SLOTS.includes(s))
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
    if (line.slots.length) return slotLabel(line.slots);
    if (cell.length === 1) return "";
    const rest = genericSlots(group, cell);
    return rest ? slotLabel(rest) : t("crafting.augments.others");
  }

  /** Runas comuns pela família no idioma do jogo, depois pela versão. */
  function sortRunes(list: Augment[]) {
    const key = (a: Augment) => {
      const { family, tier } = runeTier(a.name);
      return { family: localItemName(family), tier };
    };
    return list
      .map((a) => ({ a, k: key(a) }))
      .sort(
        (x, y) =>
          x.k.family.localeCompare(y.k.family, locale.value) ||
          x.k.tier - y.k.tier,
      )
      .map((x) => x.a);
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
        rows: list.flatMap((a) => {
          const full = augmentCells(a);
          const raw = { ...full };
          if (slot.value)
            for (const g of groups.value)
              raw[g] = augmentCellForSlot(raw[g], slot.value);
          if (slot.value && !groups.value.some((g) => raw[g].length)) return [];
          const parts: string[] = [a.name, title];
          const view = (from: typeof full) =>
            Object.fromEntries(
              AUGMENT_GROUP_IDS.map((g) => [
                g,
                from[g].map((line) => {
                  const shown = {
                    where: where(g, line, from[g]),
                    lines: translateStatLines(line.lines),
                    bonded: translateStatLines(line.bonded),
                  };
                  parts.push(
                    shown.where,
                    ...shown.lines.map((l) => l.text),
                    ...shown.bonded.map((l) => l.text),
                    ...line.lines,
                  );
                  return shown;
                }),
              ]),
            );
          const cells = view(raw);
          const name = localItemName(a.name);
          const tags = [
            a.level > 0 ? t("crafting.augments.level", [a.level]) : "",
            a.limit === 1 && id === "soulCore"
              ? t("crafting.augments.one_per_item")
              : "",
          ]
            .filter(Boolean)
            .join(", ");
          const row = {
            id: a.name,
            name,
            tags,
            icon: itemIcon(a.name),
            cells,
            // Sem peça escolhida é a mesma coisa: não refaz a conta.
            all: slot.value ? view(full) : cells,
            value: divines(a.name),
            haystack: searchHaystack([name, ...parts]),
          };
          return [row];
        }),
      };
    });
  });

  const query = toRef(guideQueries, "augments");
  const total = computed(() =>
    allSections.value.reduce((n, s) => n + s.rows.length, 0),
  );
  const sections = computed(() => {
    const terms = searchTerms(query.value);
    return allSections.value
      .map((s) => ({
        ...s,
        rows: s.rows.filter((r) => matchesSearch(r.haystack, terms)),
      }))
      .filter((s) => s.rows.length);
  });
  const { sort, sorted, sortBy, ariaSort } = useSort(
    computed(() => sections.value.flatMap((s) => s.rows)),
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
    sections.value.reduce((n, s) => n + s.rows.length, 0),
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
