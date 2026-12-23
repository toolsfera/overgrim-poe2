<template>
  <!-- [ext] mesma chave do addon (ext/ui/theme/controls.css) -->
  <button
    type="button"
    role="switch"
    class="ext-check"
    :aria-checked="modelValue"
    @click="updateInput"
  >
    <span class="ext-switch__track" :data-checked="modelValue" />
    <slot />
  </button>
</template>

<script lang="ts">
import { defineComponent } from "vue";

export default defineComponent({
  name: "UiToggle",
  emits: ["update:modelValue"],
  props: {
    modelValue: {
      type: Boolean,
      required: true,
    },
  },
  setup(props, ctx) {
    return {
      updateInput() {
        ctx.emit("update:modelValue", !props.modelValue);
      },
    };
  },
});
</script>
