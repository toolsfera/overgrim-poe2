<template>
  <AppMasterDetail v-if="current" ref="layout" class="ext-theme">
    <template #list>
      <div class="ext-pick-group">
        <AppInput
          v-model="query"
          type="search"
          :placeholder="t('loot_filter_tabs.customize.search')"
          :aria-label="t('loot_filter_tabs.customize.search_hint')"
        />
        <div
          class="ext-pick-group__rows ext-lf-customize__list"
          role="listbox"
          :aria-label="t('loot_filter.tab_customize')"
        >
          <AppSelectableRow
            v-for="section in sections"
            :key="section.code"
            :image="section.art[0]"
            :name="sectionTitle(section)"
            :note="
              t('loot_filter_tabs.customize.tiers', { n: tierCount(section) })
            "
            :selected="section.code === current.code"
            @click="pick(section.code)"
          />
        </div>
      </div>
    </template>
    <div>
      <AppDetailHeader
        :title="sectionTitle(current)"
        :note="
          current.examples &&
          t('loot_filter_tabs.customize.examples', { names: current.examples })
        "
      >
        <template #actions>
          <AppButton
            icon="eye"
            :label="t('loot_filter_tabs.customize.show_all')"
            @click="showAll(true)"
          />
          <AppButton
            icon="eye-off"
            :label="t('loot_filter_tabs.customize.hide_all')"
            @click="showAll(false)"
          />
        </template>
      </AppDetailHeader>
      <div class="ext-part">
        <div
          v-for="type in current.types"
          :key="`${current.code}|${type.type}`"
          class="ext-lf-customize__type"
        >
          <TierRow
            v-for="tier in type.tiers"
            :key="tier.key"
            :tier="tier"
            :wanted="wantedBase(tier)"
            :siblings="siblingsOf(current.code, type.type)"
          />
        </div>
      </div>
    </div>
  </AppMasterDetail>
  <template v-else>
    <AppInput
      v-if="catalog.length"
      v-model="query"
      type="search"
      :placeholder="t('loot_filter_tabs.customize.search')"
      :aria-label="t('loot_filter_tabs.customize.search_hint')"
    />
    <AppCallout
      :text="
        loading
          ? t('loot_filter_tabs.customize.loading')
          : catalog.length
            ? t('loot_filter_tabs.customize.no_results', {
                query: query.trim(),
              })
            : t('loot_filter_tabs.customize.not_loaded')
      "
    />
  </template>
</template>

<script setup lang="ts">
import { computed, ref, useTemplateRef } from "vue";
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
import { offerUndo } from "../toast/toast-store";
import {
  catalog,
  loading,
  setTiersOverrides,
  setTiersVisible,
} from "./loot-filter-store";
import TierRow from "./TierRow.vue";
import {
  AppButton,
  AppInput,
  AppCallout,
  AppSelectableRow,
  AppMasterDetail,
  AppDetailHeader,
} from "../components";

const { t, locale } = useExtI18n();

const query = ref("");

const labelOf = useTierLabel();

function sectionTitle({ code, title }: CatalogSection): string {
  return (locale.value === "pt" ? filterSections[code] : undefined) ?? title;
}

function prettyType(type: string): string {
  return type.split("->").join(" › ");
}

function tierMatches(tier: CatalogTier, text: string): boolean {
  return (
    tier.tier.toLowerCase().includes(text) ||
    labelOf(tier).text.toLowerCase().includes(text) ||
    tierExamples(tier).some((base) => baseMatches(base, text))
  );
}

/** A base que a busca procura nesta regra; sem busca, a regra escolhe o exemplo. */
function wantedBase(tier: CatalogTier): string | undefined {
  const lowered = query.value.trim().toLowerCase();
  return lowered
    ? tier.bases.find((base) => baseMatches(base, lowered))
    : undefined;
}

function tierExamples({ bases, classes }: CatalogTier): string[] {
  return bases.length
    ? bases
    : classes.map((itemClass) => sampleBaseOfClass(itemClass) ?? itemClass);
}

function baseMatches(base: string, text: string): boolean {
  return (
    base.toLowerCase().includes(text) ||
    localizedBaseName(base).toLowerCase().includes(text)
  );
}

/** Seções do catálogo, filtradas pela busca (tipo que casa mostra todos os tiers). */
const filteredSections = computed<CatalogSection[]>(() => {
  const lowered = query.value.trim().toLowerCase();

  if (!lowered) {
    return catalog.value;
  }

  const result: CatalogSection[] = [];

  for (const section of catalog.value) {
    const types = [];

    for (const type of section.types) {
      if (prettyType(type.type).toLowerCase().includes(lowered)) {
        types.push(type);
        continue;
      }

      const tiers = type.tiers.filter((tier) => tierMatches(tier, lowered));

      if (tiers.length) {
        types.push({ type: type.type, tiers });
      }
    }

    if (types.length) {
      result.push({ ...section, types });
    }
  }

  return result;
});

const sections = computed(() => {
  const lowered = query.value.trim().toLowerCase();
  return filteredSections.value.map((section) => {
    const examples = new Set<string>();
    const extra = new Set<string>();
    const matches = new Set<string>();

    for (const tier of section.types.flatMap(({ tiers }) => tiers)) {
      const candidates = tierExamples(tier);
      const [first, ...rest] = candidates;

      if (first) {
        examples.add(first);
      }

      for (const base of rest) {
        extra.add(base);
      }

      if (lowered) {
        for (const base of candidates) {
          if (baseMatches(base, lowered)) {
            matches.add(base);
          }
        }
      }
    }

    const names = [...new Set([...matches, ...examples, ...extra])].slice(0, 3);
    return {
      ...section,
      examples: names.map(localizedBaseName).join(", "),
      // Versões do mesmo orbe (Maior, Perfeito) dividem a arte: o desenho entra uma vez só.
      art: [...new Set(names.flatMap((name) => itemIcon(name) ?? []))],
    };
  });
});

/** Um grupo por vez; o que a busca tirou da lista dá lugar ao primeiro que ficou. */
const picked = ref("");
const current = computed(
  () =>
    sections.value.find(({ code }) => code === picked.value) ??
    sections.value[0],
);
const layout = useTemplateRef("layout");

function pick(code: string) {
  picked.value = code;
  return layout.value?.reveal();
}

function showAll(visible: boolean) {
  const before = setTiersVisible(
    current.value.types.flatMap(({ tiers }) => tiers.map(({ key }) => key)),
    visible,
  );
  offerUndo("rules", () => setTiersOverrides(before));
}

function tierCount(section: CatalogSection): number {
  return section.types.reduce((total, type) => total + type.tiers.length, 0);
}

/** Tiers completos do tipo (a busca pode ter filtrado a lista mostrada). */
function siblingsOf(code: string, typeName: string): CatalogTier[] {
  const section = catalog.value.find((section) => section.code === code);
  return section?.types.find((type) => type.type === typeName)?.tiers ?? [];
}
</script>

<style scoped>
/* São muitos grupos: em cima da ficha, a lista rola dentro dela para a ficha não sumir. */
@container (max-width: 559px) {
  .ext-lf-customize__list {
    max-height: 18rem;
    overflow-y: auto;
  }
}
.ext-lf-customize__type {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--ext-space-1);
}
</style>
