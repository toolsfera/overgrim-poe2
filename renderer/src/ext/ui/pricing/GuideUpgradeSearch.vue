<template>
  <section class="ext-theme ext-next-upgrade" :data-dialog="auto || undefined">
    <h4 v-if="!auto" class="ext-next-upgrade__title">
      {{ t("next_upgrade.title") }}
    </h4>

    <p v-if="!build" class="ext-next-upgrade__muted">
      {{ t("next_upgrade.no_build") }}
    </p>
    <p v-else-if="!category" class="ext-next-upgrade__muted">
      {{ t("next_upgrade.no_slot") }}
    </p>
    <template v-else>
      <!-- O guia pede uma única aqui: a busca é por ela. -->
      <p
        v-if="uniqueTarget"
        class="ext-next-upgrade__base"
        :title="t('next_upgrade.unique_hint')"
      >
        <ExtIcon name="star" />
        {{ t("next_upgrade.unique", { name: uniqueTarget.name }) }}
      </p>
      <template v-else>
        <!-- O que a busca pede, para o jogador saber por que vieram esses itens. -->
        <p class="ext-next-upgrade__muted">
          {{
            stats.length
              ? t("next_upgrade.criteria", {
                  level: build.character.level,
                  min: minMatches,
                  source: t(
                    fromGuide
                      ? "next_upgrade.from_guide"
                      : "next_upgrade.from_gaps",
                  ),
                })
              : t("next_upgrade.criteria_none", {
                  level: build.character.level,
                })
          }}
        </p>
        <p
          v-if="skillBase"
          class="ext-next-upgrade__base"
          :title="t('next_upgrade.base_hint')"
        >
          <ExtIcon name="lock" />
          {{ t("next_upgrade.base", { base: skillBase.name }) }}
        </p>
        <ul v-if="stats.length" class="ext-next-upgrade__stats">
          <li v-for="stat in stats" :key="stat.id">
            <span class="ext-next-upgrade__rank">{{ stat.rank }}</span>
            {{ stat.label }}
          </li>
        </ul>
      </template>

      <div class="ext-next-upgrade__actions">
        <ExtButton
          :variant="results ? 'ghost' : 'primary'"
          :icon="results ? 'refresh' : 'search'"
          :loading="loading"
          :disabled="!league"
          :label="t(results ? 'next_upgrade.again' : 'next_upgrade.search')"
          @click="search"
        />
        <ExtButton
          v-if="tradeUrl"
          small
          :href="tradeUrl"
          icon="external"
          :hint="t('next_upgrade.open_site_hint')"
          :label="t('next_upgrade.open_site')"
        />
      </div>
      <p v-if="!league" class="ext-next-upgrade__muted">
        {{ t("upgrade.no_league") }}
      </p>
      <p v-if="error" class="ext-next-upgrade__error">
        {{ t("next_upgrade.error", { message: error }) }}
      </p>

      <template v-if="results">
        <p class="ext-next-upgrade__muted">
          <template v-if="usedStep && !uniqueTarget && stats.length >= 3">
            {{ t(`next_upgrade.step.${usedStep}`) }}
          </template>
          {{ t("next_upgrade.found", { total, shown: results.length }) }}
        </p>
        <!-- Na caixa de compra, o pedido de entrar na conta fica no rodapé dela. -->
        <HideoutNotice
          :needs-login="!auto && results.length > 0 && !signedIn"
        />
        <ExtSort
          v-if="results.length > 1"
          :sort="sort"
          :options="sortOptions"
          @sort="sortBy"
        />
        <ol class="ext-next-upgrade__list">
          <li v-for="row in sorted" :key="row.id">
            <div class="ext-next-upgrade__head">
              <img v-if="row.icon" :src="row.icon" alt="" />
              <span class="ext-next-upgrade__name"
                >{{ row.name
                }}<small v-for="part in row.meta" :key="part">{{
                  part
                }}</small></span
              >
              <ExtBadge
                :tone="row.useful ? 'good' : 'muted'"
                :label="t('next_upgrade.useful', { n: row.useful })"
                :hint="t('next_upgrade.useful_hint')"
              />
              <PriceTag
                class="ext-next-upgrade__price"
                :amount="row.amount"
                :currency="row.currency"
              />
              <HideoutTravelButton
                v-if="travelEnabled && row.hideoutToken"
                :id="row.id"
                :token="row.hideoutToken"
              />
              <ExtButton
                v-else-if="row.buyUrl"
                small
                :href="row.buyUrl"
                icon="external"
                :hint="t('next_upgrade.buy_title')"
                :label="t('next_upgrade.buy')"
              />
            </div>
            <ul class="ext-next-upgrade__mods">
              <li
                v-for="(mod, i) in row.mods"
                :key="i"
                :data-dim="!mod.reasons.length"
              >
                <span>{{ mod.text }}</span>
                <ExtBadge
                  v-for="(reason, j) in mod.reasons"
                  :key="j"
                  :tone="reason.kind === 'priority' ? 'gold' : 'muted'"
                  :label="reasonText(reason)"
                />
              </li>
            </ul>
          </li>
        </ol>
        <ExtButton
          v-if="pendingIds.length"
          small
          variant="ghost"
          icon="chevron-down"
          :loading="loadingMore"
          :label="t('next_upgrade.more')"
          @click="loadMore"
        />
        <p
          v-if="!auto && (!travelEnabled || !signedIn)"
          class="ext-next-upgrade__muted"
        >
          {{ t("next_upgrade.buy_hint") }}
        </p>
      </template>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted } from "vue";
