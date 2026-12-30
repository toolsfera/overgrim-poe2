import { ref, shallowRef, type InjectionKey, type Ref } from "vue";
import { AppConfig } from "../../adapters/ee2/config";
import {
  getAddonSettings,
  setAddonSettings,
} from "../../adapters/ee2-config/addon-settings";
import { defineExtStore } from "../stores/define-ext-store";

/**
 * Painel com abas: as janelas grandes do addon abrem nele em vez de soltas na tela.
 * O Widget de cada uma teleporta o conteúdo para `dockPanel` e só a aba ativa aparece.
 */
export const DOCKABLE_TYPES: ReadonlySet<string> = new Set([
  "ext-build-checker",
  "ext-upgrade",
  "ext-currency-exchange",
  "ext-map-session",
  "ext-endgame-castles",
  "ext-endgame",
  "ext-league-mechanics",
  "ext-loot-filter",
  "ext-mods-by-base",
  "ext-essences",
  "ext-omens",
  "ext-augments",
  "ext-lookup",
  "ext-lore",
  "ext-bases",
  "ext-campaign",
  "ext-gems",
  "ext-game-search",
  "ext-stash-guide",
  "ext-unique-ranking",
]);

/**
 * Largura de cada aba, em % da largura da tela, para acompanhar o monitor. Segue o
 * tamanho da janela solta: listas estreitas ficam em um terço da tela e tabelas
 * largas (essências, bases, augments) ganham espaço para não quebrar as colunas.
 */
const DOCK_TAB_WIDTH: Record<string, number> = {
  "ext-build-checker": 36,
  "ext-upgrade": 42,
  "ext-currency-exchange": 42,
  "ext-map-session": 38,
  "ext-endgame-castles": 44,
  "ext-endgame": 62,
  "ext-league-mechanics": 62,
  "ext-loot-filter": 66,
  "ext-unique-ranking": 36,
  "ext-lore": 36,
  "ext-lookup": 38,
  "ext-omens": 50,
  "ext-game-search": 50,
  "ext-stash-guide": 50,
  "ext-campaign": 62,
  "ext-mods-by-base": 64,
  "ext-gems": 66,
  "ext-essences": 66,
  "ext-augments": 70,
  "ext-bases": 70,
};

/** Largura em % da tela que a aba pede; o painel usa a maior entre ela e a do usuário. */
export function dockTabWidth(type: string): number {
  return DOCK_TAB_WIDTH[type] ?? 36;
}

export function isDockableType(type: string): boolean {
  return DOCKABLE_TYPES.has(type);
}

/** O tipo abre no painel agora (é grande e o painel está ligado nas configurações). */
export function isDockedType(type: string): boolean {
  return isDockableType(type) && getAddonSettings(AppConfig()).layout.dock;
}

/** Flag da janela que o usuário tirou do painel: ela abre solta até voltar. */
export const UNDOCKED_FLAG = "ext-undocked";

interface DockCandidate {
  wmType: string;
  wmFlags: string[];
}

/** A janela abre como aba do painel (e não solta na tela). */
export function isWidgetDocked(widget: DockCandidate): boolean {
  return isDockedType(widget.wmType) && !widget.wmFlags.includes(UNDOCKED_FLAG);
}

/** Janela grande que está solta e pode voltar ao painel. */
export function canRedock(widget: DockCandidate): boolean {
  return isDockableType(widget.wmType) && !isWidgetDocked(widget);
}

/**
 * Põe a janela de volta no painel. Se o painel estava desligado nas configurações,
 * liga de novo: as outras janelas grandes que não foram soltas voltam junto.
 */
export function redockWidget(
  setFlag: (wmId: number, flag: string, state: boolean) => void,
  wmId: number,
): void {
  setFlag(wmId, UNDOCKED_FLAG, false);
  const settings = getAddonSettings(AppConfig());

  if (!settings.layout.dock) {
    setAddonSettings(AppConfig(), {
      ...settings,
      layout: { ...settings.layout, dock: true },
    });
  }

  activeDockId.value = wmId;
}

export const { dockPanel, activeDockId, overlayOpenedByHotkey, stripBox } =
  defineExtStore("dock", {
    scope: "app",
    state: () => ({
      /** Corpo do painel, onde o conteúdo das abas é montado. */
      dockPanel: shallowRef<HTMLElement | null>(null),
      /** Widget da aba visível. */
      activeDockId: ref<number | null>(null),
      /**
       * O overlay foi aberto pela tecla do overlay (Shift+Space), e não pelo Ctrl+D ou pelo
       * mouse entrando na janela de preço. Decide o fundo escuro e se o painel fica aberto.
       */
      overlayOpenedByHotkey: ref(false),
      /** Borda de baixo do aviso da build, ao lado do menu, para o painel não ficar por cima dele. */
      stripBox: shallowRef<{
        left: number;
        right: number;
        top: number;
        bottom: number;
      } | null>(null),
    }),
  });

/** Dentro do painel: a moldura (AppWindowFrame) da janela não se desenha de novo. */
export const DOCKED_KEY: InjectionKey<Ref<boolean>> = Symbol("ext-docked");

// Modo dev: trocar este módulo no hot reload zera `dockPanel` e as janelas voltam a
// abrir soltas. Recarrega a página inteira para o painel montar de novo.
if (import.meta.hot) {
  import.meta.hot.accept(() => window.location.reload());
}
