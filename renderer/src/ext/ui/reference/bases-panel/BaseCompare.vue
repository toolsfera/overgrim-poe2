<template>
  <AppCompareCard
    class="ext-part ext-bases__mine"
    :mine="comparison.piece"
    :goal="comparison.goal"
    :same="!comparison.next"
  >
    <template v-if="comparison.next?.missing" #goal-note>
      <small class="ext-bases__warn">{{ comparison.next.missing }}</small>
    </template>
    <template v-if="comparison.next" #goal-end>
      <BuyButton
        :item="comparison.next.ref"
        kind="base"
        :label="t('reference.bases.buy')"
      />
    </template>
  </AppCompareCard>
</template>

<script setup lang="ts">
import { AppCompareCard } from "../../components";
import { useExtI18n } from "../../i18n";
import BuyButton from "../../trade/BuyButton.vue";
import type { BaseComparison } from "./use-base-comparison";

/** A pergunta da janela: qual é a sua e qual vem depois. */
defineProps<{
  comparison: NonNullable<BaseComparison["mine"]["value"]>;
}>();
const { t } = useExtI18n();
</script>

<style scoped>
.ext-bases__mine {
  --ext-duel-art-wide: 4.5rem;
  display: block;
  padding: 0;
  overflow: hidden;
}
.ext-bases__warn {
  color: var(--ext-verdict-caution);
}
</style>
