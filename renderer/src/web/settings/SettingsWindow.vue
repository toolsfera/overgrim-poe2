<template>
  <!-- [ext] na janela própria (tray) o painel ocupa a janela inteira -->
  <div :class="{ [$style.full]: fullWindow }">
    <!-- [ext] instalação nova: as boas-vindas ocupam a janela toda -->
    <div v-if="welcoming" :class="[$style.window, $style.welcome]">
      <WelcomeScreen @done="endWelcome" />
    </div>
    <div v-else :class="$style.window" class="layout-column grow">
      <!-- [ext] título com o nome do addon no lugar do upstream -->
      <AppTitleBar
        @close="requestClose"
        :title="t('settings.title').replace(UPSTREAM_NAME, APP_NAME)"
      />
      <div class="flex min-h-0 grow">
        <aside :class="$style.sidebar">
          <div :class="$style.search">
            <input
              v-model="navQuery"
              type="search"
              class="ext-input w-full"
              :placeholder="t('ext.settings_nav.search')"
              :aria-label="t('ext.settings_nav.search')"
            />
          </div>
          <div :class="$style['nav-scroll']">
            <template v-for="item of menuItems">
              <div
                v-if="item.type === 'heading'"
                :key="`h-${item.name}`"
                :class="$style.heading"
              >
                {{ item.name }}
              </div>
              <button
                v-else
                :key="item.name"
                type="button"
                @click="item.select"
                :class="[
                  $style['menu-item'],
                  { [$style['active']]: item.isSelected },
                ]"
              >
                <ExtIcon :name="item.icon" :class="$style['menu-icon']" />
                <span
                  >{{ item.name }}
                  <!-- [ext] a opção que a busca achou dentro da página -->
                  <small v-for="found in item.found" :key="found">{{
                    found
                  }}</small></span
                >
              </button>
            </template>
          </div>
          <button
            v-if="menuItems.length >= 4"
            :class="$style['quit-btn']"
            @click="quit"
          >
            {{ t("app.quit") }}
          </button>
        </aside>
        <div class="ext-theme layout-column min-w-0 grow">
          <div ref="pageBody" :class="$style.page">
            <!-- [ext] título e uma frase em toda página; `key` do conteúdo: desfazer remonta a página -->
            <header v-if="configClone" :class="$style['page-head']">
              <ExtIcon :name="pageInfo?.icon ?? 'layers'" />
              <div>
                <h1>{{ pageTitle }}</h1>
                <p v-if="pageInfo">
                  {{ t(`ext.settings.pages.${pageInfo.id}`) }}
                </p>
              </div>
            </header>
            <component
              v-if="configClone"
              :key="revision"
              :is="selectedComponent"
              :config="configClone"
              :configWidget="configWidget"
              v-bind="addonTarget"
            />
          </div>
          <footer :class="$style.foot">
            <!-- [ext] aviso de alterações não salvas -->
            <span v-if="hasUnsavedChanges" :class="$style.unsaved">
              <unsaved-dot dirty class="!ml-0" />
              {{ t("ext.unsaved.footer") }}
            </span>
            <!-- [ext] Com alterações, Cancelar desfaz (a janela fica aberta); sem elas, o botão fecha. -->
            <button
              type="button"
              class="ext-button"
              @click="hasUnsavedChanges ? cancel() : close()"
            >
              {{
                t(
                  hasUnsavedChanges
                    ? "ext.unsaved.button_cancel"
                    : "ext.unsaved.button_close",
                )
              }}
            </button>
            <button
              type="button"
              class="ext-button"
              :class="{ 'ext-button--cta': hasUnsavedChanges }"
              @click="save"
            >
              {{ t("ext.unsaved.button_save") }}
            </button>
          </footer>
        </div>
      </div>
      <UnsavedDialog />
    </div>
  </div>
</template>

