<template>
  <section class="ext-theme ext-float">
    <header>
      <h2>{{ title }}</h2>
      <AppButton
        icon-only
        small
        variant="ghost"
        :icon="editing ? 'check' : 'edit'"
        :label="t(editing ? 'floating.stash.done' : 'floating.stash.edit')"
        @click="toggleEdit"
      />
    </header>
    <AppInput
      v-if="editing"
      :model-value="config.wmTitle"
      :placeholder="t('floating.stash.title')"
      :aria-label="t('floating.stash.title')"
      @input="rename"
    />

    <ul v-if="config.entries.length" class="ext-float__list">
      <li v-for="entry in config.entries" :key="entry.id">
        <button
          type="button"
          class="ext-float__row"
          :title="t('floating.stash.use', { text: entry.text })"
          @click="emit('search', entry.text)"
        >
          <AppIcon name="search" />
          <span class="ext-float__name">
            {{ entry.name || plain(entry.text) }}
            <small v-if="entry.name">{{ entry.text }}</small>
          </span>
          <kbd v-if="entry.hotkey && config.enableHotkeys">{{
            entry.hotkey
          }}</kbd>
        </button>
        <AppButton
          v-if="editing"
          icon-only
          small
          variant="ghost"
          icon="trash"
          :label="t('floating.stash.remove', [entry.name || entry.text])"
          @click="remove(entry.id)"
        />
      </li>
    </ul>
    <AppEmptyState
      v-else-if="!creating"
      compact
      scene="stash"
      :headline="t('empty_state.stash_headline')"
      :title="t('empty_state.stash_title')"
      :description="t('empty_state.stash_description')"
    >
      <AppButton
        small
        variant="primary"
        icon="plus"
        :label="t('empty_state.stash_create')"
        @click="creating = true"
      />
      <AppButton
        v-if="openWidget"
        small
        variant="ghost"
        icon="wand"
        :label="t('floating.stash.build')"
        :hint="t('floating.stash.build_hint')"
        @click="openWidget('ext-game-search')"
      />
    </AppEmptyState>

    <form
      v-if="editing || creating"
      class="ext-float__form"
      @submit.prevent="add"
    >
      <AppInput
        v-model="draft.text"
        :placeholder="t('floating.stash.text')"
        :aria-label="t('floating.stash.text')"
      />
      <AppInput
        v-model="draft.name"
        :placeholder="t('floating.stash.name')"
        :aria-label="t('floating.stash.name')"
      />
      <AppButton
        type="submit"
        small
        icon="plus"
        :disabled="!draft.text.trim()"
        :label="t('floating.stash.add')"
      />
      <AppButton
        v-if="openWidget"
        small
        variant="ghost"
        icon="wand"
        :label="t('floating.stash.build')"
        :hint="t('floating.stash.build_hint')"
        @click="openWidget('ext-game-search')"
      />
    </form>
    <AppSwitch
      v-if="hasHotkeys"
      :model-value="config.enableHotkeys"
      @update:model-value="setHotkeys"
      >{{ t("floating.stash.hotkeys") }}</AppSwitch
    >
  </section>
</template>

<script lang="ts">
export default { name: "ExtStashSearchPanel" };
</script>

<script setup lang="ts">
import { offerUndo } from "../toast/toast-store";
import { computed, reactive, ref } from "vue";
import { pushHostConfig, saveConfig } from "../../adapters/ee2/config";
import type { StashSearchWidget } from "../../adapters/ee2/overlay";
import {
  AppButton,
  AppEmptyState,
  AppIcon,
  AppInput,
  AppSwitch,
} from "../components";
import { useOpenWidget } from "../composables/use-open-widget";
import { useExtI18n } from "../i18n";

/** Buscas prontas para colar no baú com um clique; dá para criar e apagar aqui mesmo. */
const props = defineProps<{ config: StashSearchWidget }>();
const emit = defineEmits<{ (event: "search", text: string): void }>();
const { t } = useExtI18n();
const openWidget = useOpenWidget();

const editing = ref(false);
const creating = ref(false);
const draft = reactive({ name: "", text: "" });
const title = computed(
  () => props.config.wmTitle || t("floating.stash.untitled"),
);
const hasHotkeys = computed(() =>
  props.config.entries.some((entry) => entry.hotkey !== null),
);
/** As aspas são do jogo (busca exata), não do nome. */
const plain = (text: string) => text.replace(/^"([^"]*)"$/, "$1");

/**
 * O widget é a própria configuração guardada: mudar ele e salvar é como o EE2
 * faz.
 */
function change(edit: (config: StashSearchWidget) => void) {
  edit(props.config);
  saveConfig();
  pushHostConfig();
}

function toggleEdit() {
  if (editing.value && draft.text.trim()) {
    add();
  }

  editing.value = !editing.value;
}

function rename(event: Event) {
  const { value } = event.target as HTMLInputElement;
  change((config) => (config.wmTitle = value));
}

function setHotkeys(enabled: boolean) {
  change((config) => (config.enableHotkeys = enabled));
}

function add() {
  const text = draft.text.trim();

  if (!text) {
    return;
  }

  change((config) => {
    const id = Math.max(0, ...config.entries.map((entry) => entry.id)) + 1;
    config.entries.push({ id, name: draft.name.trim(), text, hotkey: null });
  });
  draft.text = "";
  draft.name = "";
  creating.value = false;
}

function remove(id: number) {
  const before = [...props.config.entries];
  change((config) => {
    config.entries = config.entries.filter((entry) => entry.id !== id);
  });
  offerUndo("search", () => change((config) => (config.entries = before)));
}
</script>

<style src="./floating.css"></style>
<style scoped>
.ext-float__row > i {
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-float__form {
  display: grid;
  gap: var(--ext-space-2);
  justify-items: start;
}
.ext-float__form > .ext-inputbox {
  width: 100%;
}
</style>
