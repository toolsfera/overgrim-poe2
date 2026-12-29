<template>
  <Widget
    :config="config"
    edit-mode="inline"
    v-slot="{ isEditing, isMoving }"
    move-handles="top-bottom"
  >
    <!-- [ext] no visual do addon -->
    <AppWindowFrame corners-only>
      <section class="ext-theme ext-float ext-images">
        <header>
          <h2 v-if="!isEditing">{{ title }}</h2>
          <AppInput
            v-else
            v-model="config.wmTitle"
            :placeholder="t('widget.title')"
            :aria-label="t('widget.title')"
          />
        </header>
        <!-- [ext] vazia, diz onde se põe a imagem -->
        <p v-if="!config.images.length && !isEditing" class="ext-float__muted">
          {{ t("ext.pins.no_images") }}
        </p>
        <DndContainer
          tag="div"
          class="flex gap-x-1"
          v-model="config.images"
          item-key="id"
          handle="[data-qa=drag-handle]"
          :animation="200"
          :force-fallback="true"
        >
          <template #item="{ element: img }">
            <div :class="$style.card">
              <FullscreenImage
                :src="img.url"
                :disabled="isEditing || isMoving"
                class="overflow-hidden rounded"
              />
              <AppButton
                v-if="isEditing"
                icon-only
                small
                icon="trash"
                :class="$style.remove"
                :label="t('ext.tooltips.image_remove')"
                @click="remove(img.id)"
              />
              <button
                v-if="isEditing"
                data-qa="drag-handle"
                :class="$style.drag"
                :title="t('ext.tooltips.drag_reorder')"
              >
                <AppIcon name="move" />
              </button>
            </div>
          </template>
          <template #footer v-if="isEditing">
            <div :class="[$style.card, $style.pick]">
              <input
                type="file"
                id="file"
                class="hidden"
                accept="image/*"
                @input="handleFile"
              />
              <label class="ext-button" for="file"
                ><AppIcon name="upload" />{{ t("choose_file") }}</label
              >
            </div>
          </template>
        </DndContainer>
      </section>
    </AppWindowFrame>
  </Widget>
</template>

<script lang="ts">
import type { WidgetSpec, ImageStripWidget } from "../overlay/interfaces";

export default {
  widget: {
    type: "image-strip",
    instances: "multi",
    trNameKey: "image_strip.name",
  } satisfies WidgetSpec,
};
</script>

<script setup lang="ts">
import { computed, inject, nextTick } from "vue";
import { useI18n } from "vue-i18n";
import { Host } from "@/web/background/IPC";
import { WidgetManager } from "./interfaces";

import DndContainer from "vuedraggable";
import Widget from "./Widget.vue";
import { AppButton, AppWindowFrame, AppIcon, AppInput } from "@/ext/ui/components"; // [ext]
import { isDefaultTitle } from "@/ext/ui/dock/widget-icons"; // [ext]
import FullscreenImage from "@/web/ui/FullscreenImage.vue";

const props = defineProps<{
  config: ImageStripWidget;
}>();

const { t } = useI18n();

const wm = inject<WidgetManager>("wm")!;

/** [ext] */
const title = computed(() => {
  const own = props.config.wmTitle;
  return own && !isDefaultTitle(props.config.wmType, own)
    ? own
    : t("image_strip.name");
});

if (props.config.wmFlags[0] === "uninitialized") {
  props.config.wmFlags = ["invisible-on-blur"];
  props.config.anchor = {
    pos: "tc",
    x: Math.random() * (60 - 40) + 40,
    y: Math.random() * (15 - 5) + 5,
  };
  props.config.images = []; // [ext] a imagem de fábrica era uma tabela do PoE1
  nextTick(() => {
    wm.show(props.config.wmId);
  });
}

async function handleFile(e: Event) {
  const target = (e as InputEvent).target as HTMLInputElement;
  try {
    const name = await Host.importFile(target.files![0]);
    props.config.images.push({
      id: Math.max(0, ...props.config.images.map((_) => _.id)) + 1,
      url: name,
    });
  } finally {
    target.value = "";
  }
}

function remove(id: number) {
  props.config.images = props.config.images.filter((_) => _.id !== id);
}
</script>

<style src="@/ext/ui/floating/floating.css"></style>
<style module>
.card {
  position: relative;
  width: 12rem;
  height: 6.5rem;
  padding: var(--ext-space-1);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.pick {
  display: grid;
  place-items: center;
}
.remove {
  position: absolute;
  top: var(--ext-space-1);
  right: var(--ext-space-1);
}
.drag {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  margin: auto;
  border: 1px solid var(--ext-edge);
  border-radius: var(--ext-radius);
  background: var(--ext-panel);
  color: var(--ext-ink);
  cursor: move;
}
</style>
<style scoped>
.ext-images {
  width: auto;
  min-width: 14rem;
}
.ext-images header > .ext-inputbox {
  flex: 1;
}
</style>