<script lang="ts">
import {
  defineComponent,
  shallowRef,
  computed,
  Component,
  PropType,
  nextTick,
  inject,
  reactive,
  watch,
} from "vue";
import { useI18n } from "vue-i18n";
import {
  AppConfig,
  updateConfig,
  saveConfig,
  pushHostConfig,
  Config,
} from "@/web/Config";
import { Host } from "@/web/background/IPC";
import type {
  Widget,
  WidgetManager,
  WidgetSpec,
} from "@/web/overlay/interfaces";
import AppTitleBar from "@/web/ui/AppTitlebar.vue";
import SettingsHotkeys from "./hotkeys.vue";
import SettingsChat from "./chat.vue";
import SettingsGeneral from "./general.vue";
import SettingsAbout from "./about.vue";
import SettingsPricecheck from "../price-check/settings-price-check.vue";
import SettingsHelp from "./help.vue";
import SettingsDebug from "./debug.vue";
import SettingsMaps from "../map-check/settings-maps.vue";
import SettingsStashSearch from "../stash-search/stash-search-editor.vue";
import SettingsStopwatch from "../stopwatch/settings-stopwatch.vue";
import SettingsItemSearch from "../item-search/settings-item-search.vue";
import SettingsLeveling from "../leveling/settings-leveling.vue";
import SettingsLibrary from "../library/settings-library.vue";
// [ext] página de configurações do addon e nome no título
import { APP_NAME, UPSTREAM_NAME } from "@ipc/ext/brand";
import { ExtIcon } from "@/ext/ui/components";
import type { IconName } from "@/ext/ui/icons/icons";
import SettingsAi from "@/ext/ui/settings/SettingsAi.vue";
import SettingsLayout from "@/ext/ui/settings/SettingsLayout.vue";
import SettingsWaystone from "@/ext/ui/settings/SettingsWaystone.vue";
import { SETTINGS_PAGES } from "@/ext/ui/settings/settings-pages";
import {
  aiSettingFromFlag,
  type AiSetting,
} from "@/ext/ui/ai/ai-settings-target"; // [ext]
import SettingsSkins from "@/ext/ui/settings/SettingsSkins.vue";
import { devPages } from "@/ext/ui/settings/dev-page";
import WelcomeScreen from "@/ext/ui/welcome/WelcomeScreen.vue";
import {
  getAddonSettings,
  setAddonSettings,
} from "@/ext/adapters/ee2-config/addon-settings";
import { showToast } from "@/ext/ui/toast/toast-store"; // [ext]
// [ext] alterações não salvas: pontinho nos campos e diálogo ao fechar
import UnsavedDialog from "@/ext/ui/settings/unsaved/UnsavedDialog.vue";
import {
  startTracking,
  stopTracking,
  hasUnsavedChanges,
  askUnsavedChoice,
  snapshotCopy,
} from "@/ext/ui/settings/unsaved/unsaved-store";
import { disableWidget, enableWidget, findWidget } from "./utils";

function quit() {
  Host.sendEvent({
    name: "CLIENT->MAIN::user-action",
    payload: { action: "quit" },
  });
}

