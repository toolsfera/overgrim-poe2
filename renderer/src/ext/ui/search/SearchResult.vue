<template>
  <!-- Preso no pé da janela: o texto muda à vista enquanto a pessoa marca as opções. -->
  <div class="ext-sr">
    <p v-if="!text" class="ext-sr__muted">{{ t("game_search.empty") }}</p>
    <template v-else>
      <div class="ext-sr__text">
        <code class="ext-sr__code">{{ text }}</code>
        <span
          class="ext-sr__length"
          :class="{ 'ext-sr__length--over': tooLong }"
          :title="t('game_search.length', [text.length, limit])"
          >{{ text.length }}/{{ limit }}</span
        >
      </div>
      <p v-if="tooLong" class="ext-sr__over">{{ t("game_search.too_long") }}</p>
      <div class="ext-sr__bar">
        <ExtButton
          variant="primary"
          icon="paste"
          :hint="t('game_search.paste_hint')"
          :label="t('game_search.paste')"
          @click="paste"
        />
        <ExtButton
          variant="ghost"
          :icon="copied ? 'check' : 'copy'"
          :label="copied ? t('game_search.copied') : t('game_search.copy')"
          @click="copy"
        />
        <ExtButton
          variant="ghost"
          icon="test"
          :hint="t('game_search.test_hint')"
          :label="t('game_search.test')"
          @click="$emit('test', text)"
        />
        <form v-if="saving" class="ext-sr__save" @submit.prevent="save">
          <ExtInput
            ref="nameField"
            v-model="saveName"
            class="ext-sr__name"
            :placeholder="t('game_search.save_name')"
            :aria-label="t('game_search.save_name')"
            maxlength="40"
            @keydown.esc.stop="saving = false"
          />
          <ExtButton
            type="submit"
            :disabled="!saveName.trim()"
            :label="t('game_search.save')"
          />
        </form>
        <ExtButton
          v-else
          class="ext-sr__save"
          variant="ghost"
          icon="bookmark"
          :label="t('game_search.save')"
          @click="startSaving"
        />
      </div>
    </template>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, nextTick, ref, watch } from "vue";
import { pasteInGameSearch } from "../../adapters/host/game-search";
import { useExtI18n } from "../i18n";
import { ExtButton, ExtInput } from "../components";

/** Texto montado, tamanho contra o limite do jogo e as ações: colar, copiar, testar, salvar. */
export default defineComponent({
  name: "ExtSearchResult",
  components: { ExtButton, ExtInput },
  props: {
    text: { type: String, required: true },
    limit: { type: Number, required: true },
    /** Nome sugerido no campo de salvar (a busca salva em edição). */
    name: { type: String, default: "" },
  },
  emits: ["save", "test"],
  setup(props, { emit }) {
    const { t } = useExtI18n();
    const saveName = ref(props.name);
    /** O campo do nome só aparece ao clicar em salvar, ou ao editar uma busca que já tem nome. */
    const saving = ref(Boolean(props.name));
    const nameField = ref<InstanceType<typeof ExtInput> | null>(null);
    watch(
      () => props.name,
      (value) => {
        saveName.value = value;
        saving.value = Boolean(value);
      },
    );
    const copied = ref(false);
    return {
      t,
      saveName,
      saving,
      nameField,
      copied,
      startSaving() {
        saving.value = true;
        nextTick(() => nameField.value?.focus()).catch(() => undefined);
      },
      tooLong: computed(() => props.text.length > props.limit),
      paste: () => pasteInGameSearch(props.text),
      copy() {
        navigator.clipboard
          .writeText(props.text)
          .then(() => {
            copied.value = true;
            setTimeout(() => (copied.value = false), 1500);
          })
          .catch(() => undefined);
      },
      save() {
        if (!saveName.value.trim()) return;
        emit("save", { name: saveName.value, text: props.text });
        saveName.value = props.name;
        saving.value = Boolean(props.name);
      },
    };
  },
});
</script>

<style scoped>
.ext-sr {
  position: sticky;
  bottom: 0;
  z-index: 2;
  margin-top: var(--ext-space-3);
  padding: var(--ext-pad-row);
  background: var(--ext-panel-raised);
  border: 1px solid var(--ext-bronze);
  border-radius: var(--ext-radius);
  box-shadow: 0 -0.5rem 1rem rgb(0 0 0 / 0.35);
}
.ext-sr__muted {
  margin: 0;
  color: var(--ext-muted);
}
.ext-sr__text {
  display: flex;
  align-items: flex-start;
  gap: var(--ext-space-3);
}
.ext-sr__code {
  flex: 1;
  min-width: 0;
  max-height: 5.5rem;
  overflow-y: auto;
  color: var(--ext-ink);
  font-family: ui-monospace, Consolas, monospace;
  font-size: 0.8125rem;
  word-break: break-word;
  user-select: all;
}
.ext-sr__bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--ext-space-2);
  margin-top: var(--ext-space-2);
}
.ext-sr__length {
  color: var(--ext-muted);
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
}
.ext-sr__length--over,
.ext-sr__over {
  color: var(--ext-verdict-skip);
}
.ext-sr__over {
  margin: var(--ext-space-1) 0 0;
  font-size: 0.8125rem;
}
.ext-sr__save {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-2);
  margin-left: auto;
}
.ext-sr__name {
  width: 14rem;
}
</style>
