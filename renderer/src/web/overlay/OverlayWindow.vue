<template>
  <div
    id="overlay-window"
    class="relative isolate h-full w-full overflow-hidden"
    :style="{
      '--game-panel': poePanelWidth.toFixed(4) + 'px',
      '--ext-edge': `${edgePadding()}px`,
    }"
  >
    <!-- <div style="border: 4px solid red; top: 0; left: 0; height: 100%; width: 100%; position: absolute;"></div> -->
    <!-- [ext] z-index: abaixo do que fica por trás das janelas (BEHIND) -->
    <div
      style="
        top: 0;
        left: 0;
        height: 100%;
        width: 100%;
        position: absolute;
        z-index: -20;
      "
      :style="{ background: overlayBackground }"
      @click="handleBackgroundClick"
    ></div>
    <!-- [ext] painel com abas das janelas grandes; antes dos widgets para já existir o destino -->
    <!-- [ext] com as configurações abertas o painel some (v-show guarda o estado das abas) -->
    <div v-show="!arranging">
      <ext-dock v-if="!settingsWindow" />
      <ext-side-panel v-if="!settingsWindow" />
    </div>
    <ext-decider-bar v-if="!settingsWindow" />
    <!-- [ext] avisos curtos no canto direito ("Configurações salvas") -->
    <ext-toaster />
    <template v-for="widget of shownWidgets" :key="widget.wmId">
      <component
        v-if="shouldMount(widget)"
        v-show="isVisible(widget.wmId)"
        :config="widget"
        :id="`widget-${widget.wmId}`"
        :is="registry.getWidgetComponent(widget.wmType)"
      />
    </template>
    <!-- [ext] atalho da busca geral do addon -->
    <ext-overlay-hooks v-if="!settingsWindow" />
    <!-- [ext] o que muda na build nesta etapa do guia -->
    <div v-show="!arranging">
      <build-step-card v-if="!settingsWindow" />
    </div>
    <!-- [ext] o que falta ligar, depois do tour -->
    <first-steps v-if="!settingsWindow" />
    <!-- [ext] troca entre as janelas e só o que fica fixo no jogo -->
    <hud-switch v-if="!settingsWindow" />
    <!-- [ext] espaço reservado em linha para widgets fixos ocultos no jogo -->
    <hud-minimized-tray v-if="!settingsWindow" />
    <!-- [ext] anúncios do trade por cima das janelas -->
    <trade-dialog v-if="!settingsWindow" />
    <!-- [ext] tour de apresentação, por cima de tudo -->
    <tour-overlay v-if="!settingsWindow" />
    <pre
      v-if="showLogs"
      class="widget-default-style mx-auto mt-6 overflow-hidden p-4"
      style="
        max-width: 38rem;
        z-index: 999;
        position: absolute;
        left: 0;
        right: 0;
      "
      >{{ logs }}</pre>
    <loading-animation />
    <!-- [ext] no visual da skin, em vez do azul do EE2 -->
    <div
      v-if="showEditingNotification && !settingsWindow"
      class="ext-theme ext-resume"
      role="status"
    >
      <i18n-t keypath="reopen_settings">
        <kbd>{{ overlayKey }}</kbd>
      </i18n-t>
    </div>
    <!-- <template v-if="isDev">
      <dev-widget text="DEV" />
    </template> -->
    <!-- <div v-show="!gameFocused && !active">
      <div style="right: 24px; bottom: 24px; position: absolute;" class="bg-red-500 p-2 rounded">Game window is not active</div>
    </div> -->
  </div>
</template>

