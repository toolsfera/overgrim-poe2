<template>
  <div class="lf-style" :class="{ 'lf-style--open': open }">
    <div class="lf-style__head">
      <component :is="as" :class="as === 'h3' ? 'hl-title' : 'lf-style__name'"
        >{{ title }}<span class="hl-count">{{ count }}</span></component
      >
      <AppButton
        small
        variant="ghost"
        icon="palette"
        :class="{ 'lf-style__changed': changed }"
        :aria-expanded="open"
        :label="open ? t('loot_filter.look.close') : editLabel"
        @click="open = !open"
      />
    </div>
    <p v-if="help" class="hl-note">{{ help }}</p>
    <div v-if="open" class="lf-style__editor">
      <div class="lf-style__head">
        <ItemLabel :text="sample" :visuals="visuals" />
        <AppButton
          v-if="changed"
          small
          variant="ghost"
          icon="undo"
          :label="resetLabel"
          @click="emit('edit', 'reset')"
        />
      </div>
      <AppCallout :text="note" />
      <VisualEditor
        :visuals="visuals"
        @change="emit('edit', { set: $event })"
        @clear="emit('edit', { clear: $event })"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import type { FilterVisuals } from "../../core/loot-filter/types";
import { AppButton, AppCallout } from "../components";
import { useExtI18n } from "../i18n";
import ItemLabel from "./ItemLabel.vue";
import type { VisualEdit } from "./loot-filter-store";
import VisualEditor from "./VisualEditor.vue";

/**
 * Título de uma lista de destaques com o estilo dela. Fechado é só o título e um botão: os
 * itens logo abaixo já mostram como fica. O editor é o mesmo da aba Personalizar.
 */
defineProps<{
  as: "h3" | "h4";
  title: string;
  count: number;
  help?: string;
  sample: string;
  visuals: FilterVisuals;
  changed: boolean;
  editLabel: string;
  resetLabel: string;
  note: string;
}>();
const emit = defineEmits<{ (event: "edit", edit: VisualEdit): void }>();
const { t } = useExtI18n();
const open = ref(false);
</script>

<style scoped src="./highlights.css"></style>
<style scoped>
.lf-style__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-1) var(--ext-space-2);
}
.lf-style__name {
  margin: 0;
  color: var(--ext-ink);
  font: 0.9rem var(--ext-font-body);
}
.lf-style__changed {
  color: var(--ext-gold);
}
.lf-style__editor {
  display: grid;
  gap: var(--ext-space-2);
  margin-top: var(--ext-space-2);
}
</style>
