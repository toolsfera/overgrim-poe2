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
    <AppIcon
      :name="loading ? 'spinner' : icon!"
      :spin="loading"
      v-if="loading || icon"
    />
    <slot
      ><template v-if="!iconOnly">{{ label }}</template></slot
    >
    <AppIcon
      v-if="folds && !iconOnly"
      name="chevron-down"
      class="ext-chevron"
    />
  </component>
</template>

<script setup lang="ts">
import { computed, useAttrs } from "vue";
import type { IconName } from "../../icons/icons";
import AppIcon from "./AppIcon.vue";
/**
 * Botão do addon. Com `href` vira link externo; só com ícone, `label` é a dica e o nome. Com `aria-expanded`,
 * abre e fecha algo: ganha a flecha, que gira.
 */
withDefaults(
  defineProps<{
    label?: string;
    icon?: IconName;
    hint?: string;
    /**
     * O peso: `cta` é o que se veio fazer na tela, um só (o desenho é uma peça, theme/pieces.css);
     * `primary`, a ação de uma seção; sem nada, secundário; `ghost`, atalho e utilidade.
     */
    variant?: "default" | "cta" | "primary" | "ghost" | "danger";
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
const attrs = useAttrs();
const folds = computed(() => attrs["aria-expanded"] !== undefined);
</script>
