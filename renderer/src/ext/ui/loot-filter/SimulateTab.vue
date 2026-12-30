<template>
  <AppMasterDetail ref="layout" class="lf-test" @paste="onPaste">
    <template #list>
      <div class="ext-pick-group">
        <h3>{{ t("loot_filter_tabs.simulate.what") }}</h3>
        <AppInput
          v-model="query"
          type="search"
          :placeholder="t('loot_filter_tabs.simulate.search')"
          :aria-label="t('loot_filter_tabs.simulate.search')"
        />
        <div
          class="ext-pick-group__rows"
          role="listbox"
          :aria-label="t('loot_filter_tabs.simulate.what')"
        >
          <AppSelectableRow
            v-for="option in query.trim() ? found : samples"
            :key="option.id"
            :image="option.icon"
            :name="option.name"
            :selected="option.id === chosen?.id"
            @click="choose(option)"
          />
        </div>
        <p v-if="query.trim() && !found.length">
          {{ t("guides.no_results", [query.trim()]) }}
        </p>
        <p>{{ t("loot_filter_tabs.simulate.paste_hint") }}</p>
        <p v-if="error" class="lf-test__error" role="alert">{{ error }}</p>
      </div>
    </template>
    <!-- A resposta antes da explicação: aparece ou não, por quê, e como fica no chão. -->
    <div v-if="item && result">
      <AppDetailHeader
        :image="chosen?.icon ?? itemIcon(item.baseType)"
        :title="chosen?.name ?? groundName"
        :note="
          decided
            ? t('loot_filter_tabs.simulate.because', { rule: decided })
            : t('loot_filter_tabs.simulate.no_rule')
        "
      >
        <template #title>
          <span class="lf-test__answer" :data-hidden="hidden">
            <AppIcon :name="hidden ? 'eye-off' : 'eye'" />
            {{
              t(
                hidden
                  ? "loot_filter_tabs.simulate.hide"
                  : result.action === "Minimal"
                    ? "loot_filter_tabs.simulate.minimal"
                    : "loot_filter_tabs.simulate.show",
              )
            }}
          </span>
        </template>
        <template #actions>
          <AppButton
            v-if="canChange"
            :icon="hidden ? 'eye' : 'eye-off'"
            :label="
              t(
                hidden
                  ? 'loot_filter_tabs.simulate.always_show'
                  : 'loot_filter_tabs.simulate.always_hide',
              )
            "
            :hint="
              t('loot_filter_tabs.simulate.change_hint', { rule: decided })
            "
            @click="toggleRule"
          />
        </template>
      </AppDetailHeader>
      <div class="ext-part lf-test__settings">
        <label v-if="chosen?.kind === 'gear'">
          <span>{{ t("loot_filter_tabs.simulate.rarity") }}</span>
          <AppTabs v-model="rarity" :tabs="rarityTabs" />
        </label>
        <label>
          <span>{{ t("loot_filter_tabs.simulate.where") }}</span>
          <AppTabs v-model="areaLevel" :tabs="areaTabs" />
        </label>
        <label v-if="chosen?.kind === 'other'">
          <span>{{ t("loot_filter_tabs.simulate.stack") }}</span>
          <AppInput
            v-model.number="stack"
            class="lf-test__number"
            type="number"
            min="1"
            max="5000"
          />
        </label>
      </div>

      <div class="lf-test__ground" :data-hidden="hidden">
        <ItemLabel
          v-if="!hidden"
          :visuals="result.visuals"
          :text="groundName"
          ground
        />
        <span v-else>
          <AppIcon name="eye-off" />
          {{ t("loot_filter_tabs.simulate.nothing") }}
        </span>
      </div>

      <div v-if="!hidden && hasMarks" class="ext-part">
        <!-- Com som, feixe ou ícone, ele se destaca de longe: mostra quais. -->
        <ItemLabel
          :visuals="result.visuals"
          :text="groundName"
          :sound-type="result.decidedBy?.type"
        />
      </div>
      <section class="ext-part">
        <h4>{{ t("loot_filter_tabs.simulate.by_level") }}</h4>
        <div class="ext-theme ext-pieces">
          <button
            v-for="step in byLevel"
            :key="step.level"
            type="button"
            class="ext-piece"
            :data-hidden="step.hidden"
            :aria-pressed="step.level === overrides.strictness"
            :title="t('loot_filter_tabs.simulate.use_level')"
            @click="setStrictness(step.level)"
          >
            <img
              class="ext-piece__art"
              :src="strictnessImage(step.level)"
              alt=""
            />
            <span>{{ t(`loot_filter.level_${step.level}`) }}</span>
            <span
              class="ext-piece__state"
              :data-tone="step.hidden ? 'bad' : 'good'"
            >
              <AppIcon :name="step.hidden ? 'eye-off' : 'eye'" />
              {{
                t(
                  step.hidden
                    ? "loot_filter_tabs.simulate.gone"
                    : "loot_filter_tabs.simulate.seen",
                )
              }}
            </span>
          </button>
        </div>
      </section>
      <AppCallout
        v-if="result.unevaluated.length"
        tone="warn"
        :text="
          t('loot_filter_tabs.simulate.approximate', {
            list: result.unevaluated.join(', '),
          })
        "
      />
    </div>
  </AppMasterDetail>
