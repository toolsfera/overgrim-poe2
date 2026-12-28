<template>
  <Teleport to="body">
    <div
      v-if="target"
      class="ext-theme ext-trade"
      @mousedown.self="close"
      @wheel.stop
    >
      <section
        ref="box"
        class="ext-trade__box"
        role="dialog"
        aria-modal="true"
        tabindex="-1"
        :aria-label="title"
      >
        <header class="ext-trade__header">
          <img v-if="info?.icon" :src="info.icon" alt="" />
          <div class="ext-trade__title">
            <h2>{{ title }}</h2>
            <span v-if="english">{{ english }}</span>
          </div>
          <ExtButton
            icon-only
            variant="ghost"
            icon="close"
            :label="t('toast.close')"
            @click="close"
          />
        </header>

        <div class="ext-trade__travel">
          <ExtSwitch
            v-model="travelOn"
            :title="t('trade_dialog.travel_hint')"
            >{{ t("trade_dialog.travel") }}</ExtSwitch
          >
          <span v-if="!travelOn">{{ t("trade_dialog.travel_hint") }}</span>
        </div>

        <GuideUpgradeSearch
          v-if="target.kind === 'slot'"
          :key="target.category"
          :category="target.category"
          auto
        />
        <TradeListings v-else :key="listKey" :target="target" />
      </section>
    </div>
  </Teleport>
</template>

<script lang="ts">
export default { name: "ExtTradeDialog" };
</script>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from "vue";
import { AppConfig, pushHostConfig, saveConfig } from "@/web/Config";
import {
  getAddonSettings,
  setAddonSettings,
} from "../../adapters/ee2-config/addon-settings";
import { ExtButton, ExtSwitch } from "../components";
import { useDialog } from "../composables/use-dialog";
import { useLeaveOverlay } from "../composables/use-leave-overlay";
import { useExtI18n } from "../i18n";
import GuideUpgradeSearch from "../pricing/GuideUpgradeSearch.vue";
import { travelEnabled } from "../pricing/hideout-travel";
import TradeListings from "./TradeListings.vue";
import { describeTarget, tradeTarget } from "./trade-store";

/** Anúncios do trade por cima de qualquer janela, para comprar sem perder o que estava lendo. */
const { t } = useExtI18n();
const target = tradeTarget;
const box = ref<HTMLElement | null>(null);

const info = computed(() =>
  target.value && target.value.kind !== "slot"
    ? describeTarget(target.value)
    : undefined,
);
const title = computed(() =>
  target.value?.kind === "slot" ? target.value.title : (info.value?.name ?? ""),
);
const english = computed(() =>
  target.value &&
  target.value.kind !== "slot" &&
  target.value.ref !== title.value
    ? target.value.ref
    : "",
);
const listKey = computed(() =>
  target.value && target.value.kind !== "slot"
    ? `${target.value.kind}:${target.value.ref}:${target.value.itemLevel ?? ""}`
    : "",
);

const travelOn = computed({
  get: () => travelEnabled.value,
  set(on: boolean) {
    const settings = getAddonSettings(AppConfig());
    setAddonSettings(AppConfig(), {
      ...settings,
      priceCheck: { ...settings.priceCheck, travelToHideout: on },
    });
    saveConfig();
    pushHostConfig();
  },
});

function close() {
  target.value = undefined;
}
useLeaveOverlay(close);
useDialog(() => Boolean(target.value), close);
function onKey(event: KeyboardEvent) {
  if (event.key !== "Escape") return;
  event.stopPropagation();
  close();
}
/** Quem tinha o foco antes: volta para ele ao fechar. */
let before: Element | null = null;
watch(
  () => Boolean(target.value),
  (open) => {
    if (open) {
      before = document.activeElement;
      window.addEventListener("keydown", onKey, true);
      nextTick(() => box.value?.focus()).catch(() => undefined);
    } else {
      window.removeEventListener("keydown", onKey, true);
      if (before instanceof HTMLElement) before.focus({ preventScroll: true });
    }
  },
  { immediate: true },
);
onBeforeUnmount(() => window.removeEventListener("keydown", onKey, true));
</script>

<style scoped>
.ext-trade {
  position: fixed;
  inset: 0;
  z-index: 1500;
  display: grid;
  place-items: center;
  background: rgb(0 0 0 / 65%);
}
.ext-trade__box {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-3);
  width: 44rem;
  max-width: calc(100vw - 2rem);
  max-height: calc(100vh - 4rem);
  padding: var(--ext-space-4);
  overflow-y: auto;
  border: 1px solid var(--ext-bronze);
  border-radius: var(--ext-radius);
  outline: 0;
  background: var(--ext-panel-surface);
  color: var(--ext-ink);
  font-family: var(--ext-font-body);
}
.ext-trade__header {
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
}
.ext-trade__header img {
  width: 2.75rem;
  height: 2.75rem;
  object-fit: contain;
}
.ext-trade__title {
  flex: 1;
  min-width: 0;
}
.ext-trade__title h2 {
  margin: 0;
  color: var(--ext-gold);
  font: 1.25rem var(--ext-font-display);
}
.ext-trade__title span,
.ext-trade__travel > span {
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-trade__travel {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-1) var(--ext-space-3);
}
</style>