import { pseudoStatByRef } from "@/assets/data";
import type { BaseType } from "@/assets/data";
import type { ItemCategory } from "@/parser";
import {
  CATEGORY_TO_TRADE_ID,
  type PricingResult,
} from "@/web/price-check/trade/pathofexile-trade";
import { priorityTradeId } from "../../adapters/ee2-data/trade-stat-id";
import {
  skillBaseFor,
  uniqueForTrade,
} from "../../adapters/ee2-data/skill-base";
import { tradeLineRef } from "../../adapters/ee2-data/trade-stat-ref";
import {
  guideBaseFor,
  guidePrioritiesFor,
  guideUniqueFor,
} from "../../adapters/ee2-item/item-slot";
import { fitWeight } from "../../core/build-checker/build-fit";
import {
  guideUpgradeQuery,
  listingQuery,
  topUpgradeStats,
  upgradeMinMatches,
  upgradeSteps,
  type UpgradeStrictness,
} from "../../core/build-checker/guide-upgrade";
import { upgradeTargets } from "../../core/build-checker/upgrade-search";
import { selectedBuild } from "../build-checker/selected-build";
import { useFitBuild } from "../build-checker/use-fit-build";
import { useExtI18n } from "../i18n";
import { useWorkshopSteps } from "../upgrade/workshop-steps";
import { travelEnabled } from "./hideout-travel";
import HideoutNotice from "./HideoutNotice.vue";
import HideoutTravelButton from "./HideoutTravelButton.vue";
import PriceTag from "./PriceTag.vue";
import { plainPriority, usePriorityLabel } from "./priority-label";
import { useTradeSearch } from "../trade/use-trade-search";
import { ExtBadge, ExtButton, ExtIcon, ExtSort } from "../components";
import { useSort } from "../composables/sort";
import { listingDivines } from "../../adapters/ee2-data/listing-value";

/**
 * Próximo upgrade do lugar deste item, buscado no trade sem sair do overlay: mesmo
 * tipo de item, nível que o personagem usa, só "comprar imediatamente" (o Mercado
 * do jogo) e pelo menos alguns stats que o guia pede para o lugar.
 */
const props = defineProps<{
  category?: ItemCategory;
  /** A base na mão: se ela concede habilidade, a busca fica nela. */
  info?: BaseType;
  /** Já busca ao abrir (quem abriu clicou em comprar). */
  auto?: boolean;
}>();

const { t } = useExtI18n();
const priorityLabel = usePriorityLabel();
const { reasonText } = useWorkshopSteps();

const build = selectedBuild;
const category = computed(() =>
  props.category ? CATEGORY_TO_TRADE_ID.get(props.category) : undefined,
);

