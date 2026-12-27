<template>
  <!-- [ext] mesma caixa do addon (ext/ui/theme/controls.css) -->
  <button
    type="button"
    role="checkbox"
    class="ext-check ext-check--line"
    :aria-checked="modelValue === values[0]"
    @click="updateInput"
  >
    <span class="ext-check__box" :data-checked="modelValue === values[0]" />
    <slot />
  </button>
</template>

<script lang="ts">
import { defineComponent } from "vue";

export default defineComponent({
  name: "UiCheckbox",
  emits: ["update:modelValue"],
  props: {
    modelValue: {},
    values: {
      type: Array,
      default: [true, false],
    },
  },
  setup(props, ctx) {
    return {
      updateInput() {
        const [on, off] = props.values;
        ctx.emit("update:modelValue", props.modelValue === on ? off : on);
      },
    };
  },
});
</script>