<script lang="ts">
import {
  defineComponent,
  provide,
  reactive,
  shallowRef,
  watch,
  readonly,
  computed,
  onMounted,
  nextTick,
} from "vue";
import { useI18n } from "vue-i18n";
import { Host } from "@/web/background/IPC";
import { Widget, WidgetManager } from "./interfaces";
import { registry } from "./widget-registry.js";
import { AppConfig, saveConfig, pushHostConfig } from "@/web/Config";
import LoadingAnimation from "./LoadingAnimation.vue";
// ---
import { usePoeninja } from "@/web/background/Prices";
import { useLeagues } from "@/web/background/Leagues";
import { useClientLog } from "@/web/client-log/client-log";
import DevWidget from "./DevWidget.vue";
// [ext] escuta o atalho da busca geral do addon
import ExtOverlayHooks from "@/ext/ui/lookup/ExtOverlayHooks";
import ExtDock from "@/ext/ui/dock/ExtDock.vue";
import ExtSidePanel from "@/ext/ui/dock/ExtSidePanel.vue"; // [ext]
import ExtDeciderBar from "@/ext/ui/dock/ExtDeciderBar.vue"; // [ext]
import { overlayOpenedByHotkey } from "@/ext/ui/dock/dock-store"; // [ext]
import BuildStepCard from "@/ext/ui/build-checker/BuildStepCard.vue"; // [ext]
import { stepPushed } from "@/ext/ui/build-checker/stage-step-store"; // [ext]
import TourOverlay from "@/ext/ui/tour/TourOverlay.vue"; // [ext]
import TradeDialog from "@/ext/ui/trade/TradeDialog.vue"; // [ext]
import { xpEditing } from "@/ext/ui/leveling/xp-edit-store"; // [ext]
import ExtToaster from "@/ext/ui/toast/ExtToaster.vue";
import { toasts } from "@/ext/ui/toast/toast-store"; // [ext]
import { pobUpdating } from "@/ext/ui/build-checker/pob-update"; // [ext]
import { isHiddenInGame } from "@/ext/ui/hud/game-widgets"; // [ext]
import { edgePadding } from "@/ext/adapters/ee2-config/addon-settings"; // [ext]
import HudSwitch from "@/ext/ui/hud/HudSwitch.vue"; // [ext]
import HudMinimizedTray from "@/ext/ui/hud/HudMinimizedTray.vue"; // [ext]
import FirstSteps from "@/ext/ui/welcome/FirstSteps.vue"; // [ext]
import {
  BEHIND,
  isOffGame,
  movingHud,
  onlyFixed,
  staysInGame,
} from "@/ext/ui/hud/hud-mode"; // [ext]

type WMID = Widget["wmId"];

