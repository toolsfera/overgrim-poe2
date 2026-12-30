<template>
  <div class="ext-pick-sheet">
    <div v-if="$slots.top" class="ext-pick-sheet__top"><slot name="top" /></div>
    <div class="ext-pick-sheet__cols">
      <div ref="list" class="ext-pick-sheet__list"><slot name="list" /></div>
      <div ref="sheet" class="ext-pick-sheet__sheet"><slot /></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { nextTick, useTemplateRef } from "vue";

/**
 * Lista e ficha: escolhe-se de um lado e lê-se do outro, numa superfície só. As partes se separam
 * pelo tom, sem caixa solta, e a última parte da ficha ocupa a altura que sobrar.
 *
 * `--ext-list` é a largura da lista. Sem espaço para os dois, a ficha desce; chame `reveal()` depois
 * de uma escolha para levar a pessoa até ela.
 */
const list = useTemplateRef("list");
const sheet = useTemplateRef("sheet");

/** Lado a lado, nada se mexe. */
async function reveal() {
  await nextTick();

  if (!list.value || !sheet.value) {
    return;
  }

  const below =
    sheet.value.getBoundingClientRect().top >=
    list.value.getBoundingClientRect().bottom;

  if (below) {
    sheet.value.scrollIntoView({ block: "start" });
  }
}

defineExpose({ reveal });
</script>

<style scoped>
.ext-pick-sheet {
  container-type: inline-size;
  overflow: hidden;
  border-radius: 0 0 var(--ext-radius) var(--ext-radius);
  background: color-mix(in srgb, var(--ext-bg) 72%, var(--ext-panel));
}
.ext-pick-sheet__cols {
  display: grid;
}
.ext-pick-sheet__list {
  min-width: 0;
  background: var(--ext-panel-raised);
}
.ext-pick-sheet__sheet {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
}
/* Em px para não depender do tamanho da letra. */
@container (min-width: 560px) {
  .ext-pick-sheet__cols {
    grid-template-columns: var(--ext-list, clamp(13rem, 26cqi, 18rem)) minmax(
        0,
        1fr
      );
  }
}
</style>