/** Stats do guia que o trade conhece; sem guia, as lacunas da build. */
const guideStats = computed(() =>
  guidePrioritiesFor(props.category, build.value?.slots).flatMap((p) => {
    const id = priorityTradeId(p);
    return id
      ? [{ id, rank: p.rank, label: plainPriority(priorityLabel(p)) }]
      : [];
  }),
);
const fromGuide = computed(() => guideStats.value.length > 0);
const gapStats = computed(() =>
  build.value
    ? upgradeTargets(build.value.findings, build.value.character.stats).flatMap(
        (target, index) => {
          const id = pseudoStatByRef(target.ref)?.trade.ids.pseudo?.[0];
          return id
            ? [
                {
                  id,
                  rank: index + 1,
                  label: t(`upgrade.references.${target.id}`),
                },
              ]
            : [];
        },
      )
    : [],
);
const stats = computed(() => {
  const all = fromGuide.value ? guideStats.value : gapStats.value;
  const top = new Set(topUpgradeStats(all).map((s) => s.id));
  const seen = new Set<string>();
  return all.filter((s) => {
    if (!top.has(s.id) || seen.has(s.id)) return false;
    seen.add(s.id);
    return true;
  });
});
const minMatches = computed(() => upgradeMinMatches(stats.value.length));

/** Única que o guia pede para o lugar: a busca vira por ela. */
const uniqueTarget = computed(() => {
  const name = guideUniqueFor(props.category, build.value?.slots);
  return name ? uniqueForTrade(name) : undefined;
});

/** Base que concede uma habilidade da build: trocar de base perderia a habilidade. */
const skillBase = computed(() =>
  skillBaseFor(guideBaseFor(props.category, build.value?.slots), props.info),
);

const searchInput = computed(() => ({
  category: category.value,
  uniqueName: uniqueTarget.value?.trade,
  baseType: skillBase.value?.trade,
  level: build.value?.character.level,
  stats: stats.value,
}));
/** Do mais exigente ao mais solto; a única do guia é uma busca só. */
const steps = computed<UpgradeStrictness[]>(() =>
  uniqueTarget.value ? ["loose"] : upgradeSteps(stats.value.length),
);
interface ResultRow {
  id: string;
  name: string;
  icon?: string;
  amount: number;
  currency: string;
  itemLevel?: number;
  indexedAt: number;
  /** Mods do anúncio com a ref do EE2 (pelo id do trade), para as regras da build. */
  mods: Array<{ text: string; ref?: string }>;
  meta: string[];
  /** O site do trade só com este anúncio, para comprar por lá. */
  buyUrl?: string;
  /** Código da viagem ao refúgio; só vem com o jogador logado no trade. */
  hideoutToken?: string;
}
const {
  league,
  loading,
  loadingMore,
  error,
  total,
  used,
  rows: results,
  pending: pendingIds,
  signedIn,
  siteFor,
  tradeUrl,
  search,
  loadMore,
} = useTradeSearch(
  () => steps.value.map((step) => guideUpgradeQuery(searchInput.value, step)),
  rowOf,
);
/** Exigência da busca que trouxe resultado. */
const usedStep = computed(() =>
  used.value === undefined ? undefined : steps.value[used.value],
);
onMounted(() => {
  if (props.auto) search().catch(() => undefined);
});

/** Mesmas regras do Ctrl+E: prioridade do guia, lacunas da build, nível de gemas. */
const { reasonsFor } = useFitBuild(() => props.category);

/** Os mods que servem primeiro, com o motivo; os sem uso ficam apagados. */
const shown = computed(() =>
  (results.value ?? []).map((row) => {
    const mods = row.mods
      .map((mod) => ({
        text: mod.text,
        reasons: mod.ref ? reasonsFor(mod.text, [mod.ref]) : [],
      }))
      .sort(
        (a, b) => Number(b.reasons.length > 0) - Number(a.reasons.length > 0),
      );
    const fit = mods.reduce((sum, mod) => sum + fitWeight(mod.reasons), 0);
    const divines = listingDivines(row.amount, row.currency);
    return {
      ...row,
      mods,
      useful: mods.filter((mod) => mod.reasons.length).length,
      fit,
      divines,
      value: divines && fit ? fit / divines : undefined,
    };
  }),
);

