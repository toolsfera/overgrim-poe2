<template>
  <section
    v-if="notice"
    class="ext-app-notice"
    :data-level="notice.level"
    role="status"
  >
    <ExtIcon :name="notice.level === 'info' ? 'note' : 'warning'" />
    <div class="ext-app-notice__text">
      <strong>{{ localize(notice.title, locale) }}</strong>
      <span>{{ localize(notice.text, locale) }}</span>
      <a
        v-if="notice.url && notice.level === 'info'"
        class="ext-link"
        :href="notice.url"
        target="_blank"
        rel="noopener"
        >{{ t("app_notices.more") }}</a
      >
    </div>
    <ExtButton
      v-if="notice.url && notice.level !== 'info'"
      :variant="notice.level === 'urgent' ? 'primary' : 'default'"
      :href="notice.url"
      :label="t('app_notices.more')"
    />
    <ExtButton
      variant="ghost"
      icon="close"
      icon-only
      :label="t('app_notices.dismiss')"
      @click="dismissAppNotice"
    />
  </section>
</template>

<script lang="ts">
export default { name: "ExtAppNoticeBar" };
</script>

<script setup lang="ts">
import { ExtButton, ExtIcon } from "../components";
import { localize, useExtI18n } from "../i18n";
import {
  currentAppNotice as notice,
  dismissAppNotice,
} from "./app-notices-store";

/** Faixa no alto do painel com um aviso do projeto. */
const { t, locale } = useExtI18n();
</script>

<style scoped>
.ext-app-notice {
  --tone: var(--ext-verdict-run);
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
  margin: var(--ext-space-2) var(--ext-space-3) 0;
  padding: var(--ext-pad-row);
  border-radius: var(--ext-radius);
  background: color-mix(
    in srgb,
    oklch(from var(--tone) var(--ext-tint)) 14%,
    var(--ext-panel)
  );
}
.ext-app-notice[data-level="attention"] {
  --tone: var(--ext-verdict-caution);
}
.ext-app-notice[data-level="urgent"] {
  --tone: var(--ext-verdict-skip);
}
.ext-app-notice > .ext-icon {
  flex: none;
  color: var(--tone);
  font-size: 1.25rem;
}
.ext-app-notice__text {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  gap: 0 var(--ext-space-3);
  min-width: 0;
  line-height: 1.45;
  overflow-wrap: anywhere;
}
.ext-app-notice__text strong {
  font-weight: 600;
}
.ext-app-notice__text span {
  color: var(--ext-muted);
}
</style>
