<template>
  <section class="ext-theme ext-float" :style="{ width: WIDTHS[size] }">
    <header>
      <AppInput
        v-if="editing"
        :model-value="ownTitle"
        :placeholder="t('floating.stash.title')"
        :aria-label="t('floating.stash.title')"
        @update:model-value="emit('title', String($event))"
      />
      <h2 v-else>{{ title }}</h2>
      <template v-if="editing">
        <AppButton
          icon-only
          small
          variant="ghost"
          icon="minus"
          :disabled="size === 0"
          :label="t('tooltips.notepad_narrower')"
          @click="resize(-1)"
        />
        <AppButton
          icon-only
          small
          variant="ghost"
          icon="plus"
          :disabled="size === WIDTHS.length - 1"
          :label="t('tooltips.notepad_wider')"
          @click="resize(1)"
        />
      </template>
    </header>
    <textarea
      class="ext-input ext-note-text"
      :value="config.notepadBody"
      :disabled="moving"
      :placeholder="t('floating.note.placeholder')"
      :aria-label="title"
      @input="emit('body', ($event.target as HTMLTextAreaElement).value)"
    />
  </section>
</template>

<script lang="ts">
export default { name: "ExtNotepadPanel" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import type { NotepadWidget } from "../../adapters/ee2/overlay";
import { AppButton, AppInput } from "../components";
import { isDefaultTitle } from "../dock/widget-icons";
import { useExtI18n } from "../i18n";

/** Anotações soltas. O lápis da janela abre o título e a largura. */
const props = defineProps<{
  config: NotepadWidget;
  editing: boolean;
  moving: boolean;
}>();
const emit = defineEmits<{
  (event: "title" | "body", value: string): void;
  (event: "size", value: NotepadWidget["notepadSize"]): void;
}>();
const { t } = useExtI18n();

const WIDTHS = ["18rem", "32rem", "48rem"];
const size = computed(() =>
  Math.min(WIDTHS.length - 1, Math.max(0, props.config.notepadSize)),
);
const resize = (value: number) =>
  emit("size", (size.value + value) as NotepadWidget["notepadSize"]);
const ownTitle = computed(() =>
  isDefaultTitle(props.config.wmType, props.config.wmTitle)
    ? ""
    : props.config.wmTitle,
);
const title = computed(() => ownTitle.value || t("floating.note.name"));
</script>

<style src="./floating.css"></style>
<style scoped>
.ext-float header > .ext-inputbox {
  flex: 1;
}
.ext-note-text {
  width: 100%;
  min-height: 9rem;
  max-height: 33vh;
  padding: var(--ext-space-2);
  font: inherit;
  line-height: 1.45;
  resize: none;
  field-sizing: content;
}
</style>