export default defineComponent({
  widget: {
    type: "settings",
    trNameKey: "ext.tooltips.settings_widget", // [ext] nome no tooltip do menu
    instances: "single",
    initInstance: () => {
      return {
        wmId: 0,
        wmType: "settings",
        wmTitle: "{icon=fa-cog}",
        wmWants: "hide",
        wmZorder: "exclusive",
        wmFlags: ["invisible-on-blur", "ignore-ui-visibility"],
      };
    },
  } satisfies WidgetSpec,
  components: { AppTitleBar, ExtIcon, UnsavedDialog, WelcomeScreen },
  props: {
    config: {
      type: Object as PropType<Widget>,
      required: true,
    },
  },
  setup(props) {
    const wm = inject<WidgetManager>("wm")!;
    const { t } = useI18n();

    nextTick(() => {
      props.config.wmWants = "hide";
    });

    const selectedComponent = shallowRef<Component>(SettingsHotkeys);
    const aiTarget = shallowRef<AiSetting>(); // [ext]
    const addonTarget = computed(() =>
      selectedComponent.value === SettingsAi
        ? { aiTarget: aiTarget.value }
        : {},
    );

    const configClone = shallowRef<Config | null>(null);
    const revision = shallowRef(0); // [ext]
    // [ext] retrato depois dos watches abaixo, que ajustam a cópia ao abrir
    function trackAfterWatches(clone: Config) {
      nextTick(() => {
        if (configClone.value === clone) startTracking(clone);
      });
    }
    watch(
      () => props.config.wmWants,
      (wmWants) => {
        if (wmWants === "show") {
          configClone.value = reactive(JSON.parse(JSON.stringify(AppConfig())));
          trackAfterWatches(configClone.value!); // [ext]
        } else {
          stopTracking(); // [ext]
          aiTarget.value = undefined; // [ext]
          configClone.value = null;
          if (selectedWmId.value != null) {
            selectedWmId.value = null;
            selectedComponent.value = SettingsHotkeys;
          }
        }
      },
    );

    const selectedWmId = shallowRef<number | null>(null);
    const configWidget = computed(() =>
      configClone.value?.widgets.find((w) => w.wmId === selectedWmId.value),
    );

    watch(
      () => props.config.wmFlags,
      (wmFlags) => {
        // [ext] Um aviso de IA abre o campo correspondente na página IA.
        for (const flag of wmFlags) {
          const target = aiSettingFromFlag(flag);
          if (!target) continue;
          selectedWmId.value = null;
          selectedComponent.value = SettingsAi;
          aiTarget.value = target;
          wm.setFlag(props.config.wmId, flag, false);
          return;
        }
        const flagStr = wmFlags.find((flag) =>
          flag.startsWith("settings::widget="),
        );
        if (flagStr) {
          const wmId = Number(flagStr.split("=")[1]);
          const widget = wm.widgets.value.find((w) => w.wmId === wmId);
          wm.setFlag(props.config.wmId, flagStr, false);
          if (!widget) return;
          const editor = widgetMenu(widget.wmType)?.[0][0];
          if (!editor) return;
          // [ext] O lápis da faixa seleciona Experiência na barra lateral completa.
          selectedWmId.value =
            widget.wmType === "experience-tracker" ? null : wmId;
          selectedComponent.value = editor;
        }
      },
      { deep: true },
    );

    watch(
      // any widget that requires client log
      () => configClone.value?.readClientLog,
      (curr, prev) => {
        if (curr === prev || curr === undefined) return;
        const xpTracker = findWidget("experience-tracker", configClone.value!);
        if (curr) {
          // Show widgets requiring this setting
          if (xpTracker) {
            enableWidget(xpTracker);
          }
        } else {
          // Hide widgets requiring this setting
          if (xpTracker) {
            disableWidget(xpTracker);
          }
        }
      },
    );

    watch(
      () =>
        configClone.value?.enableAlphas &&
        configClone.value?.alphas.includes("library"),
      (curr) => {
        if (curr === undefined) return;
        const library = findWidget("library", configClone.value!);
        if (!library) return;

        if (curr) {
          enableWidget(library);
        } else {
          disableWidget(library);
        }
      },
    );

    const navQuery = shallowRef("");
    const foldText = (s: string) =>
      s
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "")
        .toLowerCase();
    const menuItems = computed(() => {
      const q = foldText(navQuery.value.trim());
      const groups = menuByType(configWidget.value?.wmType);
      const out: Array<
        | { type: "heading"; name: string }
        | {
            type: "menu-item";
            name: string;
            icon: IconName;
            select: () => void;
            isSelected: boolean;
            found: string[]; // [ext]
          }
      > = [];
      for (const group of groups) {
        const matched = group.pages
          .map((component) => ({
            name: t(component.name!),
            icon: SETTINGS_PAGES[component.name!]?.icon ?? "layers",
            select() {
              aiTarget.value = undefined; // [ext]
              selectedComponent.value = component;
            },
            isSelected: selectedComponent.value === component,
            // [ext] a busca acha também as opções de dentro da página
            found: q
              ? (SETTINGS_PAGES[component.name!]?.finds ?? [])
                  .map((key) => t(key))
                  .filter((label) => foldText(label).includes(q))
              : [],
            type: "menu-item" as const,
          }))
          .filter(
            (item) =>
              !q || item.found.length || foldText(item.name).includes(q),
          );
        if (!matched.length) continue;
        if (group.labelKey) {
          out.push({ type: "heading", name: t(group.labelKey) });
        }
        out.push(...matched);
      }
      return out;
    });

    // [ext] cada página começa do alto
    const pageBody = shallowRef<HTMLElement | null>(null);
    watch(selectedComponent, () => pageBody.value?.scrollTo(0, 0));

    function applyConfig() {
      updateConfig(configClone.value!);
      saveConfig({ fromSettings: true });
      pushHostConfig();
      // [ext] aviso de salvo; o que está na tela passa a ser o "original"
      showToast({ summary: t("ext.toast.settings_saved") });
      startTracking(configClone.value!);
    }

    // [ext] Alterações não salvas. Cancelar e Descartar só desfazem (a janela fica
    // aberta); fechar com alterações pergunta antes.
    // `leaving` libera o beforeunload da janela própria quando é para fechar mesmo.
    let leaving = false;
    function close() {
      leaving = true;
      wm.hide(props.config.wmId);
    }
    // [ext] As boas-vindas gravam direto na config: a cópia daqui recomeça dela.
    const welcoming = computed(
      () => !getAddonSettings(AppConfig()).welcomeSeen,
    );
    function endWelcome(toHotkeys: boolean) {
      if (!toHotkeys) return close();
      configClone.value = reactive(JSON.parse(JSON.stringify(AppConfig())));
      revision.value++;
      trackAfterWatches(configClone.value!);
    }
    function revert() {
      const original = snapshotCopy();
      if (!original) return;
      // Idioma e site de trade mudam o app na hora (general.vue); voltam também.
      setAddonSettings(AppConfig(), {
        ...getAddonSettings(AppConfig()),
        appLanguage: getAddonSettings(original).appLanguage,
      }); // [ext]
      AppConfig().preferredTradeSite = original.preferredTradeSite;
      configClone.value = reactive(original);
      revision.value++;
      startTracking(configClone.value); // já, para não piscar pontinhos
      trackAfterWatches(configClone.value);
    }
    function cancel() {
      if (!hasUnsavedChanges.value) return;
      askUnsavedChoice().then((choice) => {
        if (choice === "save") applyConfig();
        else if (choice === "discard") revert();
      });
    }
    function requestClose() {
      if (!hasUnsavedChanges.value) return close();
      askUnsavedChoice().then((choice) => {
        if (choice === "save") {
          applyConfig();
          close();
        } else if (choice === "discard") revert();
      });
    }
    if (Host.isSettingsWindow) {
      // X da janela do Windows: o main deixa o beforeunload cancelar o fechamento
      // (ext/tray/SettingsWindow.ts) e aqui abrimos o diálogo.
      window.addEventListener("beforeunload", (e) => {
        if (leaving || !hasUnsavedChanges.value) return;
        e.preventDefault();
        e.returnValue = "";
        requestClose();
      });
    }

    return {
      t,
      APP_NAME, // [ext]
      UPSTREAM_NAME, // [ext]
      fullWindow: Host.isSettingsWindow, // [ext]
      hasUnsavedChanges, // [ext]
      welcoming, // [ext]
      endWelcome, // [ext]
      // [ext] Salvar não fecha: a janela fica aberta com o aviso de salvo; fecha pelo
      // botão Fechar (sem alterações) ou pelo X.
      save: applyConfig,
      cancel,
      close, // [ext]
      requestClose, // [ext]
      revision, // [ext]
      quit() {
        // [ext] sair do app: Salvar salva antes; Descartar sai sem salvar
        const exit = () => {
          leaving = true;
          quit();
        };
        if (!hasUnsavedChanges.value) return exit();
        askUnsavedChoice().then((choice) => {
          if (choice === "save") applyConfig();
          if (choice !== "back") exit();
        });
      },
      navQuery,
      menuItems,
      pageBody, // [ext]
      pageInfo: computed(() => SETTINGS_PAGES[selectedComponent.value.name!]), // [ext]
      pageTitle: computed(() => t(selectedComponent.value.name!)), // [ext]
      selectedComponent,
      configClone,
      configWidget,
      addonTarget, // [ext]
    };
  },
});

