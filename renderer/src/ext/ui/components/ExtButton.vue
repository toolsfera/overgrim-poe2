<template>
  <component
    :is="href ? 'a' : 'button'"
    :type="href ? undefined : type"
    :href="href"
    :target="href ? '_blank' : undefined"
    :rel="href ? 'noopener noreferrer' : undefined"
    :disabled="href ? undefined : disabled || loading"
    class="ext-button"
    :class="[
      variant !== 'default' && `ext-button--${variant}`,
      { 'ext-button--sm': small, 'ext-button--icon': iconOnly },
    ]"
    :title="hint ?? (iconOnly ? label : undefined)"
    :aria-label="iconOnly ? label : undefined"
  >
    <ExtIcon
      :name="loading ? 'spinner' : icon!"
      :spin="loading"
      v-if="loading || icon"
    />
    <slot
      ><template v-if="!iconOnly">{{ label }}</template></slot
    >
  </component>
</template>

<script setup lang="ts">
import type { IconName } from "../icons/icons";
import ExtIcon from "./ExtIcon.vue";
/** Botão do addon. Com `href` vira link externo; só com ícone, `label` é a dica e o nome. */
withDefaults(
  defineProps<{
    label?: string;
    icon?: IconName;
    hint?: string;
    /** `primary` é a ação da janela: uma só por tela. O desenho dela é uma peça (theme/pieces.css). */
    variant?: "default" | "primary" | "ghost" | "danger";
    small?: boolean;
    iconOnly?: boolean;
    loading?: boolean;
    disabled?: boolean;
    type?: "button" | "submit";
    href?: string;
  }>(),
  {
    label: undefined,
    icon: undefined,
    hint: undefined,
    variant: "default",
    type: "button",
    href: undefined,
  },
);
</script>
