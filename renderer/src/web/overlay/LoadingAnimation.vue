<template>
  <Transition name="ext-attach">
    <div v-if="show" class="ext-theme ext-attach-wrap">
      <div class="ext-attach">
        <span
          class="ext-attach__line ext-attach__line--top"
          aria-hidden="true"
        />
        <span
          class="ext-attach__line ext-attach__line--bottom"
          aria-hidden="true"
        />
        <span class="ext-attach__emblem">
          <img :src="emblemUrl" alt="" draggable="false" />
        </span>
        <div class="ext-attach__text">
          <div class="ext-attach__title">{{ APP_NAME }}</div>
          <p class="ext-attach__sub">{{ t("app_is_ready") }}</p>
          <span v-if="overlayKey" class="ext-attach__hint">{{
            overlayKey
          }}</span>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { computed, shallowRef } from "vue";
import { useI18n } from "vue-i18n";
import { Host } from "@/web/background/IPC";
import { AppConfig } from "@/web/Config";
import { APP_NAME } from "@ipc/ext/brand"; // [ext]
import { skinEmblemUrl } from "@/ext/core/skins/skins"; // [ext]
import { activeSkinId } from "@/ext/ui/theme/use-skin"; // [ext]

const { t } = useI18n();

const show = shallowRef(false);
const emblemUrl = computed(() => skinEmblemUrl(activeSkinId.value));
const overlayKey = computed(() => {
  try {
    return AppConfig().overlayKey || "";
  } catch {
    return "";
  }
});

Host.onEvent("MAIN->OVERLAY::overlay-attached", () => {
  if (!show.value && AppConfig().showAttachNotification) {
    show.value = true;
    setTimeout(() => {
      show.value = false;
    }, 2500);
  }
});
</script>

<style scoped>
.ext-attach-wrap {
  position: absolute;
  inset-inline: 0;
  bottom: 20%;
  display: flex;
  justify-content: center;
  pointer-events: none;
  user-select: none;
}

.ext-attach {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1.25rem;
  min-width: min(34rem, 88vw);
  padding: 1rem 4.75rem 1rem 3.75rem;
  background: linear-gradient(
    90deg,
    transparent 0%,
    color-mix(in srgb, var(--ext-bg) 90%, transparent) 16%,
    color-mix(in srgb, var(--ext-panel) 96%, transparent) 50%,
    color-mix(in srgb, var(--ext-bg) 90%, transparent) 84%,
    transparent 100%
  );
}

.ext-attach__line {
  position: absolute;
  inset-inline: 0;
  height: 1px;
  pointer-events: none;
  background: linear-gradient(
    90deg,
    transparent 0%,
    color-mix(in srgb, var(--ext-bronze) 65%, transparent) 22%,
    color-mix(in srgb, var(--ext-gold) 42%, transparent) 50%,
    color-mix(in srgb, var(--ext-bronze) 65%, transparent) 78%,
    transparent 100%
  );
}

.ext-attach__line--top {
  top: 0;
}

.ext-attach__line--bottom {
  bottom: 0;
}

.ext-attach__emblem {
  position: relative;
  display: grid;
  flex: none;
  place-items: center;
  width: 4.5rem;
  height: 4.5rem;
  margin: -1.15rem 0;
}

.ext-attach__emblem::before {
  position: absolute;
  inset: -0.75rem;
  background: radial-gradient(
    circle,
    color-mix(in srgb, var(--ext-glow) 46%, transparent),
    transparent 64%
  );
  content: "";
  pointer-events: none;
}

.ext-attach__emblem img {
  position: relative;
  width: 100%;
  height: 100%;
  object-fit: contain;
  filter: drop-shadow(0 8px 18px rgb(0 0 0 / 0.95));
}

.ext-attach__text {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.ext-attach__title {
  color: var(--ext-gold);
  font: normal 1.45rem / 1.05 var(--ext-font-display);
  letter-spacing: 0.11em;
  text-shadow: 0 2px 10px rgb(0 0 0 / 0.9);
}

.ext-attach__sub {
  margin: 0;
  color: var(--ext-ink);
  font: normal 0.92rem / 1.3 var(--ext-font-body);
}

.ext-attach__hint {
  color: color-mix(in srgb, var(--ext-muted) 76%, transparent);
  font: normal 0.78rem / 1.25 var(--ext-font-body);
}

.ext-attach-enter-active {
  transition:
    opacity 240ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
}

.ext-attach-leave-active {
  transition:
    opacity 260ms ease-in,
    transform 260ms ease-in;
}

.ext-attach-enter-from {
  opacity: 0;
  transform: translateY(10px);
}

.ext-attach-leave-to {
  opacity: 0;
  transform: translateY(8px);
}
</style>
