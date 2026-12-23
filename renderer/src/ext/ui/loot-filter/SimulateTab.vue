<template>
  <div class="lf-test" @paste="onPaste">
    <p class="lf-test__muted">{{ t("loot_filter_tabs.simulate.intro") }}</p>
    <ExtInput
      v-model="query"
      type="search"
      class="lf-test__search"
      :placeholder="t('loot_filter_tabs.simulate.search')"
      :aria-label="t('loot_filter_tabs.simulate.search')"
    />
    <div v-if="query.trim()" class="lf-test__chips">
      <button
        v-for="option in found"
        :key="option.id"
        type="button"
        class="ext-chip"
        @click="choose(option)"
      >
        <img v-if="option.icon" :src="option.icon" alt="" />
        <span :data-unique="option.kind === 'unique' || undefined">
          {{ option.name }}
          <small v-if="option.english">{{ option.english }}</small>
        </span>
      </button>
      <p v-if="!found.length" class="lf-test__muted">
        {{ t("guides.no_results", [query.trim()]) }}
      </p>
    </div>
    <div v-else class="lf-test__chips">
      <button
        v-for="option in samples"
        :key="option.id"
        type="button"
        class="ext-chip"
        :aria-pressed="option.id === chosen?.id"
        @click="choose(option)"
      >
        <img v-if="option.icon" :src="option.icon" alt="" />
        <span :data-unique="option.kind === 'unique' || undefined">{{
          option.name
        }}</span>
      </button>
    </div>

    <template v-if="item && result">
      <div class="lf-test__settings">
        <label v-if="chosen?.kind === 'gear'">
          <span>{{ t("loot_filter_tabs.simulate.rarity") }}</span>
          <ExtTabs v-model="rarity" :tabs="rarityTabs" />
        </label>
        <label>
          <span>{{ t("loot_filter_tabs.simulate.where") }}</span>
          <ExtTabs v-model="areaLevel" :tabs="areaTabs" />
        </label>
        <label v-if="chosen?.kind === 'other'">
          <span>{{ t("loot_filter_tabs.simulate.stack") }}</span>
          <ExtInput
            v-model.number="stack"
            class="lf-test__number"
            type="number"
            min="1"
            max="5000"
          />
        </label>
      </div>

      <!-- O chão do jogo com o rótulo como ele cai: a resposta antes da explicação. -->
      <div class="lf-test__ground" :data-hidden="hidden">
        <ItemLabel
          v-if="!hidden"
          :visuals="result.visuals"
          :text="groundName"
          ground
        />
        <span v-else>
          <ExtIcon name="eye-off" />
          {{ t("loot_filter_tabs.simulate.nothing") }}
        </span>
      </div>

      <section class="lf-test__answer">
        <div>
          <h4 :data-hidden="hidden">
            <ExtIcon :name="hidden ? 'eye-off' : 'eye'" />
            {{
              t(
                hidden
                  ? "loot_filter_tabs.simulate.hide"
                  : result.action === "Minimal"
                    ? "loot_filter_tabs.simulate.minimal"
                    : "loot_filter_tabs.simulate.show",
              )
            }}
          </h4>
          <p class="lf-test__muted">
            {{
              decided
                ? t("loot_filter_tabs.simulate.because", { rule: decided })
                : t("loot_filter_tabs.simulate.no_rule")
            }}
          </p>
          <!-- Com som, feixe ou ícone, ele se destaca de longe: mostra quais. -->
          <ItemLabel
            v-if="!hidden && hasMarks"
            :visuals="result.visuals"
            :text="groundName"
            :sound-type="result.decidedBy?.type"
          />
        </div>
        <ExtButton
          v-if="canChange"
          :icon="hidden ? 'eye' : 'eye-off'"
          :label="
            t(
              hidden
                ? 'loot_filter_tabs.simulate.always_show'
                : 'loot_filter_tabs.simulate.always_hide',
            )
          "
          :hint="t('loot_filter_tabs.simulate.change_hint', { rule: decided })"
          @click="toggleRule"
        />
      </section>

      <section class="lf-test__levels">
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
              <ExtIcon :name="step.hidden ? 'eye-off' : 'eye'" />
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

      <ExtNote
        v-if="result.unevaluated.length"
        tone="warn"
        :text="
          t('loot_filter_tabs.simulate.approximate', {
            list: result.unevaluated.join(', '),
          })
        "
      />
    </template>

    <p v-if="error" class="lf-test__error" role="alert">{{ error }}</p>
    <ExtNote :text="t('loot_filter_tabs.simulate.paste_hint')" />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { parseClipboard } from "@/parser";