function widgetMenu(type?: string) {
  // [ext] só widgets com editor têm uma página aqui
  switch (type) {
    case "stash-search":
      return [[SettingsStashSearch]];
    case "timer":
      return [[SettingsStopwatch]];
    case "item-check":
      return [[SettingsHotkeys, SettingsMaps, SettingsWaystone]]; // [ext]
    case "price-check":
      return [[SettingsPricecheck]];
    case "item-search":
      return [[SettingsItemSearch]];
    case "library":
      return [[SettingsLibrary]];
    case "experience-tracker": // [ext] edição da faixa de XP
      return [[SettingsLeveling]];
  }
}

function menuByType(
  type?: string,
): Array<{ labelKey?: string; pages: Component[] }> {
  const widgetPages = widgetMenu(type);
  if (widgetPages) return widgetPages.map((pages) => ({ pages }));
  return [
    {
      labelKey: "ext.settings_nav.groups.usage",
      pages: [SettingsHotkeys, SettingsGeneral, SettingsChat],
    },
    {
      labelKey: "ext.settings_nav.groups.appearance",
      pages: [SettingsSkins, SettingsLayout, SettingsLeveling],
    },
    {
      labelKey: "ext.settings_nav.groups.data",
      pages: [SettingsPricecheck, SettingsMaps, SettingsWaystone, SettingsAi],
    },
    {
      labelKey: "ext.settings_nav.groups.advanced",
      pages: [SettingsHelp, SettingsDebug, SettingsAbout, ...devPages],
    },
  ];
}
</script>

