<template>
  <AppTopicBand
    v-if="options.length"
    class="ext-tguide"
    :title="t('build_checker.start.template.title')"
    :note="t('build_checker.start.template.text')"
  >
    <AppTabs
      :model-value="templateId"
      :tabs="[{ value: '', label: t('quality.template.none') }, ...options]"
      :label="t('build_checker.start.template.title')"
      @update:model-value="pick(String($event))"
    />
    <template v-if="slots.length">
      <AppTabs v-model="part" nav :tabs="parts" />
      <BuildPathGems
        v-if="path && part === 'gems'"
        :path="path"
        :live-stage="liveStage"
      />
      <BuildPathPassives
        v-else-if="path && part === 'passives'"
        :id="templateId"
        :key="templateId"
        :path="path"
      />
      <ul v-if="!path || part === 'gear'">
        <li v-for="slot in slots" :key="slot.id">
          <b>{{ t(`build_checker.start.template.slot.${slot.id}`) }}</b>
          <ol>
            <li v-for="mod in slot.mods" :key="mod">{{ mod }}</li>
          </ol>
        </li>
      </ul>
      <p v-if="!path || part === 'gear'">
        {{ t("build_checker.start.template.where") }}
      </p>
    </template>
  </AppTopicBand>
</template>

<script lang="ts">
export default { name: "ExtBuildTemplateGuide" };
</script>

<script setup lang="ts">
import { computed, ref } from "vue";
import { saveConfig } from "../../adapters/ee2/config";
import { AppTopicBand, AppTabs } from "../components";
import { useExtI18n } from "../i18n";
import { plainPriority, usePriorityLabel } from "../pricing/priority-label";
import BuildPathGems from "./BuildPathGems.vue";
import BuildPathPassives from "./BuildPathPassives.vue";
import { useBuildPath } from "./build-path-store";
import { useModGuide } from "./mod-guide";

/**
 * Para quem ainda não tem build: o caminho do tipo escolhido, com as gemas por nível, o que procurar em cada
 * peça (vale também no Ctrl+D) e as passivas.
 */
const { t } = useExtI18n();
const priorityLabel = usePriorityLabel();
const { options, templateId, template, pickTemplate } = useModGuide(
  () => undefined,
);

const { path, liveStage } = useBuildPath();
const part = ref<"gems" | "gear" | "passives">("gems");
const parts = computed(() =>
  (path.value ? (["gems", "gear", "passives"] as const) : []).map((value) => ({
    value,
    label: t(`build_path.parts.${value}`),
  })),
);

function pick(id: string) {
  pickTemplate(id);
  saveConfig();
}

const SLOT_ORDER = [
  "weapon-caster",
  "weapon-martial",
  "focus",
  "shield",
  "quiver",
  "helmet",
  "body",
  "gloves",
  "boots",
  "amulet",
  "ring",
  "belt",
];
const slots = computed(() =>
  SLOT_ORDER.flatMap((id) => {
    const priorities = template.value?.slots[id];
    return priorities
      ? [
          {
            id,
            mods: priorities.map((priority) =>
              plainPriority(priorityLabel(priority)),
            ),
          },
        ]
      : [];
  }),
);
</script>

<style scoped>
.ext-tguide p {
  margin: 0;
  color: var(--ext-muted);
}
.ext-tguide ul {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr));
  gap: var(--ext-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-tguide ul > li {
  padding: var(--ext-pad-box);
  border-radius: var(--ext-radius);
  background: var(--ext-cell);
}
.ext-tguide b {
  color: var(--ext-gold);
  font: 1rem var(--ext-font-display);
}
.ext-tguide ol {
  margin: var(--ext-space-1) 0 0;
  padding-inline-start: var(--ext-space-5);
  list-style: decimal;
  font-size: 0.875rem;
  line-height: 1.5;
}
</style>
