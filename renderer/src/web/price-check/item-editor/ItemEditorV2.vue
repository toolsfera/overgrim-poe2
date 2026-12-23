<template>
  <div class="min-w-96 text-gray-200">
    <!-- [ext] simulador de encaixe no lugar do AugmentEditor -->
    <socket-simulator
      v-if="item && actualItemType === ItemEditorType.Augment"
      :item="item"
    />
    <quality-editor
      v-else-if="actualItemType === ItemEditorType.Catalyst"
      :item="item"
    />
    <div v-else-if="actualItemType === ItemEditorType.AugmentAndCatalyst">
      AAAAA DO BOTH NEED TO ADD IT STILL
    </div>
  </div>
</template>

<script lang="ts">
import { ParsedItem } from "@/parser";
import { computed, defineComponent, PropType } from "vue";
import SocketSimulator from "@/ext/ui/pricing/SocketSimulator.vue"; // [ext]
import QualityEditor from "./QualityEditor.vue";
import { getItemEditorType } from "./item-editor";
import { ItemEditorType } from "@/parser/meta";

export default defineComponent({
  props: {
    item: {
      type: Object as PropType<ParsedItem>,
    },
  },
  components: {
    SocketSimulator,
    QualityEditor,
  },

  setup(props) {
    const actualItemType = computed(() =>
      props.item ? getItemEditorType(props.item) : undefined,
    );

    return {
      actualItemType,
      ItemEditorType,
    };
  },
});
</script>
