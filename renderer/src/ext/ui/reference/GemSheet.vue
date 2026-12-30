<template>
  <AppDetailHeader
    :image="gem.icon"
    :title="gem.label"
    :note="gem.label === gem.gem.name ? undefined : gem.gem.name"
  />
  <section class="ext-part">
    <AppKeyValueList :facts="facts" />
    <p>{{ gem.description }}</p>
  </section>
  <section
    v-if="use.length"
    class="ext-part"
    :data-tone="inUse.has(gem.gem.name) ? 'goal' : 'soft'"
  >
    <h4>{{ t("reference.gems.in_build") }}</h4>
    <p v-for="line in use" :key="line">{{ line }}</p>
  </section>
  <BuildHint what="gems" />
  <div class="ext-part ext-gems__acts">
    <BuyButton :item="gem.gem.name" kind="gem" :label="t('uniques.buy')" />
    <AppButton
      v-if="!gem.gem.support && !gem.gem.cannotBeSupported"
      small
      :label="t('reference.gems.see_supports')"
      @click="emit('supports', gem.gem.name)"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { localGemName } from "../../adapters/ee2-data/gem-text";
import { AppButton, AppDetailHeader, AppKeyValueList } from "../components";
import { useExtI18n } from "../i18n";
import BuildHint from "../missing/BuildHint.vue";
import BuyButton from "../trade/BuyButton.vue";
import type { GemRow, GemUseMap } from "./use-gems";

/** A ficha da gema: dados, descrição e onde a build a usa. */
const props = defineProps<{ gem: GemRow; inUse: GemUseMap }>();
const emit = defineEmits<{ supports: [skill: string] }>();
const { t } = useExtI18n();

const facts = computed(() => {
  const row = props.gem;
  const label = (key: string) => t(`reference.gems.${key}`);
  return [
    {
      label: label("tier"),
      value: row.gem.tier
        ? [t("reference.gems.cut_level", [row.gem.tier]), row.groups]
            .filter(Boolean)
            .join(", ")
        : row.cutAs && t("reference.gems.cut_as", [row.cutAs]),
    },
    { label: label("kind"), value: row.kind },
    { label: label("tag_list"), value: row.tags },
    { label: label("needs"), value: row.weapons },
  ];
});
/** Sem build nem guia não há o que dizer. */
const use = computed(() => {
  if (!props.inUse.size) {
    return [];
  }

  const found = props.inUse.get(props.gem.gem.name);

  if (!found) {
    return [t("reference.gems.use.none")];
  }

  return found.map(({ from, skill, level }) =>
    skill
      ? t(`reference.gems.use.${from}_support`, [localGemName(skill)])
      : t(`reference.gems.use.${from}_skill`, [level]),
  );
});
</script>

<style scoped>
.ext-gems__acts {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-2);
}
</style>
