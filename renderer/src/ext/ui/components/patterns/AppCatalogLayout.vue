<template>
  <div class="ext-catalog">
    <div class="ext-catalog__cols" :data-sheet="Boolean($slots.sheet)">
      <div class="ext-catalog__list"><slot /></div>
      <aside
        v-if="$slots.sheet"
        class="ext-catalog__sheet"
        :data-open="open || undefined"
      >
        <AppButton
          class="ext-catalog__close"
          small
          icon-only
          variant="ghost"
          icon="close"
          :label="t('close_sheet')"
          @click="open = false"
        />
        <slot name="sheet" />
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useExtI18n } from "../../i18n";
import AppButton from "../ui/AppButton.vue";

/**
 * Lista comprida com a ficha ao lado, sempre à vista enquanto a lista rola. Na janela estreita não
 * cabem as duas: a ficha sobe do rodapé quando se escolhe uma linha (`open`) e tem como fechar.
 */
const open = defineModel<boolean>("open", { default: false });
const { t } = useExtI18n();
</script>

<style scoped>
.ext-catalog {
  container-type: inline-size;
}
.ext-catalog__cols {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: start;
  gap: var(--ext-space-4);
}
.ext-catalog__list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--ext-space-3);
  min-width: 0;
}
.ext-catalog__sheet {
  position: sticky;
  bottom: 0;
  z-index: 2;
  display: none;
  max-height: min(26rem, 55vh);
  overflow: auto;
  border-radius: var(--ext-radius);
  background: var(--ext-surface);
}
.ext-catalog__sheet[data-open] {
  display: block;
  box-shadow: 0 -0.75rem 1.5rem rgb(0 0 0 / calc(0.7 * var(--ext-shade)));
}
.ext-catalog__close {
  position: sticky;
  top: var(--ext-space-2);
  z-index: 1;
  float: right;
  margin: var(--ext-space-2);
}
@container (min-width: 50rem) {
  .ext-catalog__cols[data-sheet="true"] {
    grid-template-columns: minmax(0, 1fr) var(
        --ext-sheet,
        clamp(19rem, 32cqi, 26rem)
      );
  }
  .ext-catalog__sheet {
    top: calc(var(--ext-sticky-top, 0px) + var(--ext-space-2));
    bottom: auto;
    z-index: auto;
    display: block;
    max-height: 72vh;
  }
  .ext-catalog__sheet[data-open] {
    box-shadow: none;
  }
  .ext-catalog__close {
    display: none;
  }
}
</style>
