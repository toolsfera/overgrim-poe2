import { computed, reactive, type Ref } from "vue";
import {
  buildSearch,
  statFragment,
  type SearchMode,
} from "../../core/search/game-search";
import type { SearchBlocks } from "../../core/search/search-blocks";
import { statLine } from "../../adapters/ee2-data/search-text";

const VENDOR_GROUPS: Record<string, string[]> = {
  survive: ["life", "es", "mana", "spirit"],
  resistances: ["fireRes", "coldRes", "lightningRes", "chaosRes", "allRes"],
  damage: ["physical", "spellDamage", "attackSpeed", "castSpeed"],
  levels: ["spellLevels", "projectileLevels", "meleeLevels", "minionLevels"],
  other: ["movement", "rarity"],
};

/** O vendedor e o baú: os mods marcados e o texto da busca. */
export function useVendorSearch(blocks: Ref<SearchBlocks | null>) {
  const vendor = reactive({
    mode: "all" as SearchMode,
    rows: {} as Record<string, { on: boolean; min: number }>,
  });

  const vendorRows = computed(() => {
    const list = (blocks.value?.vendor ?? []).map((v) => ({
      id: v.id,
      line: statLine(v.ref),
    }));
    const texts = list.flatMap((r) =>
      r.line ? [r.line.text, ...r.line.negatives] : [],
    );
    return list.map((r) => {
      const text = r.line?.text ?? "";
      return {
        id: r.id,
        line: r.line,
        label: text.replace(/#/g, "X"),
        percent: text.includes("#%"),
        others: texts.filter((x) => x !== text),
      };
    });
  });

  /** Os mods pelo que fazem pela pessoa; o que os dados trouxerem de novo cai em "Outros". */
  const vendorGroups = computed(() => {
    const known = Object.values(VENDOR_GROUPS).flat();
    return Object.entries(VENDOR_GROUPS)
      .map(([id, ids]) => ({
        id,
        rows: vendorRows.value.filter(
          (row) =>
            ids.includes(row.id) || (id === "other" && !known.includes(row.id)),
        ),
      }))
      .filter((group) => group.rows.length);
  });

  const vendorSearch = computed(() =>
    buildSearch({
      mode: vendor.mode,
      include: vendorRows.value
        .filter((r) => r.line && vendor.rows[r.id]?.on)
        .map((r) =>
          statFragment(r.line!.text, r.others, vendor.rows[r.id].min || 0),
        ),
    }),
  );

  return { vendor, vendorGroups, vendorSearch };
}
