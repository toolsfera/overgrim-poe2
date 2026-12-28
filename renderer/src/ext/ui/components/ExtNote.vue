<template>
  <aside
    v-if="callout"
    class="ext-note ext-note--callout"
    :class="tone !== 'muted' && `ext-note--${tone}`"
    :role="tone === 'bad' ? 'alert' : 'note'"
  >
    <ExtIcon :name="icon ?? 'tip'" class="ext-note__icon" />
    <div class="ext-note__content">
      <strong v-if="title" class="ext-note__title">{{ title }}</strong>
      <span class="ext-note__body"
        ><slot>{{ text }}</slot></span
      >
    </div>
  </aside>
  <p
    v-else
    class="ext-note"
    :class="tone !== 'muted' && `ext-note--${tone}`"
    :role="tone === 'bad' ? 'alert' : undefined"
  >
    <slot>{{ text }}</slot>
  </p>
</template>

<script setup lang="ts">
import type { IconName } from "../icons/icons";
import ExtIcon from "./ExtIcon.vue";

/** Recado curto: explicação apagada, aviso, erro ou nota destacada (`callout`). */
withDefaults(
  defineProps<{
    text?: string;
    tone?: "muted" | "good" | "warn" | "bad";
    callout?: boolean;
    icon?: IconName;
    title?: string;
  }>(),
  {
    text: undefined,
    tone: "muted",
    callout: false,
    icon: undefined,
    title: undefined,
  },
);
</script>
