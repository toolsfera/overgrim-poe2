<template>
  <AppSection
    :title="t('settings.pieces.title')"
    :intro="t('settings.pieces.intro')"
    :dirty="PIECE_IDS.some(changed)"
  >
    <div v-for="id in PIECE_IDS" :key="id" class="ext-pieces-set">
      <span
        >{{ t(`settings.pieces.${id}`) }}<unsaved-dot :dirty="changed(id)"
      /></span>
      <AppTabs
        :model-value="modelValue[id]"
        :label="t(`settings.pieces.${id}`)"
        :tabs="tabs(id)"
        @update:model-value="
          emit('update:modelValue', { ...modelValue, [id]: $event })
        "
      />
      <SkinSample class="ext-pieces-set__sample" :appearance="only(id)">
        <PieceSample :id="id" />
      </SkinSample>
    </div>
  </AppSection>
</template>

<script setup lang="ts">
import type { AppearanceSettings } from "@ipc/ext/addon-settings";
import { PIECE_IDS, PIECES, type PieceId, type Pieces } from "@ipc/ext/pieces";
import { AppSection, AppTabs } from "../components";
import { useExtI18n } from "../i18n";
import PieceSample from "./PieceSample.vue";
import SkinSample from "./SkinSample.vue";

/** As opções de cada peça visual, cada uma com o seu exemplo: só ele muda até salvar. */
const props = defineProps<{ modelValue: Pieces; saved: AppearanceSettings }>();
const emit = defineEmits<{
  (event: "update:modelValue", value: Pieces): void;
}>();
const { t } = useExtI18n();

const tabs = (id: PieceId) =>
  PIECES[id].map((value) => ({
    value,
    label: t(`settings.pieces.options.${id}.${value}`),
  }));
/** O app como está salvo, com só esta opção trocada. */
const only = (id: PieceId): AppearanceSettings => ({
  ...props.saved,
  pieces: { ...props.saved.pieces, [id]: props.modelValue[id] },
});
const changed = (id: PieceId) =>
  props.saved.pieces[id] !== props.modelValue[id];
</script>

<style scoped>
.ext-pieces-set {
  display: grid;
  grid-template-columns: 11rem minmax(0, 1fr);
  align-items: center;
  gap: var(--ext-space-2) var(--ext-space-3);
}
.ext-pieces-set + .ext-pieces-set {
  margin-top: var(--ext-space-3);
}
.ext-pieces-set__sample {
  grid-column: 1 / -1;
  min-width: 0;
}
</style>
