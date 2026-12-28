<template>
  <section class="ext-sgs">
    <ExtEmptyState
      v-if="!saved.length"
      scene="search"
      compact
      :headline="t('empty_state.stash_headline')"
      :title="t('game_search.saved_empty')"
    >
      <ExtButton
        small
        variant="primary"
        icon="filter"
        :label="t('game_search.sections.waystone')"
        @click="$emit('build')"
      />
    </ExtEmptyState>
    <template v-else>
      <div class="ext-sgs__head">
        <p class="ext-sgs__muted">{{ t("game_search.hotkeys_hint") }}</p>
        <ExtSwitch
          class="ext-sgs__switch"
          :model-value="hotkeysEnabled"
          @update:model-value="$emit('toggle-hotkeys')"
          >{{ t("game_search.hotkeys_on") }}</ExtSwitch
        >
      </div>
      <ul class="ext-sgs__list">
        <li v-for="s in saved" :key="s.name">
          <div class="ext-sgs__what">
            <span class="ext-sgs__name">{{ s.name }}</span>
            <code class="ext-sgs__code" :title="s.text">{{ s.text }}</code>
          </div>
          <span class="ext-sgs__hotkey">
            <HotkeyInput
              :model-value="s.hotkey"
              class="ext-sgs__key"
              :class="{ 'ext-sgs__key--off': !hotkeysEnabled }"
              :aria-label="t('game_search.hotkey_of', [s.name])"
              :title="t('game_search.hotkey_input_hint')"
              @update:model-value="$emit('hotkey', s.name, $event)"
            />
            <span
              v-if="s.hotkey && repeated.has(s.hotkey)"
              class="ext-sgs__warn"
              >{{ t("game_search.hotkey_repeated") }}</span
            >
          </span>
          <span class="ext-sgs__actions">
            <ExtButton
              icon="paste"
              :hint="t('game_search.paste_hint')"
              :label="t('game_search.paste')"
              @click="$emit('paste', s.text)"
            />
            <ExtButton
              variant="ghost"
              icon="copy"
              icon-only
              :label="t('game_search.copy')"
              @click="$emit('copy', s.text)"
            />
            <ExtButton
              variant="ghost"
              icon="test"
              icon-only
              :label="t('game_search.test')"
              :hint="t('game_search.test_hint')"
              @click="$emit('test', s.text)"
            />
            <ExtButton
              variant="ghost"
              icon="edit"
              icon-only
              :disabled="!s.terms"
              :label="t('game_search.edit')"
              :hint="
                s.terms
                  ? t('game_search.edit')
                  : t('game_search.edit_only_built')
              "
              @click="$emit('edit', s)"
            />
            <ExtButton
              variant="ghost"
              icon="trash"
              icon-only
              :label="t('game_search.remove')"
              @click="$emit('remove', s.name)"
            />
          </span>
        </li>
      </ul>
    </template>
  </section>
</template>

<script lang="ts">
import { computed, defineComponent, type PropType } from "vue";
import HotkeyInput from "@/web/settings/HotkeyInput.vue";
import {
  repeatedHotkeys,
  type SavedGameSearch,
} from "../../core/search/saved-searches";
import { useExtI18n } from "../i18n";
import { ExtButton, ExtEmptyState, ExtSwitch } from "../components";

/** Lista das buscas salvas: colar, copiar, testar, editar, apagar e atalho de cada uma. */
export default defineComponent({
  name: "ExtSavedGameSearches",
  components: { ExtButton, ExtEmptyState, ExtSwitch, HotkeyInput },
  props: {
    saved: { type: Array as PropType<SavedGameSearch[]>, required: true },
    hotkeysEnabled: { type: Boolean, required: true },
  },
  emits: [
    "paste",
    "copy",
    "test",
    "edit",
    "remove",
    "hotkey",
    "toggle-hotkeys",
    "build",
  ],
  setup(props) {
    const { t } = useExtI18n();
    return { t, repeated: computed(() => repeatedHotkeys(props.saved)) };
  },
});
</script>

<style scoped>
.ext-sgs__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-3);
}
.ext-sgs__muted {
  margin: var(--ext-space-1) 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-sgs__empty {
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
  font-size: 0.875rem;
}
.ext-sgs__list {
  display: grid;
  gap: var(--ext-space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-sgs__list li {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 9rem auto;
  align-items: center;
  gap: var(--ext-space-3);
  padding: var(--ext-pad-row);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-sgs__switch {
  flex: none;
}
.ext-sgs__what {
  display: grid;
  min-width: 0;
}
.ext-sgs__name {
  color: var(--ext-ink);
}
.ext-sgs__code {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--ext-muted);
  font-family: ui-monospace, Consolas, monospace;
  font-size: 0.8125rem;
}
.ext-sgs__hotkey {
  display: flex;
  flex-direction: column;
}
/* O campo do EE2 ganha a cara dos campos do addon. */
.ext-sgs__key {
  width: 100%;
  padding: 0.125rem var(--ext-space-1);
  background: var(--ext-bg);
  border: 1px solid var(--ext-field-line);
  border-radius: var(--ext-radius);
  color: var(--ext-ink);
  font-family: var(--ext-font-body);
  font-size: 0.8125rem;
}
.ext-sgs__key::placeholder {
  color: var(--ext-ink);
}
.ext-sgs__key:focus-visible {
  outline: 2px solid var(--ext-gold);
  outline-offset: 1px;
}
.ext-sgs__key--off {
  opacity: var(--ext-dim);
}
.ext-sgs__warn {
  color: var(--ext-verdict-caution);
  font-size: 0.75rem;
}
.ext-sgs__actions {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  white-space: nowrap;
  gap: var(--ext-space-1);
}
</style>
