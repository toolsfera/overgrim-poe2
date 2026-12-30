<template>
  <AppNextActionBanner
    v-if="!saved.length"
    :eyebrow="t('empty_state.stash_headline')"
    :title="t('game_search.saved_start')"
  >
    <p>{{ t("game_search.saved_empty") }}</p>
    <template #actions>
      <AppButton
        variant="primary"
        icon="map"
        :label="t('game_search.waystones')"
        @click="$emit('build', 'waystone')"
      />
      <AppButton
        icon="vendor"
        :label="t('game_search.vendor')"
        @click="$emit('build', 'vendor')"
      />
      <AppButton
        icon="craft"
        :label="t('game_search.builder.title')"
        @click="$emit('build', 'builder')"
      />
    </template>
  </AppNextActionBanner>
  <template v-else>
    <div class="ext-part ext-sgs__head" data-tone="goal">
      <p>{{ t("game_search.hotkeys_hint") }}</p>
      <AppSwitch
        :model-value="hotkeysEnabled"
        @update:model-value="$emit('toggle-hotkeys')"
        >{{ t("game_search.hotkeys_on") }}</AppSwitch
      >
    </div>
    <table class="ext-table ext-table--stack ext-sgs__table">
      <thead>
        <tr>
          <th>{{ t("game_search.tester.search") }}</th>
          <th>{{ t("game_search.builder.kinds.text") }}</th>
          <th>{{ t("game_search.place.label") }}</th>
          <th>{{ t("game_search.hotkey") }}</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="s in saved" :key="s.name">
          <th scope="row">{{ s.name }}</th>
          <td :data-label="t('game_search.builder.kinds.text')">
            <code class="ext-sgs__code">{{ s.text }}</code>
          </td>
          <td :data-label="t('game_search.place.label')">
            {{ s.place ? t(`game_search.place.${s.place}`) : "–" }}
          </td>
          <td :data-label="t('game_search.hotkey')">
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
          </td>
          <td>
            <span class="ext-sgs__actions">
              <AppButton
                variant="primary"
                icon="paste"
                :hint="t('game_search.paste_hint')"
                :label="t('game_search.paste')"
                @click="$emit('paste', s.text)"
              />
              <AppButton
                variant="ghost"
                icon="copy"
                icon-only
                :label="t('game_search.copy')"
                @click="$emit('copy', s.text)"
              />
              <AppButton
                variant="ghost"
                icon="test"
                icon-only
                :label="t('game_search.test')"
                :hint="t('game_search.test_hint')"
                @click="$emit('test', s.text)"
              />
              <AppButton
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
              <AppButton
                variant="ghost"
                icon="trash"
                icon-only
                :label="t('game_search.remove')"
                @click="$emit('remove', s.name)"
              />
            </span>
          </td>
        </tr>
      </tbody>
    </table>
  </template>
</template>

<script lang="ts">
import { computed, defineComponent, type PropType } from "vue";
import HotkeyInput from "../../adapters/ee2/HotkeyInput";
import {
  repeatedHotkeys,
  type SavedGameSearch,
} from "../../core/search/saved-searches";
import { useExtI18n } from "../i18n";
import { AppButton, AppNextActionBanner, AppSwitch } from "../components";

/** Lista das buscas salvas: colar, copiar, testar, editar, apagar e atalho de cada uma. */
export default defineComponent({
  name: "ExtSavedGameSearches",
  components: { AppButton, AppNextActionBanner, AppSwitch, HotkeyInput },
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
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-3);
  border-radius: var(--ext-radius);
}
.ext-sgs__table :is(th, td) {
  padding-block: var(--ext-space-2);
}
.ext-sgs__code {
  color: var(--ext-muted);
  font-family: ui-monospace, Consolas, monospace;
  font-size: var(--ext-text-sm);
  overflow-wrap: anywhere;
}
/* O campo do EE2 ganha a cara dos campos do addon. */
.ext-sgs__key {
  width: 9rem;
  padding: var(--ext-space-1) var(--ext-space-1);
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
