<template>
  <div
    ref="anchor"
    class="ext-impact-sources"
    tabindex="0"
    @keydown.esc="popup?.hide()"
  >
    <slot />
    <div hidden>
      <div ref="content">
        <div class="ext-tooltip__heading">
          {{ t("build_checker.impact.where_items") }}
        </div>
        <ul class="ext-impact-sources__items">
          <li v-for="item in items" :key="item.type">
            <img v-if="item.icon" :src="item.icon" alt="" loading="lazy" />
            <AppIcon v-else name="armour" />
            {{ item.name }}
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import tippy, { type Instance } from "tippy.js";
import "tippy.js/dist/tippy.css";
import "../theme/tooltip.css";
import { onBeforeUnmount, onMounted, ref } from "vue";
import AppIcon from "../components/ui/AppIcon.vue";
import { useExtI18n } from "../i18n";

defineProps<{
  items: { type: string; name: string; icon?: string }[];
}>();

const { t } = useExtI18n();
const anchor = ref<HTMLElement | null>(null);
const content = ref<HTMLElement | null>(null);
let popup: Instance | undefined;

onMounted(() => {
  if (!anchor.value || !content.value) {
    return;
  }

  popup = tippy(anchor.value, {
    content: content.value,
    appendTo: () => document.body,
    popperOptions: { strategy: "fixed" },
    placement: "bottom-start",
    theme: "ext-tooltip impact-mod-sources",
    arrow: false,
    animation: false,
    delay: [180, 0],
    duration: 0,
    maxWidth: "min(28rem, calc(100vw - 1rem))",
    offset: [0, 6],
  });
});
onBeforeUnmount(() => popup?.destroy());
</script>

<style scoped>
.ext-impact-sources {
  cursor: help;
}
.ext-impact-sources:hover {
  background: var(--ext-hover);
}
.ext-impact-sources__items {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--ext-space-1) var(--ext-space-3);
  margin: 0;
  padding: var(--ext-space-2) var(--ext-space-4) var(--ext-space-2);
  text-align: left;
  list-style: none;
}
.ext-impact-sources__items li {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  min-width: 0;
}
.ext-impact-sources__items :is(img, i) {
  flex: none;
  width: 1.75rem;
  height: 1.75rem;
  object-fit: contain;
}
</style>
