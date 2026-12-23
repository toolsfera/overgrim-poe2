<template>
  <!-- [ext] mesma caixa do addon (ext/ui/theme/controls.css) -->
  <button
    type="button"
    role="radio"
    class="ext-check"
    :aria-checked="isChecked"
    @click="updateInput"
  >
    <template v-if="!useBgSelection">
      <span
        class="ext-check__box ext-check__box--radio"
        :data-checked="isChecked"
      />
      <slot />
    </template>
    <template v-else>
      <div
        class="rounded px-1 py-0.5"
        :class="{
          'bg-gray-700': isChecked,
        }"
      >
        <slot />
      </div>
    </template>
  </button>
</template>

<script lang="ts">
import { defineComponent, computed } from "vue";

export default defineComponent({
  name: "UiRadio",
  emits: ["update:modelValue"],
  props: {
    value: {
      type: null,
      required: true,
    },
    modelValue: {
      type: null,
      required: true,
    },
    useBgSelection: {
      type: Boolean,
      default: false,
    },
  },
  setup(props, ctx) {
    return {
      isChecked: computed(() => {
        return props.modelValue === props.value;
      }),
      updateInput() {
        ctx.emit("update:modelValue", props.value);
      },
    };
  },
});
</script>
