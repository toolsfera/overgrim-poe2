<template>
  <!-- [ext] na janela própria (tray) o painel ocupa a janela inteira -->
  <div :class="{ [$style.full]: fullWindow }">
    <div :class="$style.podium" v-if="podiumVisible && !welcoming">
      <div v-for="i in [2, 4, 5, 3, 1]">
        <div
          v-for="patron in patrons[i - 1]"
          :key="patron.from"
          :class="[$style.rating, $style[`rating-${patron.style}`]]"
        >
          {{ patron.from
          }}{{
            patron.months > 1
              ? `
          x${patron.months}`
              : null
          }}
        </div>
      </div>
    </div>
    <div
      v-if="!welcoming"
      :class="[$style.patronsHorizontal, { invisible: podiumVisible }]"
      :onMouseenter="showPodium"
    >
      <div
        class="flex w-44 shrink-0 items-center justify-center rounded bg-gray-800 p-1 text-center"
      >
        {{ t("settings.thank_you") }}
      </div>
      <div class="overflow-x-hidden whitespace-nowrap p-1 text-base">
        <span :class="$style.patronsLine">{{ patronsString[0] }}</span><br />
        <span :class="$style.patronsLine">{{ patronsString[1] }}</span>
      </div>
    </div>
    <!-- [ext] instalação nova: as boas-vindas ocupam a janela toda -->
    <div v-if="welcoming" :class="[$style.window, $style.welcome]">
      <WelcomeScreen @done="endWelcome" />
    </div>
    <div
      v-else
      :class="$style.window"
      class="layout-column grow"
      :onMouseenter="hidePodium"
    >
      <!-- [ext] título com o nome do addon no lugar do upstream -->
      <AppTitleBar
        @close="requestClose"
        :title="t('settings.title').replace(UPSTREAM_NAME, APP_NAME)"
      />
      <div class="flex min-h-0 grow">
        <div
          class="flex flex-col gap-1 bg-gray-900 pl-2 pt-2"
          style="min-width: 10rem"
        >
          <template v-for="item of menuItems">
            <button
              v-if="item.type === 'menu-item'"
              @click="item.select"
              :class="[
                $style['menu-item'],
                { [$style['active']]: item.isSelected },
              ]"
            >
              {{ item.name }}
            </button>
            <div v-else class="mx-2 border-b border-gray-800" />
          </template>
          <button
            v-if="menuItems.length >= 4"
            :class="$style['quit-btn']"
            @click="quit"
          >
            {{ t("app.quit") }}
          </button>
          <!-- <div
            class="text-gray-400 text-center mt-auto pr-3 pt-4 pb-12"
            style="max-width: fit-content; min-width: 100%"
          >
            <img class="mx-auto mb-1" src="/images/peepoLove2x.webp" />
            {{ t("Support development on") }}<br />
            <a
              href="https://patreon.com/awakened_poe_trade"
              class="inline-flex mt-1"
              target="_blank"
              ><img class="inline h-5" src="/images/Patreon.svg"
            /></a>
          </div> -->
        </div>
        <div class="layout-column grow bg-gray-900 text-gray-100">
          <div class="grow overflow-y-auto rounded-tl bg-gray-800">
            <!-- [ext] key: desfazer remonta a página (algumas guardam cópias locais) -->
            <component
              v-if="configClone"
              :key="revision"
              :is="selectedComponent"
              :config="configClone"
              :configWidget="configWidget"
              v-bind="addonTarget"
            />
          </div>
          <div
            class="flex items-center justify-end gap-x-2 border-t border-gray-700 bg-gray-900 p-2"
          >
            <!-- [ext] aviso de alterações não salvas -->
            <span
              v-if="hasUnsavedChanges"
              class="mr-auto flex items-center gap-x-2 text-orange-300"
            >
              <unsaved-dot dirty class="!ml-0" />
              {{ t("ext.unsaved.footer") }}
            </span>
            <button
              @click="save"
              class="ext-button ext-button--sm"
              :class="{ 'ext-button--primary': hasUnsavedChanges }"
            >
              {{ t("ext.unsaved.button_save") }}
            </button>
            <!-- [ext] Com alterações, Cancelar desfaz (a janela fica aberta); sem elas, o botão fecha. -->
            <button
              @click="hasUnsavedChanges ? cancel() : close()"
              class="ext-button ext-button--sm ext-button--ghost"
            >
              {{
                t(
                  hasUnsavedChanges
                    ? "ext.unsaved.button_cancel"
                    : "ext.unsaved.button_close",
                )
              }}
            </button>
          </div>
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
import { APP_PATRONS } from "@/assets/data";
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
import SettingsItemcheck from "../item-check/settings-item-check.vue";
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
import SettingsAddon from "@/ext/ui/settings/SettingsAddon.vue";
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

