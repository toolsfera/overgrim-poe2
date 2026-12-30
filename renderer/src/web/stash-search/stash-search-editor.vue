<template>
  <!-- [ext] refeito com as peças do addon: uma caixa por busca e a prévia dos botões. -->
  <div class="ext-theme ext-stash-ed">
    <label class="ext-stash-ed__title">
      <span>{{ t("widget.title") }}</span>
      <input class="ext-input" v-model="title" />
      <unsaved-dot :obj="configWidget" k="wmTitle" />
    </label>
    <dnd-container
      tag="div"
      class="ext-stash-ed__list"
      v-model="entries"
      item-key="id"
      handle="[data-qa=drag-handle]"
      :animation="200"
      :force-fallback="true"
    >
      <template #item="{ element: entry }">
        <div class="ext-stash-ed__row">
          <button
            type="button"
            class="ext-stash-ed__grip"
            data-qa="drag-handle"
            :title="t('ext.tooltips.drag_reorder')"
          >
            <i class="fas fa-grip-vertical" />
          </button>
          <span>
            <input
              v-model="entry.text"
              class="ext-input"
              :placeholder="t('stash_search.search_text')"
              :aria-label="t('stash_search.search_text')"
              :aria-invalid="entry.text.length > 250"
            />
            <unsaved-dot :obj="entry" k="text" />
          </span>
          <span>
            <input
              v-model="entry.name"
              class="ext-input"
              :placeholder="t('stash_search.friendly_name')"
              :aria-label="t('stash_search.friendly_name')"
            />
            <unsaved-dot :obj="entry" k="name" />
          </span>
          <span>
            <hotkey-input v-model="entry.hotkey" class="ext-stash-ed__key" />
            <unsaved-dot :obj="entry" k="hotkey" />
          </span>
          <AppButton
            icon-only
            variant="ghost"
            icon="trash"
            :label="t('ext.tooltips.remove')"
            @click="removeEntry(entry.id)"
          />
        </div>
      </template>
    </dnd-container>
    <div class="ext-stash-ed__foot">
      <AppButton
        icon="plus"
        :label="t('ext.stash_editor.add')"
        @click="addEntry"
      />
      <!-- [ext] busca removida ou reordenada também é alteração -->
      <unsaved-dot :dirty="entriesChanged" />
    </div>
    <div v-if="preview.length" class="ext-stash-ed__preview">
      <span>{{ t("ext.stash_editor.preview") }}</span>
      <span v-for="(name, i) in preview" :key="i" class="ext-stash-ed__chip">{{
        name
      }}</span>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, computed } from "vue";
import { useI18n } from "vue-i18n";
import DndContainer from "vuedraggable";
import HotkeyInput from "../settings/HotkeyInput.vue";
import { AppButton } from "@/ext/ui/components"; // [ext]
import { configProp, configModelValue } from "../settings/utils.js";
import type { StashSearchWidget } from "./widget.js";
import {
  isListChanged,
  originalOf,
} from "@/ext/ui/settings/unsaved/unsaved-store"; // [ext]

export default defineComponent({
  name: "stash_search.name",
  components: { DndContainer, AppButton, HotkeyInput },
  props: configProp<StashSearchWidget>(),
  setup(props) {
    const { t } = useI18n();

    return {
      t,
      title: configModelValue(() => props.configWidget, "wmTitle"),
      entries: configModelValue(() => props.configWidget, "entries"),
      // [ext] os botões como aparecem no jogo
      preview: computed(() =>
        props.configWidget.entries
          .map((entry) => entry.name || entry.text)
          .filter(Boolean),
      ),
      // [ext] remover/arrastar troca o array inteiro: compara com o original
      entriesChanged: computed(() =>
        isListChanged(
          props.configWidget.entries,
          originalOf(props.configWidget)?.entries ?? null,
        ),
      ),
      removeEntry(id: number) {
        props.configWidget.entries = props.configWidget.entries.filter(
          (_) => _.id !== id,
        );
      },
      addEntry() {
        props.configWidget.entries.push({
          id: Math.max(0, ...props.configWidget.entries.map((_) => _.id)) + 1,
          text: "",
          name: "",
          hotkey: null,
        });
      },
    };
  },
});
</script>

<style scoped>
.ext-stash-ed {
  display: grid;
  gap: var(--ext-space-3);
  padding: var(--ext-space-4);
}
.ext-stash-ed__title {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
}
.ext-stash-ed__title > span {
  color: var(--ext-muted);
}
.ext-stash-ed__title .ext-input {
  width: 18rem;
}
.ext-stash-ed__list {
  display: grid;
  gap: var(--ext-space-1);
}
.ext-stash-ed__row {
  display: grid;
  grid-template-columns: auto minmax(0, 1.4fr) minmax(0, 1fr) 10rem auto;
  align-items: center;
  gap: var(--ext-space-2);
  padding: var(--ext-space-2);
  border: var(--ext-hairline);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-stash-ed__row > span {
  display: flex;
  align-items: center;
  min-width: 0;
}
.ext-stash-ed__row .ext-input,
.ext-stash-ed__key {
  width: 100%;
  min-width: 0;
}
.ext-stash-ed__key {
  min-height: var(--ext-control);
}
.ext-stash-ed__grip {
  padding: var(--ext-space-1);
  color: var(--ext-muted);
  cursor: move;
}
.ext-stash-ed__grip:hover {
  color: var(--ext-gold);
}
.ext-stash-ed__foot {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
}
.ext-stash-ed__preview {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-1) var(--ext-space-2);
  color: var(--ext-muted);
}
.ext-stash-ed__chip {
  padding: 0 var(--ext-space-2);
  border: var(--ext-hairline);
  border-radius: var(--ext-radius);
  background: var(--ext-field);
  color: var(--ext-ink);
}
</style>
