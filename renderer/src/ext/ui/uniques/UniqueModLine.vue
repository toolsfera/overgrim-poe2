<template>
  <span class="ext-uml">
    {{ line.text }}
    <span v-if="line.variant" class="ext-uml__note">({{ line.variant }})</span>
    <span v-if="!line.translated" class="ext-uml__note">{{
      t("crafting.mods.untranslated")
    }}</span>
  </span>
</template>

<script lang="ts">
import { defineComponent, type PropType } from "vue";
import { useExtI18n } from "../i18n";

export interface UniqueModLineView {
  text: string;
  translated: boolean;
  variant: string | null;
}

/** Uma linha de mod de único, no idioma do jogo quando o EE2 tem a tradução. */
export default defineComponent({
  name: "ExtUniqueModLine",
  props: {
    line: {
      type: Object as PropType<UniqueModLineView>,
      required: true,
    },
  },
  setup() {
    const { t } = useExtI18n();
    return { t };
  },
});
</script>

<style scoped>
.ext-uml__note {
  margin-left: var(--ext-space-1);
  color: var(--ext-muted);
  font-size: 0.75rem;
}
</style>