function shuffle<T>(array: T[]): T[] {
  let currentIndex = array.length;
  while (currentIndex !== 0) {
    const randomIndex = Math.floor(Math.random() * currentIndex);
    currentIndex--;
    [array[currentIndex], array[randomIndex]] = [
      array[randomIndex],
      array[currentIndex],
    ];
  }
  return array;
}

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
  components: { AppTitleBar, UnsavedDialog, WelcomeScreen },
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
      selectedComponent.value === SettingsAddon
        ? { aiTarget: aiTarget.value }
        : {},
    );

    const podiumVisible = shallowRef(false);
    const patrons = shallowRef<Array<typeof APP_PATRONS>>([]);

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
          patrons.value = [1, 2, 3, 4, 5].map((i) =>
            shuffle(APP_PATRONS.filter((row) => row.style === i)),
          );
        } else {
          stopTracking(); // [ext]
          aiTarget.value = undefined; // [ext]
          configClone.value = null;
          if (selectedWmId.value != null) {
            selectedWmId.value = null;
            selectedComponent.value = SettingsHotkeys;
          }
          podiumVisible.value = false;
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
        // [ext] Um aviso de IA abre o campo correspondente no Addon.
        for (const flag of wmFlags) {
          const target = aiSettingFromFlag(flag);
          if (!target) continue;
          selectedWmId.value = null;
          selectedComponent.value = SettingsAddon;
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

    const menuItems = computed(() =>
      flatJoin(
        menuByType(configWidget.value?.wmType).map((group) =>
          group.map((component) => ({
            name: t(component.name!),
            select() {
              aiTarget.value = undefined; // [ext]
              selectedComponent.value = component;
            },
            isSelected: selectedComponent.value === component,
            type: "menu-item" as const,
          })),
        ),
        () => ({ type: "separator" as const }),
      ),
    );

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
      menuItems,
      selectedComponent,
      configClone,
      configWidget,
      addonTarget, // [ext]
      patrons,
      patronsString: computed(() => {
        return [true, false].map((firstHalf) => {
          return patrons.value
            .flatMap((tier) => {
              const half = Math.ceil(tier.length / 2);
              tier = firstHalf ? tier.slice(0, half) : tier.slice(half);
              return tier.map((e) => e.from);
            })
            .reverse()
            .join(" • ");
        });
      }),
      podiumVisible,
      showPodium() {
        if (Host.isSettingsWindow) return; // [ext] sem espaço para o pódio
        podiumVisible.value = true;
      },
      hidePodium() {
        podiumVisible.value = false;
      },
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
      // [ext] SettingsAddon: presets de waystone ficam perto do map-check
      return [[SettingsItemcheck, SettingsMaps, SettingsAddon]];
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

function menuByType(type?: string) {
  return (
    widgetMenu(type) ?? [
      [SettingsHotkeys, SettingsChat],
      [SettingsGeneral, SettingsLeveling], // [ext] Experiência perto de Geral
      [SettingsPricecheck, SettingsMaps, SettingsItemcheck],
      [SettingsAddon, SettingsSkins], // [ext]
      [SettingsHelp, SettingsDebug, SettingsAbout],
      ...(devPages.length ? [devPages] : []), // [ext]
    ]
  );
}

function flatJoin<T, J>(arr: T[][], joinEl: () => J) {
  const out: Array<T | J> = [];
  for (const nested of arr) {
    out.push(...nested);
    out.push(joinEl());
  }
  return out.slice(0, -1);
}
</script>

<style lang="postcss" module>
.window {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  right: 0;
  margin: 0 auto;
  max-width: 50rem;
  max-height: 38rem;
  overflow: hidden;
  @apply bg-gray-800;
  /* [ext] a mesma moldura das janelas do addon */
  border: 1px solid var(--ext-bronze);

  &:global {
    animation-name: slideInDown;
    animation-duration: 1s;
  }
}

/* [ext] sem o rodapé de agradecimentos */
.full .window.welcome {
  bottom: 0;
}

.menu-item {
  text-align: left;
  @apply p-2;
  line-height: 1;
  @apply text-gray-600;
  @apply rounded-l;

  &:hover {
    @apply text-gray-100;
  }

  &.active {
    @apply bg-gray-800;
    color: var(--ext-gold);
  }
}

.quit-btn {
  @apply text-gray-600;
  @apply border border-gray-800;
  @apply mr-2 mt-2 rounded p-1;

  &:hover {
    @apply text-red-400;
    @apply border-red-400;
  }
}

.patronsHorizontal {
  @apply gap-1 rounded bg-gray-900 p-1;
  position: absolute;
  top: 40rem;
  left: 0;
  right: 0;
  margin: 0 auto;
  max-width: 50rem;
  display: flex;

  &:global {
    animation-name: slideInDown;
    animation-duration: 1s;
  }
}

/* [ext] janela própria: painel em tela cheia e agradecimentos no rodapé */
.full .window {
  bottom: 3.75rem;
  height: auto; /* .layout-column fixa 100%, o que ignoraria o bottom */
  max-width: none;
  max-height: none;
  margin: 0;
  border-radius: 0;
  animation: none;
}

.full .patronsHorizontal {
  top: auto;
  bottom: 0;
  max-width: none;
  border-radius: 0;
  animation: none;
}

@keyframes slide {
  0% {
    transform: translate(0%, 0);
  }

  4% {
    transform: translate(0%, 0);
  }

  100% {
    transform: translate(-99%, 0);
  }
}

.patronsLine {
  display: inline-block;
  animation: slide 64s linear infinite;
}

.podium {
  display: flex;
  position: absolute;
  top: auto;
  bottom: max(0px, calc((100% - 38rem) / 2 - 10rem));
  align-items: flex-end;
  width: 100%;
  justify-content: center;
  @apply gap-4 p-4;

  &:global {
    animation-name: fadeIn;
    animation-duration: 1.5s;
  }
}

.podium > div {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  min-width: min-content;
}

.podium > div:nth-child(1) {
  max-width: 18rem;
}

.podium > div:nth-child(2) {
  max-width: 16rem;
}

.podium > div:nth-child(3) {
  flex-direction: column;
  align-items: center;
}

.podium > div:nth-child(4) {
  max-width: 24rem;
}

.podium > div:nth-child(5) {
  max-width: 18rem;
}

.rating {
  min-width: 3rem;
  text-align: center;
  white-space: nowrap;
  @apply border px-1;
}

.rating-1 {
  background-color: rgb(0, 0, 0);
  color: rgb(190, 178, 135);
  border-color: currentColor;
  @apply text-base;
}

.rating-2 {
  background-color: rgb(210, 178, 135);
  color: rgb(0, 0, 0);
  border-color: currentColor;
  @apply text-lg;
}

.rating-3 {
  background-color: rgb(213, 159, 0);
  color: rgb(0, 0, 0);
  border-color: currentColor;
  @apply text-lg;
}

.rating-4 {
  background-color: rgb(240, 90, 35);
  color: rgb(255, 255, 255);
  border-color: currentColor;
  @apply text-xl;
}

.rating-5 {
  background-color: rgb(255, 255, 255);
  color: rgb(255, 0, 0);
  border-color: currentColor;
  @apply text-2xl;
}
</style>
