<template>
  <!-- O v-show guarda o estado das abas enquanto só os itens fixos aparecem. -->
  <div v-show="!arranging">
    <AppErrorBoundary where="dock" zone><ExtDock /></AppErrorBoundary>
    <AppErrorBoundary where="side-panel" zone
      ><ExtSidePanel
    /></AppErrorBoundary>
  </div>
  <AppErrorBoundary where="decider" zone><ExtDeciderBar /></AppErrorBoundary>
</template>

<script setup lang="ts">
import { inject } from "vue";
import type { WidgetManager } from "../../adapters/ee2/overlay";
import AppErrorBoundary from "../components/feedback/AppErrorBoundary.vue";
import ExtDeciderBar from "../dock/ExtDeciderBar.vue";
import ExtDock from "../dock/ExtDock.vue";
import ExtSidePanel from "../dock/ExtSidePanel.vue";
import { provideOverlayZones } from "./overlay-zones-context";

/**
 * As zonas presas do overlay: painel, coluna lateral e barra inferior, embaixo do menu (que é uma janela
 * do EE2). As medidas de cada tamanho de tela ficam em `overlay-layout.ts` e a folga entre as zonas, em
 * `overlay-zones.ts`. Vem antes das janelas no overlay, porque elas são levadas para dentro destas zonas.
 */
defineProps<{
  /** O overlay mostra só o que fica fixo no jogo. */
  arranging: boolean;
}>();

provideOverlayZones(inject<WidgetManager>("wm")!);
</script>
