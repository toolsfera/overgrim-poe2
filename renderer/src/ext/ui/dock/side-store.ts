import { ref, shallowRef } from "vue";
import { AppConfig } from "../../adapters/ee2/config";
import type { Widget, WidgetManager } from "../../adapters/ee2/overlay";
import { getAddonSettings } from "../../adapters/ee2-config/addon-settings";
import {
  loadSidePinned,
  saveSidePinned,
} from "../../adapters/storage/side-pinned";
import { isHudLayer } from "../hud/hud-mode";
import { isSideWidgetType } from "./decisor-groups";
import { overlayOpenedByHotkey, UNDOCKED_FLAG } from "./dock-store";
import { defineExtStore } from "../stores/define-ext-store";

type SideCandidate = Pick<
  Widget,
  "wmType" | "wmFlags" | "wmZorder" | "wmWants"
>;

export interface SideMeta {
  editMode?: "inline" | "settings";
  removable?: boolean;
}

export const {
  sidePanel,
  activeSideId,
  sideCollapsed,
  sidePinned,
  sideEditingId,
  decisorHeight,
  sideColumnWidth,
  stepChipOpen,
  sideMeta,
} = defineExtStore("side", {
  scope: "app",
  state: () => ({
    /** Corpo da coluna lateral, onde o widget ativo é teleportado. */
    sidePanel: shallowRef<HTMLElement | null>(null),
    /** Widget lateral focado na coluna. */
    activeSideId: ref<number | null>(null),
    /** Quando true, a coluna lateral está recolhida (ex.: clique na miniatura ativa ou tela estreita). */
    sideCollapsed: ref(false),
    /** Mantém a coluna lateral aberta mesmo quando o widget está vazio. */
    sidePinned: ref(loadSidePinned()),
    /** Widget lateral com edição inline ligada pelo cabeçalho da coluna. */
    sideEditingId: ref<number | null>(null),
    /** Altura medida da barra inferior O Decisor, em px (0 = escondida). */
    decisorHeight: ref(0),
    /** Largura medida da coluna lateral quando visível, em px (0 = recolhida/vazia). */
    sideColumnWidth: ref(0),
    /** Abre ou fecha a faixa da Etapa da build quando ela está recolhida em chip (1680 e notebooks). */
    stepChipOpen: ref(false),
    /** Metadados dos widgets atualmente montados na coluna lateral. */
    sideMeta: ref<Record<number, SideMeta>>({}),
  }),
});

export function setSidePinned(pinned: boolean): void {
  sidePinned.value = pinned;
  saveSidePinned(pinned);
}

function isAllowedInSide(widget: SideCandidate): boolean {
  return (
    !widget.wmFlags.includes("menu::skip") &&
    widget.wmZorder !== "exclusive" &&
    isSideWidgetType(widget.wmType) &&
    (!isHudLayer(widget) || widget.wmType === "item-search")
  );
}

/**
 * Widget vai para a coluna lateral quando o modo painel (V3) e o overlay por tecla estão ativos.
 * Exigir `overlayOpenedByHotkey` garante que `item-search` com preços fixados siga sobre o jogo
 * quando o overlay fecha.
 */
export function isWidgetSided(widget: SideCandidate): boolean {
  return (
    getAddonSettings(AppConfig()).layout.dock &&
    overlayOpenedByHotkey.value &&
    !widget.wmFlags.includes(UNDOCKED_FLAG) &&
    isAllowedInSide(widget)
  );
}

/** Widget de apoio solto manualmente que pode voltar à coluna lateral. */
export function canReside(widget: SideCandidate): boolean {
  return (
    getAddonSettings(AppConfig()).layout.dock &&
    widget.wmFlags.includes(UNDOCKED_FLAG) &&
    isAllowedInSide(widget)
  );
}

/** Volta um widget solto para a coluna lateral e foca nele. */
export function resideWidget(
  setFlag: (wmId: number, flag: string, state: boolean) => void,
  wmId: number,
): void {
  setFlag(wmId, UNDOCKED_FLAG, false);
  sideCollapsed.value = false;
  activeSideId.value = wmId;
}

/** Abre (se fechado), devolve à coluna e foca o widget lateral. */
export function focusSideWidget(
  wm: Pick<WidgetManager, "setFlag" | "show">,
  wmId: number,
): void {
  wm.setFlag(wmId, UNDOCKED_FLAG, false);
  wm.show(wmId);
  activeSideId.value = wmId;
  sideCollapsed.value = false;
}

/** Clique na miniatura de O Decisor: recolhe se já está focado e visível; senão foca. */
export function toggleSideWidget(
  wm: Pick<WidgetManager, "setFlag" | "show">,
  wmId: number,
): void {
  if (activeSideId.value === wmId && !sideCollapsed.value) {
    sideCollapsed.value = true;
    return;
  }
  focusSideWidget(wm, wmId);
}

if (import.meta.hot) {
  import.meta.hot.accept(() => window.location.reload());
}