</template>

<script setup lang="ts">
import { computed, ref, useTemplateRef } from "vue";
import { parseClipboard } from "@/parser";
import { searchTerms } from "../../core/crafting/guide-search";
import { PREVIEW_AREA_LEVEL } from "../../core/loot-filter/strictness-examples";
import type { FilterItem } from "../../core/loot-filter/types";
import { toFilterItem } from "../../adapters/ee2-item/loot-filter-item";
import { itemIcon } from "../../adapters/ee2-data/crafting-text";
import {
  AppButton,
  AppIcon,
  AppInput,
  AppCallout,
  AppSelectableRow,
  AppMasterDetail,
  AppDetailHeader,
  AppTabs,
} from "../components";
import { useExtI18n } from "../i18n";
import { campaignLive } from "../reference/campaign-live";
import { useWornPieces } from "../reference/use-worn-bases";
import ItemLabel from "./ItemLabel.vue";
import { catalog, overrides, setStrictness } from "./loot-filter-store";
import { strictnessImage } from "./loot-filter-options";
import { testDrops, type TestDrop } from "./test-drops";
import { useFilterAnswer } from "./use-filter-answer";

/**
 * "Testar": escolhe-se algo que cai e o filtro responde se aparece, como aparece, por que e em
 * que rigor some. Um item copiado do jogo também serve: é só colar em qualquer lugar da aba.
 */
const { t } = useExtI18n();
const worn = useWornPieces();

const MAX_FOUND = 24;
const MAX_WORN = 4;
const SAMPLES = [
  "other:Scroll of Wisdom",
  "other:Exalted Orb",
  "other:Orb of Transmutation",
  "other:Silver Charm",
  "unique:The Wicked Quill",
];

const drops = computed(() => testDrops(catalog.value));
const query = ref("");
const found = computed(() => {
  const terms = searchTerms(query.value);
  return drops.value
    .filter((drop) => terms.every((term) => drop.haystack.includes(term)))
    .sort((left, right) => left.name.length - right.name.length)
    .slice(0, MAX_FOUND);
});
/** Drops que a pessoa conhece: os comuns e as bases que ela veste. */
const samples = computed(() => {
  const byId = new Map(drops.value.map((drop) => [drop.id, drop]));
  const own = worn.value
    .filter((piece) => piece.item?.rarity !== "unique")
    .slice(0, MAX_WORN)
    .map((piece) => `gear:${piece.base}`);
  return [...new Set([...SAMPLES, ...own])].flatMap((id) => byId.get(id) ?? []);
});

