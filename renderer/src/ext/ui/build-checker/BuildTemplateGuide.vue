<template>
  <section v-if="options.length" class="ext-tguide">
    <h3>{{ t("build_checker.start.template.title") }}</h3>
    <p>{{ t("build_checker.start.template.text") }}</p>
    <ExtTabs
      :model-value="templateId"
      :tabs="[{ value: '', label: t('quality.template.none') }, ...options]"
      :label="t('build_checker.start.template.title')"
      @update:model-value="pick(String($event))"
    />
    <template v-if="slots.length">
      <ExtTabs v-model="part" nav :tabs="parts" />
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
  </section>
</template>

<script lang="ts">
export default { name: "ExtBuildTemplateGuide" };
</script>

<script setup lang="ts">
import { computed, ref } from "vue";
import { saveConfig } from "@/web/Config";
import { ExtTabs } from "../components";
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
      ? [{ id, mods: priorities.map((p) => plainPriority(priorityLabel(p))) }]
      : [];
  }),
);
</script>

<style scoped>
.ext-tguide {
  display: grid;
  gap: var(--ext-space-3);
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-tguide h3 {
  margin: 0;
  font: normal var(--ext-text-title) var(--ext-font-display);
}
.ext-tguide p {
  margin: 0;
  color: var(--ext-muted);
}
.ext-tguide ul {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr));
  gap: var(--ext-space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-tguide b {
  color: var(--ext-gold);
  font: 1rem var(--ext-font-display);
}
.ext-tguide ol {
  margin: var(--ext-space-1) 0 0;
  padding-inline-start: 1.25rem;
  list-style: decimal;
  font-size: 0.875rem;
  line-height: 1.5;
}
</style>
