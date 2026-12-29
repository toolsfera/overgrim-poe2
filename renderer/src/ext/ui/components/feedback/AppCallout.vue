<template>
  <aside
    v-if="callout"
    class="ext-note ext-note--callout"
    :class="tone !== 'muted' && `ext-note--${tone}`"
    :data-tone="tone"
    :role="tone === 'bad' ? 'alert' : tone === 'warn' ? 'status' : 'note'"
  >
    <AppIcon :name="icon ?? DEFAULT_ICON[tone]" class="ext-note__icon" />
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
import type { IconName } from "../../icons/icons";
import AppIcon from "../ui/AppIcon.vue";

type NoteTone = "muted" | "tip" | "info" | "good" | "warn" | "bad";

const DEFAULT_ICON: Record<NoteTone, IconName> = {
  muted: "tip",
  tip: "tip",
  info: "info",
  good: "check",
  warn: "warning",
  bad: "warning",
};

/** Recado curto: explicação apagada, aviso, erro ou nota destacada (`callout`). */
withDefaults(
  defineProps<{
    text?: string;
    tone?: NoteTone;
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