import { searchTerms } from "../../core/crafting/guide-search";
import { catalogTier, sectionTitles } from "../../core/loot-filter/catalog";
import { simulateItem } from "../../core/loot-filter/simulate";
import { PREVIEW_AREA_LEVEL } from "../../core/loot-filter/strictness-examples";
import {
  STRICTNESS_NAMES,
  type FilterBlock,
  type FilterItem,
  type StrictnessLevel,
} from "../../core/loot-filter/types";
import { localizedBaseName } from "../../adapters/ee2-data/weapon-class";
import { toFilterItem } from "../../adapters/ee2-item/loot-filter-item";
import { ExtButton, ExtIcon, ExtInput, ExtNote, ExtTabs } from "../components";
import { useExtI18n } from "../i18n";
import { campaignLive } from "../reference/campaign-live";
import { useWornPieces } from "../reference/use-worn-bases";
import { filterSections } from "./filter-classes";
import ItemLabel from "./ItemLabel.vue";
import {
  catalog,
  documentAtStrictness,
  generated,
  overrides,
  setStrictness,
  setTierOverride,
} from "./loot-filter-store";
import { strictnessImage } from "./loot-filter-options";
import { testDrops, type TestDrop } from "./test-drops";
import { useTierLabel } from "./tier-label";

/**
 * "Testar": escolhe-se algo que cai e o filtro responde se aparece, como aparece, por que e em
 * que rigor some. Um item copiado do jogo também serve: é só colar em qualquer lugar da aba.
 */
const { t, locale } = useExtI18n();
const labelOf = useTierLabel();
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
    .sort((a, b) => a.name.length - b.name.length)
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

function choose(drop: TestDrop) {
  picked.value = drop;
  pasted.value = undefined;
  query.value = "";
  error.value = "";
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

const item = computed((): FilterItem | undefined => {
  if (pasted.value) return { ...pasted.value, areaLevel: areaLevel.value };
  const drop = chosen.value;
  return (
    drop && {
      baseType: drop.baseType,
      itemClass: drop.itemClass,
      rarity:
        drop.kind === "unique"
          ? "Unique"
          : drop.kind === "gear"
            ? rarity.value
            : "Normal",
      areaLevel: areaLevel.value,
      itemLevel: areaLevel.value,
      stackSize: Math.max(1, Math.round(Number(stack.value) || 1)),
      quality: 0,
      sockets: 0,
      identified: false,
      mirrored: false,
      corrupted: false,
    }
  );
});
const result = computed(() =>
  item.value && generated.value
    ? simulateItem(generated.value.doc, item.value)
    : undefined,
);
const hidden = computed(() => result.value?.action === "Hide");
const hasMarks = computed(() => {
  const visuals = result.value?.visuals;
  return Boolean(visuals?.sound ?? visuals?.effect ?? visuals?.minimapIcon);
});
/** No chão, o único só mostra a base; moeda empilhada mostra a quantidade. */
const groundName = computed(() => {
  if (!item.value) return "";
  const name = localizedBaseName(item.value.baseType);
  const count = item.value.stackSize ?? 1;
  return count > 1 ? `${count}x ${name}` : name;
});

const byLevel = computed(() => {
  const drop = item.value;
  if (!drop) return [];
  return STRICTNESS_NAMES.flatMap((_, index) => {
    const level = index as StrictnessLevel;
    const doc =
      level === overrides.value.strictness
        ? generated.value?.doc
        : documentAtStrictness(level);
    return doc
      ? [{ level, hidden: simulateItem(doc, drop).action === "Hide" }]
      : [];
  });
});

const titles = computed(() =>
  generated.value ? sectionTitles(generated.value.doc) : new Map(),
);
function describe(block: FilterBlock): string {
  const section =
    (locale.value === "pt" ? filterSections[block.section] : undefined) ??
    titles.value.get(block.section) ??
    block.section;
  if (!block.type) return section;
  const { sample, text } = labelOf(catalogTier(block), item.value?.baseType);
  return `${section}: ${sample}, ${text}`;
}
const decided = computed(() => {
  const block = result.value?.decidedBy;
  return block ? describe(block) : "";
});
/** Só regra com nome próprio guarda ajuste; as soltas mudam de lugar entre versões. */
const canChange = computed(() => Boolean(result.value?.decidedBy?.type));
function toggleRule() {
  const key = result.value?.decidedBy?.key;
  if (key) setTierOverride(key, { visible: hidden.value });
}

function onPaste(event: ClipboardEvent) {
  const text = event.clipboardData?.getData("text") ?? "";
  // Uma linha só é a pessoa colando um nome na busca.
  if (!text.trim().includes("\n")) return;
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
.lf-test {
  display: grid;
  gap: var(--ext-space-3);
}
.lf-test p,
.lf-test h4 {
  margin: 0;
}
.lf-test__muted {
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.lf-test__error {
  color: var(--ext-verdict-skip);
}
.lf-test__search {
  width: 100%;
  font-size: 1rem;
}
.lf-test__chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-2);
}
.lf-test__chips small {
  color: var(--ext-muted);
}
.lf-test__chips [data-unique] {
  color: var(--ext-rarity-unique);
}
.lf-test__settings {
  display: flex;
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
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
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
.lf-test__answer {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--ext-space-3);
}
.lf-test__answer > div {
  display: grid;
  flex: 1 1 20rem;
  gap: var(--ext-space-1);
}
.lf-test h4 {
  color: var(--ext-gold);
  font: normal var(--ext-text-box) var(--ext-font-display);
}
.lf-test__answer h4 {
  color: var(--ext-verdict-run);
}
.lf-test__answer h4[data-hidden="true"] {
  color: var(--ext-verdict-skip);
}
.lf-test__levels [data-hidden="true"] > .ext-piece__art {
  opacity: 0.4;
  filter: grayscale(1);
}
</style>
