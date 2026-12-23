<template>
  <div class="ext-theme ext-lf-customize">
    <ExtInput
      v-model="query"
      type="search"
      :placeholder="t('loot_filter_tabs.customize.search')"
      :aria-label="t('loot_filter_tabs.customize.search_hint')"
    />

    <p v-if="loading" class="ext-lf-customize__muted">
      {{ t("loot_filter_tabs.customize.loading") }}
    </p>
    <p v-else-if="!catalog.length" class="ext-lf-customize__muted">
      {{ t("loot_filter_tabs.customize.not_loaded") }}
    </p>
    <p v-else-if="!sections.length" class="ext-lf-customize__muted">
      {{ t("loot_filter_tabs.customize.no_results", { query: query.trim() }) }}
    </p>

    <section v-for="section in sections" :key="section.code" class="ext-lf-sec">
      <button
        type="button"
        class="ext-lf-sec__head"
        :aria-expanded="isOpen(section.code)"
        :title="
          isOpen(section.code)
            ? t('loot_filter_tabs.customize.collapse_section')
            : t('loot_filter_tabs.customize.expand_section')
        "
        @click="toggle(section.code)"
      >
        <ExtIcon
          :name="isOpen(section.code) ? 'chevron-down' : 'chevron-right'"
        />
        <span class="ext-lf-sec__art" aria-hidden="true">
          <img v-for="src in section.art" :key="src" :src="src" alt="" />
        </span>
        <span class="ext-lf-sec__summary">
          <span class="ext-lf-sec__title">{{ sectionTitle(section) }}</span>
          <span v-if="section.examples" class="ext-lf-sec__examples">
            {{
              t("loot_filter_tabs.customize.examples", {
                names: section.examples,
              })
            }}
          </span>
        </span>
        <span class="ext-lf-sec__count">
          {{ t("loot_filter_tabs.customize.tiers", { n: tierCount(section) }) }}
        </span>
      </button>
      <template v-if="isOpen(section.code)">
        <div
          v-for="type in section.types"
          :key="type.type"
          class="ext-list ext-lf-type"
        >
          <TierRow
            v-for="tier in type.tiers"
            :key="tier.key"
            :tier="tier"
            :wanted="wantedBase(tier)"
            :siblings="siblingsOf(section.code, type.type)"
          />
        </div>
      </template>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import {
  localizedBaseName,
  sampleBaseOfClass,
} from "../../adapters/ee2-data/weapon-class";
import { itemIcon } from "../../adapters/ee2-data/crafting-text";
import type {
  CatalogSection,
  CatalogTier,
} from "../../core/loot-filter/catalog";
import { useExtI18n } from "../i18n";
import { filterSections } from "./filter-classes";
import { useTierLabel } from "./tier-label";
import { catalog, loading } from "./loot-filter-store";
import TierRow from "./TierRow.vue";
import { ExtIcon, ExtInput } from "../components";

const { t, locale } = useExtI18n();

const query = ref("");
/** Seções abertas à mão (sem busca). */
const opened = reactive(new Set<string>());

const searching = computed(() => query.value.trim().length > 0);

const labelOf = useTierLabel();
function sectionTitle({ code, title }: CatalogSection): string {
  return (locale.value === "pt" ? filterSections[code] : undefined) ?? title;
}

function prettyType(type: string): string {
  return type.split("->").join(" › ");
}

function tierMatches(tier: CatalogTier, q: string): boolean {
  return (
    tier.tier.toLowerCase().includes(q) ||
    labelOf(tier).text.toLowerCase().includes(q) ||
    tierExamples(tier).some((base) => baseMatches(base, q))
  );
}

/** A base que a busca procura nesta regra; sem busca, a regra escolhe o exemplo. */
function wantedBase(tier: CatalogTier): string | undefined {
  const q = query.value.trim().toLowerCase();
  return q ? tier.bases.find((base) => baseMatches(base, q)) : undefined;
}

