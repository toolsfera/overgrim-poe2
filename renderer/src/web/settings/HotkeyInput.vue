<template>
  <input
    @keyup="handleKeyup"
    @keydown.prevent
    :placeholder="reservedHint || modelValue || t('settings.no_key')"
    :class="{
      // [ext] sem tecla não é erro; vermelho só para a que o jogo já usa ou a obrigatória
      'placeholder-red-400':
        reservedHint || isReserved || (required && !modelValue),
    }"
    :title="
      isReserved
        ? t('ext.tooltips.hotkey_reserved', { key: modelValue })
        : undefined
    "
    class="font-poe rounded bg-gray-900 px-1 text-center"
  />
</template>

<script lang="ts">
import { computed, defineComponent, PropType, ref } from "vue";
import { useI18n } from "vue-i18n";
import { KeyToCode, hotkeyToString } from "@ipc/KeyToCode";
import { isGameReservedHotkey } from "@ipc/ext/reserved-hotkeys"; // [ext]

export default defineComponent({
  emits: ["update:modelValue"],
  props: {
    modelValue: {
      type: String as PropType<string | null>,
      default: null,
    },
    noModKeys: {
      type: Boolean,
      default: false,
    },
    required: {
      type: Boolean,
      default: false,
    },
  },
  setup(props, ctx) {
    const { t } = useI18n();

    // [ext] o jogo já usa esse atalho: o main não registraria, então recusa
    // aqui e avisa por alguns segundos no próprio campo.
    const isReserved = computed(() => isGameReservedHotkey(props.modelValue));
    const reservedHint = ref("");
    let hintTimer: ReturnType<typeof setTimeout> | undefined;
    function flashReserved(key: string) {
      reservedHint.value = t("ext.tooltips.hotkey_reserved_short", { key });
      clearTimeout(hintTimer);
      hintTimer = setTimeout(() => {
        reservedHint.value = "";
      }, 3500);
    }

    return {
      t,
      isReserved,
      reservedHint,
      handleKeyup(e: KeyboardEvent) {
        e.preventDefault();
        e.stopPropagation();

        if (e.code === "Backspace") {
          if (!props.required) {
            ctx.emit("update:modelValue", null);
          }
          return;
        }

        let { code, ctrlKey, shiftKey, altKey } = e;

        if (code.startsWith("Key")) {
          code = code.slice("Key".length);
        } else if (code.startsWith("Digit")) {
          code = code.slice("Digit".length);
        } else if (e.key === "Cancel" && code === "Pause") {
          code = "Cancel";
        }

        if ((KeyToCode as Record<string, number>)[code]) {
          code = hotkeyToString([code], ctrlKey, shiftKey, altKey);
          if (code.includes("F12")) return;
          if (props.noModKeys && code.includes("+")) return;
          if (isGameReservedHotkey(code)) {
            flashReserved(code);
            return;
          }
          reservedHint.value = "";
          ctx.emit("update:modelValue", code);
        }
      },
    };
  },
});
</script>
