<template>
  <figure class="lf-preview">
    <figcaption class="lf-preview__caption">
      <strong>{{ t("loot_filter.preview_title") }}</strong>
      <span>
        {{
          t("loot_filter.preview_visible", { visible, total: examples.length })
        }}
      </span>
    </figcaption>
    <AppTabs
      v-model="where"
      :label="t('loot_filter.preview_where')"
      :tabs="[
        {
          value: 'campaign',
          label: t('loot_filter.preview_campaign', [campaignLevel]),
        },
        {
          value: 'endgame',
          label: t('loot_filter.preview_endgame', [PREVIEW_AREA_LEVEL]),
        },
      ]"
    />
    <ul class="lf-preview__scene">
      <li v-for="item in examples" :key="item.baseType">
        <ItemLabel
          v-if="item.action !== 'Hide'"
          :visuals="item.visuals"
          :text="exampleName(item)"
          ground
        />
      </li>
    </ul>
    <p class="lf-preview__hint">
      {{ t("loot_filter.preview_hint", { area: areaLevel }) }}
    </p>
    <p
      v-if="where === 'campaign' && level < CAMPAIGN_STRICT_FROM"
      class="lf-preview__campaign"
    >
      {{
        t("loot_filter.preview_campaign_note", {
          max: CAMPAIGN_MAX_LEVEL,
          name: t(`loot_filter.level_${CAMPAIGN_STRICT_FROM}`),
        })
      }}
    </p>
    <AppCollapsible
      :label="t('loot_filter.preview_compare')"
      @toggle="comparing = ($event.target as HTMLDetailsElement).open"
    >
      <div class="lf-preview__scroll">
        <table class="ext-table lf-preview__comparison">
          <thead>
            <tr>
              <th scope="col">{{ t("loot_filter.preview_item") }}</th>
              <th
                v-for="column in comparison"
                :key="column.level"
                scope="col"
                :title="t(`loot_filter.level_${column.level}`)"
                :class="{ 'lf-preview__selected': column.level === level }"
              >
                {{ column.level }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(item, index) in examples" :key="item.baseType">
              <th scope="row">{{ exampleName(item) }}</th>
              <td
                v-for="column in comparison"
                :key="column.level"
                :class="{ 'lf-preview__selected': column.level === level }"
                :title="actionText(column.examples[index].action)"
              >
                <AppIcon
                  :name="icons[column.examples[index].action]"
                  :class="{
                    'lf-preview__shown':
                      column.examples[index].action !== 'Hide',
                  }"
                />
                <span class="sr-only">{{
                  actionText(column.examples[index].action)
                }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </AppCollapsible>
  </figure>
</template>

<script setup lang="ts">
import type { IconName } from "../icons/icons";
import { computed, ref } from "vue";
import { ITEM_BY_REF } from "@/assets/data";
import { localizedBaseName } from "../../adapters/ee2-data/weapon-class";
import {
  CAMPAIGN_MAX_LEVEL,
  CAMPAIGN_STRICT_FROM,
  PREVIEW_AREA_LEVEL,
  simulateStrictnessExamples,
} from "../../core/loot-filter/strictness-examples";
import {
  STRICTNESS_NAMES,
  type BlockAction,
  type FilterDocument,
  type StrictnessLevel,
} from "../../core/loot-filter/types";
import { AppCollapsible, AppIcon, AppTabs } from "../components";
import { useExtI18n } from "../i18n";
import { campaignLive } from "../reference/campaign-live";
import ItemLabel from "./ItemLabel.vue";

const props = defineProps<{
  level: StrictnessLevel;
  document: FilterDocument;
  documentAtLevel: (level: StrictnessLevel) => FilterDocument | null;
}>();
const { t } = useExtI18n();
/** Área de agora, na campanha; fora dela, uma do meio do caminho. */
const inCampaign = computed(
  () =>
    campaignLive.fightLevel > 0 &&
    campaignLive.fightLevel <= CAMPAIGN_MAX_LEVEL,
);
const campaignLevel = computed(() =>
  inCampaign.value ? campaignLive.fightLevel : 35,
);
const where = ref<"campaign" | "endgame">(
  inCampaign.value ? "campaign" : "endgame",
);
const areaLevel = computed(() =>
  where.value === "campaign" ? campaignLevel.value : PREVIEW_AREA_LEVEL,
);
const examples = computed(() =>
  simulateStrictnessExamples(props.document, areaLevel.value),
);
const visible = computed(
  () => examples.value.filter((item) => item.action !== "Hide").length,
);
const comparing = ref(false);
const comparison = computed(() => {
  if (!comparing.value) {
    return [];
  }

  return STRICTNESS_NAMES.flatMap((_, index) => {
    const level = index as StrictnessLevel;

    if (level === props.level) {
      return [{ level, examples: examples.value }];
    }

    const doc = props.documentAtLevel(level);
    return doc
      ? [{ level, examples: simulateStrictnessExamples(doc, areaLevel.value) }]
      : [];
  });
});

const icons: Record<BlockAction, IconName> = {
  Show: "check",
  Hide: "minus",
  Minimal: "dot",
};

function actionText(action: BlockAction) {
  return t(`loot_filter_tabs.simulate.${action.toLowerCase()}`);
}

function exampleName(item: { baseType: string; uniqueName?: string }) {
  if (item.uniqueName) {
    return ITEM_BY_REF("UNIQUE", item.uniqueName)?.[0]?.name ?? item.uniqueName;
  }

  return localizedBaseName(item.baseType);
}
</script>

<style scoped>
.lf-preview__campaign {
  color: var(--ext-verdict-caution);
  font-size: var(--ext-text-sm);
}
.lf-preview {
  container-type: inline-size;
  display: grid;
  gap: var(--ext-space-2);
  margin: 0;
}
.lf-preview__caption {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: var(--ext-space-1) var(--ext-space-3);
  align-items: baseline;
}
.lf-preview__caption strong {
  color: var(--ext-gold);
  font-family: var(--ext-font-display);
  font-weight: normal;
}
.lf-preview__caption span,
.lf-preview__hint {
  color: var(--ext-muted);
  font-size: 0.8rem;
}
.lf-preview__scene {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-template-rows: repeat(4, minmax(2rem, 1fr));
  align-items: center;
  min-height: 12rem;
  margin: 0;
  padding: var(--ext-space-3) max(var(--ext-space-2), 12%);
  gap: var(--ext-space-1) var(--ext-space-3);
  border: 1px solid var(--ext-line);
  background: #251913 url("/images/ext/loot-filter/preview-scene.webp") center
    52% / cover;
  list-style: none;
  --ground-label-max: clamp(11px, 1.6vw, 16px);
}
/* Ao lado das opções o chão é estreito: o nome do item cabe inteiro. */
@container (max-width: 32rem) {
  .lf-preview__scene {
    padding-inline: var(--ext-space-2);
    --ground-label-max: 13px;
  }
}
.lf-preview__scene li {
  min-width: 0;
  text-align: center;
}
.lf-preview__hint {
  margin: 0;
}
.lf-preview__scroll {
  overflow-x: auto;
}
.lf-preview__comparison :is(th, td):not(:first-child) {
  text-align: center;
}
.lf-preview__selected {
  background: var(--ext-panel-raised);
  color: var(--ext-gold);
}
.lf-preview__shown {
  color: var(--ext-gold);
}
</style>