function tierExamples({ bases, classes }: CatalogTier): string[] {
  return bases.length
    ? bases
    : classes.map((itemClass) => sampleBaseOfClass(itemClass) ?? itemClass);
}

function baseMatches(base: string, q: string): boolean {
  return (
    base.toLowerCase().includes(q) ||
    localizedBaseName(base).toLowerCase().includes(q)
  );
}

/** Seções do catálogo, filtradas pela busca (tipo que casa mostra todos os tiers). */
const filteredSections = computed<CatalogSection[]>(() => {
  const q = query.value.trim().toLowerCase();
  if (!q) return catalog.value;
  const result: CatalogSection[] = [];
  for (const section of catalog.value) {
    const types = [];
    for (const type of section.types) {
      if (prettyType(type.type).toLowerCase().includes(q)) {
        types.push(type);
        continue;
      }
      const tiers = type.tiers.filter((tier) => tierMatches(tier, q));
      if (tiers.length) types.push({ type: type.type, tiers });
    }
    if (types.length) result.push({ ...section, types });
  }
  return result;
});

const sections = computed(() => {
  const q = query.value.trim().toLowerCase();
  return filteredSections.value.map((section) => {
    const examples = new Set<string>();
    const extra = new Set<string>();
    const matches = new Set<string>();
    for (const { tiers } of section.types) {
      for (const tier of tiers) {
        const candidates = tierExamples(tier);
        const [first, ...rest] = candidates;
        if (first) examples.add(first);
        for (const base of rest) extra.add(base);
        if (q) {
          for (const base of candidates) {
            if (baseMatches(base, q)) matches.add(base);
          }
        }
      }
    }
    const names = [...new Set([...matches, ...examples, ...extra])].slice(0, 3);
    return {
      ...section,
      examples: names.map(localizedBaseName).join(" · "),
      // Versões do mesmo orbe (Maior, Perfeito) dividem a arte: o desenho entra uma vez só.
      art: [...new Set(names.flatMap((name) => itemIcon(name) ?? []))],
    };
  });
});

function isOpen(code: string): boolean {
  return searching.value || opened.has(code);
}

function toggle(code: string) {
  if (searching.value) return;
  if (opened.has(code)) opened.delete(code);
  else opened.add(code);
}

function tierCount(section: CatalogSection): number {
  return section.types.reduce((n, type) => n + type.tiers.length, 0);
}

/** Tiers completos do tipo (a busca pode ter filtrado a lista mostrada). */
function siblingsOf(code: string, typeName: string): CatalogTier[] {
  const section = catalog.value.find((s) => s.code === code);
  return section?.types.find((x) => x.type === typeName)?.tiers ?? [];
}
</script>

<style scoped>
.ext-lf-customize {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-2);
}
.ext-lf-customize__muted {
  color: var(--ext-muted);
  margin: 0;
}
.ext-lf-sec__head {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  width: 100%;
  padding: var(--ext-pad-row);
  background: var(--ext-well);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  color: var(--ext-ink);
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.ext-lf-sec__head:hover {
  border-color: var(--ext-bronze);
}
/* Largura fixa: os títulos ficam alinhados com uma ou três artes. */
.ext-lf-sec__art {
  display: flex;
  flex: none;
  justify-content: center;
  width: 8.5rem;
}
.ext-lf-sec__art img {
  width: 2.75rem;
  height: 2.75rem;
  object-fit: contain;
}
.ext-lf-sec__summary {
  flex: 1;
  display: grid;
  min-width: 0;
  gap: 0.125rem;
}
.ext-lf-sec__title {
  font-family: var(--ext-font-display);
  color: var(--ext-gold);
}
.ext-lf-sec__examples {
  color: var(--ext-muted);
  font-size: 0.85em;
  overflow-wrap: anywhere;
}
.ext-lf-sec__count {
  flex: none;
  color: var(--ext-muted);
  font-size: 0.85em;
}
.ext-lf-type {
  padding: var(--ext-space-2) 0 0 var(--ext-space-3);
}
</style>