export default defineComponent({
  components: {
    LoadingAnimation,
    DevWidget,
    ExtOverlayHooks,
    ExtDock,
    ExtSidePanel, // [ext]
    ExtDeciderBar, // [ext]
    ExtToaster,
    BuildStepCard,
    HudSwitch,
    HudMinimizedTray,
    FirstSteps, // [ext]
    TourOverlay,
    TradeDialog,
  },
  setup() {
    usePoeninja();
    useLeagues().load();
    const { handleLine } = useClientLog();

    const active = shallowRef(!Host.isElectron);
    if (!Host.isElectron) overlayOpenedByHotkey.value = true; // [ext] prévia no navegador mostra o overlay completo
    const gameFocused = shallowRef(false);
    const hideUI = shallowRef(false);
    const showEditingNotification = shallowRef(false);

    watch(active, (active) => {
      if (active) {
        showEditingNotification.value = false;
      }
    });

    const widgets = computed<Widget[]>({
      get() {
        return AppConfig().widgets;
      },
      set(value) {
        AppConfig().widgets = value;
      },
    });

    window.addEventListener("blur", () => {
      nextTick(() => {
        saveConfig();
      });
    });
    window.addEventListener("focus", () => {
      if (Host.isSettingsWindow) return; // [ext]
      Host.sendEvent({
        name: "CLIENT->MAIN::used-recently",
        payload: { isOverlay: Host.isElectron },
      });
    });

    Host.onEvent("MAIN->CLIENT::config-changed", () => {
      // [ext] a janela de configurações só fecha pelo salvar/cancelar dela, não por
      // um salvamento vindo do overlay
      if (Host.isSettingsWindow) return;
      const widget = topmostOrExclusiveWidget.value;
      if (widget.wmType === "settings") {
        hide(widget.wmId);
      }
    });

    // [ext] Configurações pela bandeja. No overlay (jogo aberto) a bandeja manda abrir;
    // na janela própria (jogo fechado) ela abre já com as configurações e fecha junto.
    const settingsWindow = Host.isSettingsWindow;
    function openSettings() {
      const settings = widgets.value.find((w) => w.wmType === "settings");
      if (settings) show(settings.wmId);
    }
    Host.onEvent("MAIN->OVERLAY::open-settings", openSettings);
    const shownWidgets = computed(() =>
      settingsWindow
        ? widgets.value.filter((w) => w.wmType === "settings")
        : widgets.value,
    );
    if (settingsWindow) {
      watch(
        () => widgets.value.find((w) => w.wmType === "settings")?.wmWants,
        (wants) => {
          if (wants === "hide") window.close();
        },
      );
    }

    Host.onEvent("MAIN->OVERLAY::focus-change", (state) => {
      // [ext] fundo escuro só quando o overlay foi aberto pela tecla do overlay
      // (Shift+Space); o foco que vem do Ctrl+D ou do mouse fica sem fundo.
      if (!state.overlay) overlayOpenedByHotkey.value = false;
      else if (!active.value) overlayOpenedByHotkey.value = state.usingHotkey;
      active.value = state.overlay;
      gameFocused.value = state.game;

      if (active.value === false) {
        for (const w of widgets.value) {
          if (w.wmFlags.includes("hide-on-blur")) {
            hide(w.wmId);
          }
        }
      } else {
        for (const w of widgets.value) {
          if (w.wmFlags.includes("hide-on-focus")) {
            hide(w.wmId);
          }
        }
      }
    });
    Host.onEvent("MAIN->OVERLAY::visibility", (e) => {
      hideUI.value = !e.isVisible;
    });

    const lineQueue: string[] = [];
    let processing = false;
    Host.onEvent("MAIN->CLIENT::game-log", (e) => {
      lineQueue.push(...e.lines);
      processQueue();
    });
    function processQueue() {
      if (processing) return;
      processing = true;
      while (lineQueue.length) {
        handleLine(lineQueue.shift()!);
      }
      processing = false;
    }

    onMounted(() => {
      nextTick(() => {
        // [ext] a janela de configurações não conta como uso (o price check segue no overlay)
        if (!settingsWindow) {
          Host.sendEvent({
            name: "CLIENT->MAIN::used-recently",
            payload: { isOverlay: Host.isElectron },
          });
        }
        pushHostConfig();
        if (settingsWindow) openSettings();
      });
    });

    const size = (() => {
      const size = shallowRef({
        width: window.innerWidth,
        height: window.innerHeight,
      });
      window.addEventListener("resize", () => {
        size.value = {
          width: window.innerWidth,
          height: window.innerHeight,
        };
      });
      return readonly(size);
    })();

    function show(wmId: WMID) {
      bringToTop(wmId);
      const topmostWidget = topmostOrExclusiveWidget.value;
      if (topmostWidget.wmZorder === "exclusive") {
        hide(topmostWidget.wmId);
      }
      widgets.value.find((_) => _.wmId === wmId)!.wmWants = "show";
    }

    function hide(wmId: WMID) {
      widgets.value.find((_) => _.wmId === wmId)!.wmWants = "hide";
    }

    function remove(wmId: WMID) {
      widgets.value = widgets.value.filter((_) => _.wmId !== wmId);
    }

    function setFlag(
      wmId: WMID,
      flag: Widget["wmFlags"][number],
      state: boolean,
    ) {
      const widget = AppConfig().widgets.find((_) => _.wmId === wmId)!;
      const hasFlag = widget.wmFlags.includes(flag);
      if (state === false && hasFlag === true) {
        widget.wmFlags = widget.wmFlags.filter((_) => _ !== flag);
        return true;
      }
      if (state === true && hasFlag === false) {
        widget.wmFlags.push(flag);
        return true;
      }
      return false;
    }

    function bringToTop(wmId: WMID) {
      if (wmId === topmostWidget.value.wmId) return;

      const widget = AppConfig().widgets.find((_) => _.wmId === wmId)!;
      if (widget.wmZorder === BEHIND) return; // [ext] fica por trás das janelas
      if (widget.wmZorder !== "exclusive") {
        widget.wmZorder = (topmostWidget.value.wmZorder as number) + 1;
      }
    }

    function create(wmType: Widget["wmType"]) {
      AppConfig().widgets.push({
        wmId: Math.max(0, ...AppConfig().widgets.map((_) => _.wmId)) + 1,
        wmType,
        wmTitle: "",
        wmWants: "hide",
        wmZorder: null,
        wmFlags: ["uninitialized"],
      });
    }

    const editingXp = computed(() => active.value && xpEditing.value); // [ext]
    // [ext] overlay aberto só com o que fica fixo no jogo; uma janela exclusiva passa na frente
    const arranging = computed(
      () =>
        active.value &&
        onlyFixed.value &&
        !AppConfig().widgets.some(
          (w) => w.wmZorder === "exclusive" && w.wmWants === "show",
        ),
    );
    const visibilityState = computed(() => {
      let showExclusive = AppConfig().widgets.find(
        (w) => w.wmZorder === "exclusive" && w.wmWants === "show",
      );
      if (
        !active.value &&
        showExclusive &&
        showExclusive.wmFlags.includes("invisible-on-blur")
      ) {
        showExclusive = undefined;
      }

      return AppConfig().widgets.map((w) => ({
        wmId: w.wmId,
        isVisible: editingXp.value // [ext] só a faixa de experiência, pela tecla dela
          ? w.wmType === "experience-tracker"
          : arranging.value // [ext]
            ? staysInGame(w)
            : hideUI.value
              ? active.value &&
                w.wmWants === "show" &&
                w.wmFlags.includes("ignore-ui-visibility")
              : !active.value &&
                  (w.wmFlags.includes("invisible-on-blur") ||
                    isHiddenInGame(w.wmType)) // [ext] atalho de esconder widgets
                ? false
                : showExclusive
                  ? w === showExclusive
                  : w.wmWants === "show" && // [ext]
                    (!isOffGame(w) ||
                      movingHud.value ||
                      (!active.value && staysInGame(w))),
      }));
    });

    const isOverlayVisible = computed(() => {
      if (!Host.isElectron) return true;
      if (active.value) return true;
      if (showEditingNotification.value) return true;
      if (AppConfig().logKeys) return true;
      if (toasts.value.length || pobUpdating.value) return true; // [ext] resposta de um atalho
      // [ext] avisos da build e da área
      if (stepPushed.value) return true;

      return visibilityState.value.some((w) => w.isVisible);
    });

    watch(
      isOverlayVisible,
      (curr, prev) => {
        if (curr === prev) return;

        Host.sendEvent({
          name: "OVERLAY->MAIN::render-state",
          payload: { shouldShow: curr },
        });
      },
      { immediate: true },
    );

    const topmostWidget = computed<Widget>(() => {
      // guaranteed to always exist because of the 'widget-menu'
      return AppConfig()
        .widgets.filter((w) => w.wmZorder !== "exclusive" && w.wmZorder != null)
        .sort((a, b) => (b.wmZorder as number) - (a.wmZorder as number))[0];
    });

    const topmostOrExclusiveWidget = computed<Widget>(() => {
      const showExclusive = AppConfig().widgets.find(
        (w) => w.wmZorder === "exclusive" && w.wmWants === "show",
      );

      return showExclusive || topmostWidget.value;
    });

    watch(
      topmostOrExclusiveWidget,
      (widget, wasWidget) => {
        showEditingNotification.value = widget.wmType === "settings";
        // TODO: hack, should find a better way to save config
        if (
          wasWidget &&
          wasWidget.wmZorder === "exclusive" &&
          wasWidget.wmType !== "settings"
        ) {
          saveConfig();
        }
      },
      { immediate: false },
    );

    const poePanelWidth = computed(() => {
      if (!Host.isElectron) return 0;
      // sidebar is 986px at Wx1600H
      const ratio = 986 / 1600;
      return size.value.height * ratio;
    });

    provide<WidgetManager>("wm", {
      poePanelWidth,
      size,
      active,
      widgets: computed(() => AppConfig().widgets),
      show,
      hide,
      remove,
      bringToTop,
      create,
      setFlag,
    });

    function handleBackgroundClick() {
      // [ext] clicar fora termina o modo de mover, sem fechar o overlay
      if (movingHud.value) {
        movingHud.value = false;
        return;
      }
      if (AppConfig().overlayAlwaysClose || editingXp.value) {
        Host.sendEvent({
          name: "OVERLAY->MAIN::focus-game",
          payload: undefined,
        });
      } else if (!Host.isElectron) {
        const widget = topmostOrExclusiveWidget.value;
        if (widget.wmZorder === "exclusive") {
          hide(widget.wmId);
        }
      } else if (AppConfig().overlayBackgroundClose) {
        Host.sendEvent({
          name: "OVERLAY->MAIN::focus-game",
          payload: undefined,
        });
      }
    }

    const overlayBackground = computed<string | undefined>(() => {
      if (!active.value || (Host.isElectron && !overlayOpenedByHotkey.value))
        return undefined; // [ext]
      return AppConfig().overlayBackground;
    });

    function isVisible(wmId: Widget["wmId"]): boolean {
      return visibilityState.value.find((_) => _.wmId === wmId)!.isVisible;
    }

    // [ext] Lazy-mount: painéis pesados só montam na primeira abertura (mantendo cache/estado depois).
    const ALWAYS_MOUNT_TYPES = new Set([
      "menu",
      "settings",
      "price-check",
      "item-check",
      "ext-build-checker",
      "experience-tracker",
      "ext-gem-steps",
    ]);
    const mountedIds = reactive(new Set<WMID>());
    function shouldMount(widget: Widget): boolean {
      if (mountedIds.has(widget.wmId)) return true;
      if (
        settingsWindow ||
        ALWAYS_MOUNT_TYPES.has(widget.wmType) ||
        widget.wmFlags.includes("uninitialized") ||
        widget.wmWants === "show"
      ) {
        mountedIds.add(widget.wmId);
        return true;
      }
      return false;
    }

    document.addEventListener("click", (e) => {
      if (e.target instanceof HTMLInputElement && e.target.type === "file") {
        showEditingNotification.value = true;
      }
    });

    function sliceLastLines(text: string, numLines: number) {
      let lfIndex = text.length - 1;
      for (let i = 0; i < numLines; i++) {
        lfIndex = text.lastIndexOf("\n", lfIndex - 1);
        if (lfIndex === -1) return text;
      }
      return text.slice(lfIndex + 1);
    }

    const { t } = useI18n();

    return {
      t,
      edgePadding,
      poePanelWidth,
      overlayBackground,
      widgets: computed(() => AppConfig().widgets),
      shownWidgets,
      settingsWindow,
      arranging, // [ext]
      handleBackgroundClick,
      isVisible,
      shouldMount,
      overlayKey: computed(() => AppConfig().overlayKey),
      get showLogs() {
        return !active.value && AppConfig().logKeys;
      },
      logs: computed(() => sliceLastLines(Host.logs.value, 11)),
      showEditingNotification: computed(
        () => !active.value && showEditingNotification.value,
      ),
      registry,
      isDev: import.meta.env.DEV,
    };
  },
});
</script>
