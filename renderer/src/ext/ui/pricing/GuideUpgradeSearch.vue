<template>
  <section class="ext-theme ext-next-upgrade" :data-dialog="auto || undefined">
    <h4 v-if="!auto" class="ext-next-upgrade__title">
      {{ t("next_upgrade.title") }}
    </h4>

    <p v-if="!build" class="ext-next-upgrade__muted">
      {{ t("next_upgrade.no_build") }}
    </p>
    <p v-else-if="!tradeCategory" class="ext-next-upgrade__muted">
      {{ t("next_upgrade.no_slot") }}
    </p>
    <template v-else>
      <!-- O guia pede uma única aqui: a busca é por ela. -->
      <p
        v-if="uniqueTarget"
        class="ext-next-upgrade__base"
        :title="t('next_upgrade.unique_hint')"
      >
        <AppIcon name="star" />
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
          <AppIcon name="lock" />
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
        <AppButton
          :variant="results ? 'ghost' : 'primary'"
          :icon="results ? 'refresh' : 'search'"
          :loading="loading"
          :disabled="!league"
          :label="t(results ? 'next_upgrade.again' : 'next_upgrade.search')"
          @click="search"
        />
        <AppButton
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
        <AppSort
          v-if="results.length > 1"
          :sort="sort"
          :options="sortOptions"
          @sort="sortBy"
        />
        <UpgradeResultList :rows="sorted" />
        <AppButton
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
import type { BaseType } from "@/assets/data";
import type { ItemCategory } from "@/parser";
import { useExtI18n } from "../i18n";
import { travelEnabled } from "./hideout-travel";
import HideoutNotice from "./HideoutNotice.vue";
import UpgradeResultList from "./UpgradeResultList.vue";
import { AppButton, AppIcon, AppSort } from "../components";
import { useUpgradeCriteria } from "./use-upgrade-criteria";
import { useUpgradeRows } from "./use-upgrade-rows";
import { useUpgradeTrade } from "./use-upgrade-trade";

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
const criteria = useUpgradeCriteria({
  category: () => props.category,
  info: () => props.info,
});
const {
  build,
  category: tradeCategory,
  fromGuide,
  stats,
  minMatches,
  uniqueTarget,
  skillBase,
} = criteria;
const {
  league,
  loading,
  loadingMore,
  error,
  total,
  results,
  pendingIds,
  signedIn,
  tradeUrl,
  usedStep,
  search,
  loadMore,
} = useUpgradeTrade(criteria, () => !!props.auto);
const { sort, sorted, sortBy, sortOptions } = useUpgradeRows(
  results,
  () => props.category,
);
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
  gap: var(--ext-space-2);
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
