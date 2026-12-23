<template>
  <Widget
    :config="{ ...config, anchor }"
    move-handles="none"
    :removable="false"
    :inline-edit="false"
  >
    <ExtFrame>
      <CraftLogPanel />
    </ExtFrame>
  </Widget>
</template>

<script lang="ts">
import type { WidgetSpec } from "@/web/overlay/interfaces";
import { craftLogWindow } from "../../adapters/ee2-config/craft-log-window";
import { CRAFT_LOG_TARGET } from "../../adapters/host/craft-log-hotkey";
import { extKey } from "../i18n";

export default {
  widget: {
    type: CRAFT_LOG_TARGET,
    instances: "single",
    trNameKey: extKey("craft_log.name"),
    initInstance: () => craftLogWindow(),
  } satisfies WidgetSpec,
};
</script>

<script setup lang="ts">
import { computed, inject, onUnmounted, ref } from "vue";
import { MainProcess } from "@/web/background/IPC";
import Widget from "@/web/overlay/Widget.vue";
import type { WidgetManager } from "@/web/overlay/interfaces";
import type { Widget as WidgetConfig } from "@/web/overlay/widgets";
import ExtFrame from "../components/ExtFrame.vue";
import { useExtI18n } from "../i18n";
import { showToast } from "../toast/toast-store";
import { captureCraftItem } from "./craft-log-store";
import CraftLogPanel from "./CraftLogPanel.vue";

/**
 * O item antes e depois de cada orbe. Abre pela tecla, do lado em que o item está, e fecha
 * ao voltar para o jogo, como as janelas de preço e de qualidade.
 */
const props = defineProps<{ config: WidgetConfig }>();
const wm = inject<WidgetManager>("wm")!;
const { t } = useExtI18n();

// A tela anterior pode ter ficado aberta quando o app fechou.
wm.hide(props.config.wmId);

const pressedAt = ref({ x: 1, y: 1 });
const events = MainProcess.onEvent("MAIN->CLIENT::item-text", (e) => {
  if (e.target !== CRAFT_LOG_TARGET) return;
  pressedAt.value = e.position;
  if (captureCraftItem(e.clipboard)) wm.show(props.config.wmId);
  else showToast({ severity: "info", summary: t("craft_log.not_craftable") });
});
onUnmounted(() => events.abort());

/** Encostada no painel do jogo onde o item está: baú à esquerda, inventário à direita. */
const anchor = computed(() => {
  const { width } = wm.size.value;
  const panel = wm.poePanelWidth.value;
  const onInventorySide = pressedAt.value.x > window.screenX + width / 2;
  return {
    pos: onInventorySide ? "tr" : "tl",
    x: ((onInventorySide ? width - panel : panel) / width) * 100,
    y: 5,
  };
});
</script>
