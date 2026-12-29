<template>
  <header
    class="ext-quality__header"
    :class="{ 'ext-banner ext-banner--compact': !embedded }"
  >
    <slot name="title" />
    <p v-if="item.isUnidentified" class="ext-quality__muted">
      {{ t("quality.unidentified") }}
    </p>
    <!-- A faixa do topo já deu a resposta: aqui fica só o que ela não diz. -->
    <p v-else-if="answeredAbove && pieceNote" class="ext-quality__muted">
      {{ pieceNote }}
    </p>
    <ItemAnswer
      v-else-if="answer && !answeredAbove"
      :quiet="embedded"
      :tone="answer.tone"
      :headline="answer.headline"
      :pills="embedded ? [] : pills"
      :unique-note="pieceNote"
      :explain-title="explain?.title"
      :explain-body="explain?.body"
    />
    <!-- Junto do preço, os números já estão na faixa do topo. -->
    <ItemImpact v-if="!embedded" :item="item" class="ext-quality__gain" />
  </header>
</template>

<script setup lang="ts">
import type { ParsedItem } from "@/parser";
import type { AnswerTone } from "../../../core/crafting/item-answer";
import { useExtI18n } from "../../i18n";
import ItemAnswer, { type AnswerPill } from "../ItemAnswer.vue";
import ItemImpact from "../ItemImpact.vue";

defineProps<{
  item: ParsedItem;
  embedded?: boolean;
  /** A faixa do topo já traz a resposta. */
  answeredAbove: boolean;
  pieceNote: string;
  answer?: { tone: AnswerTone; headline: string };
  pills: AnswerPill[];
  explain?: { title: string; body: string };
}>();

const { t } = useExtI18n();
</script>

<style scoped src="./quality-parts.css"></style>

<style scoped>
.ext-quality__gain {
  --gain-align: start;
}
.ext-quality__header {
  --ext-banner: var(--ext-banner-item-quality);
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-2);
}
</style>