<style lang="postcss" module>
.window {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: min(68rem, 94vw);
  height: min(46rem, 88vh);
  max-width: min(68rem, 94vw);
  max-height: min(46rem, 88vh);
  overflow: hidden;
  border: 1px solid var(--ext-bronze);
  border-radius: var(--ext-radius);
  background: var(--ext-panel);
  box-shadow: 0 24px 64px rgb(0 0 0 / 0.8);
}

.sidebar {
  display: flex;
  flex-direction: column;
  width: 13.5rem;
  min-width: 13.5rem;
  padding: 0.5rem 0 0.5rem 0.5rem;
  border-right: 1px solid var(--ext-line);
  background: var(--ext-bg);
}

.search {
  padding-right: 0.5rem;
  margin-bottom: 0.5rem;
}

.nav-scroll {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-height: 0;
  overflow-y: auto;
}

.heading {
  margin: 1.25rem 0.5rem 0.25rem 0.75rem;
  color: var(--ext-gold);
  font: normal var(--ext-text-lg) var(--ext-font-display);
  pointer-events: none;
  user-select: none;
  cursor: default;
}
.heading:first-child {
  margin-top: 0.25rem;
}

/* [ext] sem o rodapé de agradecimentos */
.full .window.welcome {
  bottom: 0;
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
  text-align: left;
  padding: 0.45rem 0.625rem 0.45rem 0.75rem;
  line-height: 1.25;
  color: var(--ext-ink);
  border-radius: var(--ext-radius) 0 0 var(--ext-radius);
  font-family: var(--ext-font-body);
  font-size: 0.9rem;
  cursor: pointer;
  transition:
    background-color 120ms,
    color 120ms;

  &:hover {
    color: var(--ext-gold);
    background: var(--ext-hover);
  }

  &.active {
    background: var(--ext-panel-raised);
    color: var(--ext-gold);
    box-shadow: inset 2px 0 0 var(--ext-gold);
  }
}

.menu-item small {
  display: block;
  color: var(--ext-muted);
  font-size: var(--ext-text-xs);
  line-height: 1.35;
}

/* [ext] a página: título, conteúdo que rola e rodapé que fica */
.page {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  overflow-y: auto;
  background: var(--ext-panel-surface);
}
.page-head {
  display: flex;
  flex: none;
  align-items: center;
  gap: var(--ext-space-4);
  padding: var(--ext-space-5) var(--ext-space-5) var(--ext-space-2);
}
.page-head > :first-child {
  flex: none;
  width: 2.25rem;
  color: var(--ext-gold);
  font-size: 1.75rem;
  text-align: center;
}
.page-head h1 {
  margin: 0;
  color: var(--ext-gold);
  font: normal 1.5rem / 1.2 var(--ext-font-display);
}
.page-head p {
  margin: var(--ext-space-1) 0 0;
  color: var(--ext-muted);
  line-height: 1.5;
}
.foot {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: flex-end;
  gap: var(--ext-space-2);
  padding: var(--ext-space-3) var(--ext-space-5);
  background: var(--ext-well);
}
.unsaved {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  margin-right: auto;
  color: var(--ext-verdict-caution);
}

.menu-icon {
  width: 1rem;
  font-size: 0.85rem;
  color: var(--ext-muted);
  opacity: 0.85;
}

.menu-item:hover .menu-icon,
.menu-item.active .menu-icon {
  color: var(--ext-gold);
  opacity: 1;
}

.quit-btn {
  color: var(--ext-muted);
  border: 1px solid var(--ext-line);
  margin: 0.5rem 0.5rem 0 0;
  border-radius: var(--ext-radius);
  padding: 0.35rem 0.5rem;
  font-size: 0.8125rem;

  &:hover {
    color: var(--ext-verdict-skip);
    border-color: var(--ext-verdict-skip);
  }
}

/* [ext] janela própria: painel em tela cheia */
.full .window {
  top: 0;
  left: 0;
  transform: none;
  width: 100%;
  height: 100%;
  max-width: none;
  max-height: none;
  border: 0;
  border-radius: 0;
  box-shadow: none;
}
</style>
