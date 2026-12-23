<template>
  <ExtSection
    :title="t('settings.pieces.title')"
    :intro="t('settings.pieces.intro')"
    :dirty="PIECE_IDS.some(changed)"
  >
    <div class="ext-pieces-set">
      <div v-for="id in PIECE_IDS" :key="id" class="ext-pieces-set__row">
        <span
          >{{ t(`settings.pieces.${id}`) }}<unsaved-dot :dirty="changed(id)"
        /></span>
        <ExtTabs
          :model-value="modelValue[id]"
          :label="t(`settings.pieces.${id}`)"
          :tabs="tabs(id)"
          @update:model-value="
            emit('update:modelValue', { ...modelValue, [id]: $event })
          "
        />
      </div>
    </div>

    <div class="ext-pieces-set__sample">
      <div class="ext-pieces-set__line">
        <ExtButton
          variant="primary"
          icon="search"
          :label="t('settings.pieces.sample_button')"
        />
        <ExtButton icon="list" :label="t('settings.pieces.sample_other')" />
        <span class="ext-pieces-set__icons">
          <ExtIcon v-for="name in SAMPLE_ICONS" :key="name" :name="name" />
        </span>
      </div>
      <table class="ext-table">
        <tbody>
          <tr v-for="n in 3" :key="n">
            <td>{{ t("settings.pieces.sample_item") }} {{ n }}</td>
            <td class="ext-table__num">{{ n * 4 }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </ExtSection>
</template>

<script setup lang="ts">
import { PIECE_IDS, PIECES, type PieceId, type Pieces } from "@ipc/ext/pieces";
import { ExtButton, ExtIcon, ExtSection, ExtTabs } from "../components";
import { useExtI18n } from "../i18n";
import type { IconName } from "../icons/icons";

/** As opções de cada peça visual, com uma amostra que muda na hora. */
const props = defineProps<{ modelValue: Pieces; before?: Pieces }>();
const emit = defineEmits<{ (e: "update:modelValue", value: Pieces): void }>();
const { t } = useExtI18n();

const SAMPLE_ICONS: IconName[] = [
  "check",
  "close",
  "filter",
  "star",
  "life",
  "fire",
  "cold",
  "lightning",
  "map",
  "craft",
];

const tabs = (id: PieceId) =>
  PIECES[id].map((value) => ({
    value,
    label: t(`settings.pieces.options.${id}.${value}`),
  }));
const changed = (id: PieceId) =>
  props.before !== undefined && props.before[id] !== props.modelValue[id];
</script>

<style scoped>
.ext-pieces-set {
  display: grid;
  gap: var(--ext-space-2);
}
.ext-pieces-set__row {
  display: grid;
  grid-template-columns: 11rem minmax(0, 1fr);
  align-items: center;
  gap: var(--ext-space-3);
}
.ext-pieces-set__sample {
  margin-top: var(--ext-space-3);
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-bronze);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-surface);
}
.ext-pieces-set__line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2) var(--ext-space-3);
}
.ext-pieces-set__icons {
  display: flex;
  gap: var(--ext-space-3);
  color: var(--ext-ink);
  font-size: 1.25rem;
}
</style>