const { sort, sorted, sortBy } = useSort(
  shown,
  {
    price: { value: (row) => row.divines },
    fit: { value: (row) => row.fit, first: "desc" },
    value: { value: (row) => row.value, first: "desc" },
    level: { value: (row) => row.itemLevel, first: "desc" },
    listed: { value: (row) => row.indexedAt, first: "desc" },
  },
  { key: "price", direction: "asc" },
);
const sortOptions = computed(() =>
  (["price", "fit", "value", "level", "listed"] as const).map((key) => ({
    key,
    label: t(`next_upgrade.sort.${key}`),
    hint: t(`next_upgrade.sort_hint.${key}`),
  })),
);

function rowOf(result: PricingResult): ResultRow {
  const display = result.displayItem;
  const mods = [
    ...(display?.implicitMods ?? []),
    ...(display?.fracturedMods ?? []),
    ...(display?.explicitMods ?? []),
    ...(display?.desecratedMods ?? []),
  ].map((line) => ({
    text: line.text,
    ref: tradeLineRef(line.hash, line.text),
  }));
  return {
    id: result.id,
    name: display?.title.join(" ") ?? "?",
    icon: display?.icon?.url,
    amount: result.priceAmount,
    currency: result.priceCurrency,
    itemLevel: Number(result.itemLevel) || undefined,
    indexedAt: result.indexedAt,
    mods,
    hideoutToken: result.hideoutToken,
    buyUrl: result.accountName
      ? siteFor(
          listingQuery({
            category: category.value,
            account: result.accountName,
            itemLevel: Number(result.itemLevel) || undefined,
          }),
        )
      : undefined,
    meta: [
      result.itemLevel
        ? t("next_upgrade.item_level", { level: result.itemLevel })
        : "",
      result.relativeDate,
      result.accountName,
    ].filter(Boolean),
  };
}
</script>

<style scoped>
.ext-next-upgrade {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-2);
  padding: var(--ext-pad-row);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-surface);
  font-size: 0.875rem;
}
.ext-next-upgrade__title {
  margin: 0;
  color: var(--ext-gold);
  font-family: var(--ext-font-display);
  font-size: 0.9375rem;
  font-weight: normal;
}
.ext-next-upgrade__muted {
  margin: 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-next-upgrade__error {
  margin: 0;
  color: var(--ext-verdict-skip);
  font-size: 0.8125rem;
}
.ext-next-upgrade__base {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  margin: 0;
  color: var(--ext-gold);
  cursor: help;
}
.ext-next-upgrade__stats {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-next-upgrade__stats li {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-1);
  padding: 0 var(--ext-space-2);
  border: 1px solid var(--ext-line);
  border-radius: 999px;
  font-size: 0.8125rem;
}
.ext-next-upgrade__rank {
  color: var(--ext-gold);
  font-variant-numeric: tabular-nums;
}
.ext-next-upgrade__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-2);
}
/* O Ctrl+D não rola: a lista rola sozinha para não empurrar os filtros para fora. */
.ext-next-upgrade__list {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-2);
  max-height: min(24rem, 40vh);
  margin: 0;
  padding: 0 var(--ext-space-2) 0 0;
  overflow-y: auto;
  list-style: none;
}
.ext-next-upgrade__list > li {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-2);
  padding: var(--ext-space-3);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-next-upgrade__head {
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
}
.ext-next-upgrade__head img {
  width: 1.75rem;
  height: 1.75rem;
  object-fit: contain;
}
.ext-next-upgrade__name {
  flex: 1;
  min-width: 0;
  color: var(--ext-rarity-rare);
}
.ext-next-upgrade__name small {
  margin-inline-start: var(--ext-space-2);
  color: var(--ext-muted);
  font-size: var(--ext-text-xs);
}
.ext-next-upgrade__price {
  color: var(--ext-gold);
  font-size: var(--ext-text-lg);
  font-weight: 600;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.ext-next-upgrade__mods {
  margin: 0;
  padding: 0;
  list-style: none;
  color: var(--ext-rarity-magic);
  font-size: 0.8125rem;
}
.ext-next-upgrade__mods li {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px var(--ext-space-1);
}
.ext-next-upgrade__mods li[data-dim="true"] {
  opacity: var(--ext-dim);
}
/* Na caixa de compra quem rola é ela, e o título já está no alto. */
.ext-next-upgrade[data-dialog] {
  padding: 0;
  border: 0;
  background: none;
}
.ext-next-upgrade[data-dialog] .ext-next-upgrade__list {
  max-height: none;
  padding: 0;
}
</style>
