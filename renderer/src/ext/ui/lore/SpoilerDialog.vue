<template>
  <AppModal
    art="lore"
    width="34rem"
    :title="t('lore.spoiler.title')"
    :intro="what"
    @close="emit('close')"
  >
    <p class="ext-spoiler__text">{{ t("lore.spoiler.text") }}</p>
    <p class="ext-spoiler__saved">{{ t("lore.spoiler.saved") }}</p>
    <template #footer>
      <AppButton :label="t('lore.spoiler.cancel')" @click="emit('close')" />
      <AppButton
        variant="cta"
        :label="t('lore.spoiler.confirm')"
        @click="emit('confirm')"
      />
    </template>
  </AppModal>
</template>

<script lang="ts">
export default { name: "ExtSpoilerDialog" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import type { SpoilerScope } from "../../core/lore/spoiler-consent";
import { AppButton, AppModal } from "../components";
import { useExtI18n } from "../i18n";

/** Antes de contar o que a pessoa ainda não viveu no jogo. */
const props = defineProps<{ scope: SpoilerScope }>();
const emit = defineEmits<{ (event: "close" | "confirm"): void }>();
const { t } = useExtI18n();
const what = computed(() =>
  typeof props.scope === "number"
    ? t("lore.spoiler.act", [props.scope])
    : t(`lore.spoiler.${props.scope}`),
);
</script>

<style scoped>
.ext-spoiler__text,
.ext-spoiler__saved {
  margin: 0;
}
.ext-spoiler__saved {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
</style>
