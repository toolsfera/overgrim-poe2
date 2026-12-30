<template>
  <div class="ext-theme ext-toaster" role="status" aria-live="polite">
    <TransitionGroup name="ext-toast">
      <div
        v-if="pobUpdating"
        key="pob-update"
        class="ext-toast ext-toast--info ext-toast--progress"
      >
        <AppIcon name="spinner" spin class="ext-toast__icon" />
        <p class="ext-toast__summary">
          {{ t("build_checker.pob_app.updating") }}
        </p>
      </div>
      <div
        v-for="toast in toasts"
        :key="toast.id"
        class="ext-toast"
        :class="`ext-toast--${toast.severity}`"
        @mouseenter="pauseToast(toast.id)"
        @mouseleave="resumeToast(toast.id)"
      >
        <AppIcon :name="ICONS[toast.severity]" class="ext-toast__icon" />
        <div class="ext-toast__text">
          <p class="ext-toast__summary">
            {{ toast.undo ? tGlobal(toast.summary) : toast.summary }}
          </p>
          <p v-if="toast.detail" class="ext-toast__detail">
            {{ toast.detail }}
          </p>
        </div>
        <AppButton
          v-if="toast.undo"
          icon="undo"
          :label="t('undo.button')"
          @click="undo(toast)"
        />
        <AppButton
          small
          icon-only
          variant="ghost"
          icon="close"
          :label="t('toast.close')"
          @click="dismissToast(toast.id)"
        />
        <span
          v-if="toast.undo"
          class="ext-toast__time"
          :style="{ animationDuration: `${UNDO_MS}ms` }"
          aria-hidden="true"
        />
      </div>
    </TransitionGroup>
    <PobForceDialog />
  </div>
</template>

<script setup lang="ts">
import type { IconName } from "../icons/icons";
import { useI18n } from "vue-i18n";
import { AppButton, AppIcon } from "../components";
import { useExtI18n } from "../i18n";
import PobForceDialog from "../build-checker/PobForceDialog.vue";
import { pobUpdating } from "../build-checker/pob-update";
import {
  dismissToast,
  pauseToast,
  resumeToast,
  toasts,
  UNDO_MS,
  type Toast,
  type ToastSeverity,
} from "./toast-store";

const { t } = useExtI18n();
const { t: tGlobal } = useI18n({ useScope: "global" });

function undo(toast: Toast) {
  dismissToast(toast.id);
  toast.undo?.();
}

const ICONS: Record<ToastSeverity, IconName> = {
  success: "check",
  info: "info",
  warn: "warning",
  error: "close",
};
</script>

<style scoped>
.ext-toaster {
  position: fixed;
  top: 1.25rem;
  right: 1.25rem;
  z-index: 1000;
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-2);
  width: 20rem;
  max-width: calc(100vw - 2.5rem);
  pointer-events: none;
}
/* Quanto falta para o "Desfazer" sumir; para com o mouse em cima, como o relógio dele. */
.ext-toast__time {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: 2px;
  background: var(--tone);
  transform-origin: left;
  animation: ext-toast-time linear forwards;
}
.ext-toast:hover .ext-toast__time {
  animation-play-state: paused;
}
@keyframes ext-toast-time {
  to {
    transform: scaleX(0);
  }
}
.ext-toast {
  position: relative;
  --tone: var(--ext-verdict-run);
  display: flex;
  align-items: flex-start;
  gap: var(--ext-space-3);
  padding: var(--ext-space-3) var(--ext-space-2) var(--ext-space-3)
    var(--ext-space-3);
  border: 1px solid var(--ext-line);
  border-left: 4px solid var(--tone);
  border-radius: var(--ext-radius);
  background: color-mix(
    in srgb,
    oklch(from var(--tone) var(--ext-tint)) 8%,
    var(--ext-panel)
  );
  box-shadow: 0 6px 20px rgb(0 0 0 / calc(0.55 * var(--ext-shade)));
  color: var(--ext-ink);
  font-family: var(--ext-font-body);
  pointer-events: auto;
}
.ext-toast--info {
  --tone: var(--ext-gold);
}
.ext-toast--progress {
  pointer-events: none;
}
.ext-toast--warn {
  --tone: var(--ext-verdict-caution);
}
.ext-toast--error {
  --tone: var(--ext-verdict-skip);
}
.ext-toast__icon {
  margin-top: var(--ext-space-1);
  color: var(--tone);
  font-size: 1rem;
}
.ext-toast__text {
  flex: 1;
  min-width: 0;
}
.ext-toast__summary {
  font-family: var(--ext-font-display);
  font-size: 0.875rem;
  line-height: 1.25rem;
}
.ext-toast__detail {
  margin-top: var(--ext-space-1);
  color: var(--ext-muted);
  font-size: 0.8125rem;
  line-height: 1.125rem;
}

/* Entra deslizando da direita, sai sumindo. */
.ext-toast-enter-active,
.ext-toast-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}
.ext-toast-enter-from {
  opacity: 0;
  transform: translateX(1.5rem);
}
.ext-toast-leave-to {
  opacity: 0;
  transform: translateX(0.75rem);
}
.ext-toast-move {
  transition: transform 0.2s ease;
}
</style>