const picked = ref<TestDrop>();
/** Item colado do jogo: vale o que está escrito nele, sem os controles da tela. */
const pasted = ref<FilterItem>();
const chosen = computed(
  () => picked.value ?? (pasted.value ? undefined : samples.value[0]),
);
const error = ref("");
const rarity = ref<FilterItem["rarity"]>("Normal");
const stack = ref(1);
/** No nível em que a pessoa joga; fora do jogo, no endgame. */
const areaLevel = ref(
  campaignLive.fightLevel > 0 ? campaignLive.fightLevel : PREVIEW_AREA_LEVEL,
);

const layout = useTemplateRef("layout");

function choose(drop: TestDrop) {
  picked.value = drop;
  pasted.value = undefined;
  query.value = "";
  error.value = "";
  return layout.value?.reveal();
}

const rarityTabs = computed(() =>
  (["Normal", "Magic", "Rare"] as const).map((value) => ({
    value,
    label: t(`loot_filter_tabs.rule.rarity.${value}`),
  })),
);
const areaTabs = computed(() => {
  const here = campaignLive.fightLevel;
  const tabs = [
    { value: 35, label: t("loot_filter_tabs.simulate.campaign", [35]) },
    { value: 70, label: t("loot_filter_tabs.simulate.maps", [70]) },
    {
      value: PREVIEW_AREA_LEVEL,
      label: t("loot_filter_tabs.simulate.maps", [PREVIEW_AREA_LEVEL]),
    },
  ];
  return here > 0
    ? [
        { value: here, label: t("loot_filter_tabs.simulate.here", [here]) },
        ...tabs.filter((tab) => tab.value !== here),
      ]
    : tabs;
});

const {
  item,
  result,
  hidden,
  hasMarks,
  groundName,
  byLevel,
  decided,
  canChange,
  toggleRule,
} = useFilterAnswer({ chosen, pasted, rarity, stack, areaLevel });

function onPaste(event: ClipboardEvent) {
  const text = event.clipboardData?.getData("text") ?? "";

  // Uma linha só é a pessoa colando um nome na busca.
  if (!text.trim().includes("\n")) {
    return;
  }

  event.preventDefault();
  error.value = "";
  const parsed = parseClipboard(text);

  if (parsed.isErr()) {
    error.value = t("loot_filter_tabs.simulate.parse_error", {
      error: parsed.error,
    });
    return;
  }

  const converted = toFilterItem(parsed.value, areaLevel.value);

  if (!converted) {
    error.value = t("loot_filter_tabs.simulate.map_error");
    return;
  }

  picked.value = undefined;
  pasted.value = converted;
  query.value = "";
}
</script>

<style scoped>
.lf-test__answer {
  color: var(--ext-verdict-run);
}
.lf-test__answer[data-hidden="true"] {
  color: var(--ext-verdict-skip);
}
.lf-test__error {
  color: var(--ext-verdict-skip);
}
.lf-test__settings {
  display: flex;
  padding-top: 0;
  flex-wrap: wrap;
  gap: var(--ext-space-3) var(--ext-space-4);
}
.lf-test__settings label {
  display: grid;
  gap: var(--ext-space-1);
}
.lf-test__settings label > span {
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.lf-test__number {
  width: 6rem;
}
.lf-test__ground {
  display: grid;
  place-items: center;
  min-height: 9rem;
  background: #251913 url("/images/ext/loot-filter/preview-scene.webp") center
    52% / cover;
  --ground-label-max: 1.25rem;
}
.lf-test__ground > span:not(.ext-lf-label) {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-2);
  padding: var(--ext-space-1) var(--ext-space-3);
  border-radius: var(--ext-radius);
  background: rgb(0 0 0 / 60%);
  color: var(--ext-muted);
}
.lf-test__levels [data-hidden="true"] > .ext-piece__art {
  opacity: 0.4;
  filter: grayscale(1);
}
</style>
