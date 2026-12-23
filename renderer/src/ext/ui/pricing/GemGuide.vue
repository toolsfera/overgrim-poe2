<template>
  <div v-if="view" class="ext-theme ext-gemguide">
    <p class="ext-gemguide__head">
      <span class="ext-gemguide__kind">{{ view.kind }}</span>
      <span v-if="view.tags" class="ext-gemguide__tags">{{ view.tags }}</span>
    </p>
    <div v-if="openWidget" class="ext-gemguide__actions">
      <button type="button" class="ext-link" @click="openGem">
        {{ t("reference.gems.in_price.open") }}
      </button>
      <button
        v-if="view.supports !== null"
        type="button"
        class="ext-link"
        @click="openSupports"
      >
        {{ t("reference.gems.in_price.supports", [view.supports]) }}
      </button>
    </div>
  </div>
</template>

<script lang="ts">
export default { name: "ExtGemGuide" };
</script>

<script setup lang="ts">
import { computed, ref } from "vue";
import type { ParsedItem } from "@/parser";
import type { Gem } from "../../core/reference/gems";
import { supportsFor } from "../../core/reference/gem-support";
import { loadGems } from "../../adapters/ext-data/load-crafting-data";
import { isKnownGem, localGemName } from "../../adapters/ee2-data/gem-text";
import { useExtI18n } from "../i18n";
import { useOpenWidget } from "../composables/use-open-widget";
import { useGemTagName } from "../reference/gem-tags";
import { gemsState } from "../reference/gems-store";

/** Gema no price check: tier, tags e atalhos para o guia de gemas. */
const props = defineProps<{ item: ParsedItem }>();

const { t } = useExtI18n();
const tagName = useGemTagName();
const openWidget = useOpenWidget();

const isGem = computed(
  () =>
    props.item.info.namespace === "GEM" && isKnownGem(props.item.info.refName),
);
const gems = ref<Gem[]>([]);
if (isGem.value) {
  loadGems()
    .then((r) => {
      if (r.isOk()) gems.value = r.value.filter((g) => isKnownGem(g.name));
    })
    .catch(() => undefined);
}

const gem = computed(() =>
  isGem.value
    ? gems.value.find((g) => g.name === props.item.info.refName)
    : undefined,
);

const view = computed(() => {
  const g = gem.value;
  if (!g) return undefined;
  const kind = g.tier
    ? t(`reference.gems.in_price.${g.support ? "support" : "skill"}`, [g.tier])
    : t("reference.gems.in_price.no_tier");
  return {
    kind,
    tags: g.tags.map(tagName).join(", "),
    supports: g.support ? null : supportsFor(g, gems.value).length,
  };
});

function openGem() {
  if (!gem.value) return;
  gemsState.kind = null;
  gemsState.attribute = null;
  gemsState.supportsFor = null;
  gemsState.query = localGemName(gem.value.name);
  openWidget?.("ext-gems");
}

function openSupports() {
  if (!gem.value) return;
  gemsState.attribute = null;
  gemsState.query = "";
  gemsState.supportsFor = gem.value.name;
  openWidget?.("ext-gems");
}
</script>

<style scoped>
.ext-gemguide {
  margin-bottom: var(--ext-space-3);
  padding: var(--ext-space-2) var(--ext-space-3);
  background: var(--ext-panel-surface);
  font-size: 0.875rem;
}
.ext-gemguide__head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--ext-space-2);
  margin: 0;
}
.ext-gemguide__kind {
  color: var(--ext-gold);
}
.ext-gemguide__tags {
  color: var(--ext-muted);
}
.ext-gemguide__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-3);
  margin-top: var(--ext-space-1);
}
</style>
