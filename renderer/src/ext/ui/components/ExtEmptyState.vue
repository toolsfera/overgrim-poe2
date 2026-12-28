<template>
  <div
    class="ext-empty"
    :class="{ 'ext-empty--compact': compact }"
    role="status"
  >
    <img
      class="ext-empty__art"
      :src="artUrl"
      alt=""
      width="256"
      height="256"
      decoding="async"
    />
    <div class="ext-empty__text">
      <p class="ext-empty__headline">
        {{ headline || t("empty_state.default_headline") }}
      </p>
      <p class="ext-empty__title">{{ title }}</p>
      <p v-if="description" class="ext-empty__desc">{{ description }}</p>
    </div>
    <div v-if="$slots.default" class="ext-empty__actions">
      <slot />
    </div>
  </div>
</template>

<script lang="ts">
export default { name: "ExtEmptyState" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import { skinMemeUrl } from "../../core/skins/skins";
import { useExtI18n } from "../i18n";
import { activeSkinId } from "../theme/use-skin";

/** Estado vazio ou sem resultados, no mesmo clima do painel do site, com arte da skin ativa. */
defineProps<{
  headline?: string;
  title: string;
  description?: string;
  compact?: boolean;
}>();

const { t } = useExtI18n();
const artUrl = computed(() => skinMemeUrl(activeSkinId.value, "empty"));
</script>

<style scoped>
.ext-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--ext-space-3);
  padding: var(--ext-space-5) var(--ext-space-4);
  border: 1px dashed var(--ext-line);
  border-radius: var(--ext-radius);
  background: color-mix(in srgb, var(--ext-well) 70%, transparent);
  text-align: center;
}
.ext-empty--compact {
  gap: var(--ext-space-2);
  padding: var(--ext-space-4) var(--ext-space-3);
}
.ext-empty__art {
  width: 7.5rem;
  height: auto;
  object-fit: contain;
  filter: drop-shadow(0 8px 18px rgb(0 0 0 / 0.55));
  pointer-events: none;
  user-select: none;
}
.ext-empty--compact .ext-empty__art {
  width: 5.5rem;
}
.ext-empty__text {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-1);
  max-width: 24rem;
}
.ext-empty__headline {
  margin: 0;
  color: var(--ext-gold);
  font: normal var(--ext-text-box) / 1.2 var(--ext-font-display);
}
.ext-empty--compact .ext-empty__headline {
  font-size: var(--ext-nav-text);
}
.ext-empty__title {
  margin: 0;
  color: var(--ext-ink);
  font-weight: 600;
  font-size: var(--ext-text-md);
}
.ext-empty__desc {
  margin: 0;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
  line-height: 1.4;
}
.ext-empty__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--ext-space-2);
  margin-top: var(--ext-space-1);
}
</style>
