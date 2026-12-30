<template>
  <Widget
    :config="config"
    :removable="false"
    readonly
    move-handles="top-bottom"
    keep-size
    own-game-eye
  >
    <div class="ext-theme ext-gemw-wrap" :data-off="offInGame || undefined">
      <AppWindowFrame corners-only>
        <div ref="root" class="ext-gemw" :data-mode="mode">
          <GemStepsHead
            :mode="mode"
            :art="gemArt"
            :has-pob="Boolean(pobStatus?.exe)"
            :updating="openingPob || busy"
            @mode="toggleMode"
            @open-pob="openPob"
            @hide="toggleOff"
          />

          <p v-if="lag" class="ext-gemw__lag">
            {{ t("build_checker.gems.pinned_lag", lag) }}
          </p>

          <!-- Só na primeira leitura: depois a lista fica na tela enquanto atualiza. -->
          <AppLoader
            v-if="!build && (buildPending || busy)"
            :label="t('build_checker.loading')"
          />
          <template v-else-if="build?.guideGems">
            <GemCutOverlay
              v-if="mode === 'cut'"
              :character="build.character"
              :findings="build.findings"
              :gems="gems"
              :guide-gems="build.guideGems"
              :plan="build.plan"
              :focused-step-key="focusedStepKey"
              :pob-open="pobOpen"
              :pob-state="pobState"
              :notes-open="notesOpen"
              :expanded="expanded"
              @expand="toggleExpanded"
              @focus-step="onFocusStep"
              @toggle-pob="onTogglePob"
              @toggle-notes="onToggleNotes"
              @active-target="onActiveTarget"
              @vue:updated="placeButtons"
            />
            <GemStepsList
              v-else
              :character="build.character"
              :findings="build.findings"
              :gems="gems"
              :guide-gems="build.guideGems"
              :expanded="expanded"
              @expand="toggleExpanded"
              @vue:updated="placeButtons"
            />
          </template>
          <p v-else class="ext-gemw__empty">
            {{ t("build_checker.gems.pinned_no_guide") }}
          </p>
        </div>
      </AppWindowFrame>
    </div>

    <!-- Os botões durante o jogo ficam numa janelinha própria: esta deixa o mouse passar. -->
    <Teleport v-if="buttonHost" :to="buttonHost">
      <button
        v-for="(button, idx) in buttons"
        :key="`${idx}-${button.act}`"
        type="button"
        :data-act="button.act"
        :data-over="button.over ? '' : undefined"
        :data-undo="waits(button.act) || undefined"
        :style="{
          ...(button.over ? undefined : buttonStyle(button.act)),
          ...button.style,
        }"
        :data-tip="buttonTitle(button)"
        :aria-label="buttonTitle(button)"
      >
        <img
          v-if="button.act === 'corner' && !button.over && gemArt"
          :src="gemArt"
          alt=""
        />
        <AppIcon
          v-if="button.act !== 'wallet' && !button.over"
          :name="
            button.act === 'corner'
              ? off
                ? 'eye-off'
                : 'eye'
              : waits(button.act)
                ? 'undo'
                : 'check'
          "
        />
      </button>
    </Teleport>
  </Widget>
</template>

<script lang="ts">
import {
  computed,
  defineComponent,
  inject,
  nextTick,
  onBeforeUnmount,
  ref,
  shallowRef,
  watch,
  type PropType,
} from "vue";
import Widget from "../../adapters/ee2/WidgetFrame";
import { Host } from "../../adapters/ee2/ipc";
import type {
  Anchor,
  Widget as WidgetConfig,
  WidgetManager,
  WidgetSpec,
} from "../../adapters/ee2/overlay";
import { isKnownGem } from "../../adapters/ee2-data/gem-text";
import { useToolStorage } from "../../adapters/host/tool-storage";
import { loadGems } from "../../adapters/ext-data/load-crafting-data";
import type { Gem } from "../../core/reference/gems";
import { extKey, useExtI18n } from "../i18n";
import { AppWindowFrame, AppIcon, AppLoader } from "../components";
import { useGameButtons } from "../hud/game-button";
import { gameWidgetsHidden } from "../hud/game-widgets";
import { BEHIND, isOffGame, OFF_GAME_FLAG } from "../hud/hud-mode";
import {
  minimizedSignature,
  minimizedSlotFor,
  setMinimizedWidget,
} from "../hud/minimized-dock";
import { bringToFrontWallet } from "../hud/hud-wallet-store";
import { widgetImage } from "../dock/widget-icons";
import {
  acceptOutsideSkill,
  restoreAllOutside,
} from "./accepted-outside-store";
import { copyGemName } from "./copy-gem";
import GemCutOverlay from "./GemCutOverlay.vue";
import GemStepsHead from "./GemStepsHead.vue";
import GemStepsList from "./GemStepsList.vue";
import { toggleSwap, type SwapMark } from "./gem-swaps-store";
import { buildBusy, buildPending, selectedBuild } from "./selected-build";
import { pobStatus, refreshPobStatus } from "./pob-app-store";
import { usePobUpdate } from "./pob-update";
import { buildLag } from "./stage-step-store";
import { useGemButtonLook } from "./use-gem-button-look";
import { useGemOverlayMode } from "./use-gem-overlay-mode";
import { GEM_STEPS_TYPE } from "./use-pinned-gems";
import { usePobSupports } from "./use-pob-supports";

const CORNER_W_WITH_ART = 50;
const CORNER_PX = 28;

/**
 * Overlay de gemas com 2 encaixes (Habilidades compacto ↔ Corte por habilidade na lateral direita).
 * Alterna sozinho quando a janela de Lapidação de Gemas abre/fecha no jogo.
 */
export default defineComponent({
  widget: {
    type: GEM_STEPS_TYPE,
    instances: "multi",
    trNameKey: extKey("build_checker.gems.pinned_name"),
  } satisfies WidgetSpec,
  components: {
    AppWindowFrame,
    AppIcon,
    AppLoader,
    GemCutOverlay,
    GemStepsHead,
    GemStepsList,
    Widget,
  },
  props: {
    config: {
      type: Object as PropType<WidgetConfig & { anchor: Anchor }>,
      required: true,
    },
  },
  setup(props) {
    const wm = inject<WidgetManager>("wm")!;
    const { t } = useExtI18n();

    // Sempre por trás das janelas; `bringToTop` não a levanta.
    props.config.wmZorder = BEHIND;

    /** Os botões do jogo acompanham o tamanho novo da janela. */
    function replaceButtons() {
      nextTick(placeButtons).catch(() => undefined);
    }

    const root = shallowRef<HTMLElement | null>(null);
    const off = computed(() => isOffGame(props.config));
    const inGame = computed(
      () =>
        !wm.active.value &&
        props.config.wmWants === "show" &&
        !gameWidgetsHidden.value &&
        !wm.widgets.value.some(
          (widget) =>
            widget.wmZorder === "exclusive" && widget.wmWants === "show",
        ),
    );
    const gemArt = computed(() => widgetImage(GEM_STEPS_TYPE));

    /** Recolhida, só a troca de agora e as próximas; aberta, todas. */
    const expanded = useToolStorage<boolean>("gem-overlay-expanded", false);
    const focusedStepKey = ref("");
    const notesOpen = ref(false);
    const gems = ref<Gem[]>([]);
    const gemsByName = computed(
      () => new Map(gems.value.map((gem) => [gem.name, gem])),
    );
    loadGems()
      .then((result) => {
        if (result.isOk()) {
          gems.value = result.value.filter((gem) => isKnownGem(gem.name));
        }
      })
      .catch(() => undefined);

    const { mode, toggleMode } = useGemOverlayMode(props.config, {
      live: computed(() => inGame.value && !off.value),
      onChange() {
        pobOpen.value = false;
        notesOpen.value = false;
        replaceButtons();
      },
    });

    // Depois do modo: janela nova ainda precisa da marca para ganhar o lugar dela.
    if (props.config.wmFlags[0] === "uninitialized") {
      // Sem `invisible-on-blur`: mantém o widget visível com o overlay fechado.
      props.config.wmFlags = [];
      wm.show(props.config.wmId);
    }

    function toggleExpanded() {
      expanded.value = !expanded.value;
      replaceButtons();
    }

    function onFocusStep(key: string) {
      focusedStepKey.value = key;
      replaceButtons();
    }

    function onToggleNotes() {
      notesOpen.value = !notesOpen.value;
      replaceButtons();
    }

    const { pobOpen, pobState, onActiveTarget, onTogglePob, togglePobInFocus } =
      usePobSupports(gemsByName, replaceButtons);

    function toggleOff() {
      wm.setFlag(props.config.wmId, OFF_GAME_FLAG, !off.value);
    }

    const openingPob = ref(false);
    const { update: updatePob } = usePobUpdate();

    async function openPob() {
      if (openingPob.value) {
        return;
      }

      openingPob.value = true;
      await updatePob();
      openingPob.value = false;
    }

    refreshPobStatus().catch(() => undefined);

    function handleHudAction(act: string) {
      if (act === "corner") {
        toggleOff();
      } else if (act === "wallet") {
        bringToFrontWallet(props.config.wmId);
      } else if (act === "mode") {
        toggleMode();
      } else if (act === "open-pob") {
        openPob().catch(() => undefined);
      } else if (act.startsWith("copy:")) {
        copyGemName(act.slice(5));
      } else if (act === "expand") {
        toggleExpanded();
      } else if (act.startsWith("alert:")) {
        // Só mostra a dica.
      } else if (act.startsWith("focus:")) {
        onFocusStep(act.slice(6));
      } else if (act.startsWith("accept:")) {
        acceptOutsideSkill(act.slice(7));
      } else if (act === "restore-outside") {
        restoreAllOutside();
      } else if (act === "toggle-notes") {
        onToggleNotes();
      } else if (act === "pob-supports") {
        togglePobInFocus();
      } else {
        toggleSwap(JSON.parse(act) as SwapMark);
      }
    }

    const offInGame = computed(() => off.value && inGame.value);
    watch(
      () =>
        [
          Host.isElectron && offInGame.value,
          gemArt.value ? CORNER_W_WITH_ART : CORNER_PX,
        ] as const,
      ([hidden, width]) => setMinimizedWidget(GEM_STEPS_TYPE, hidden, width),
      { immediate: true },
    );
    onBeforeUnmount(() => setMinimizedWidget(GEM_STEPS_TYPE, false, 0));

    const {
      body: buttonHost,
      buttons,
      colors,
      place: placeButtons,
    } = useGameButtons(
      GEM_STEPS_TYPE,
      root,
      () => Host.isElectron && inGame.value,
      () => [
        props.config.anchor,
        wm.size.value,
        mode.value,
        expanded.value,
        focusedStepKey.value,
        pobOpen.value,
        notesOpen.value,
        minimizedSignature.value,
      ],
      () => off.value,
      handleHudAction,
      {
        cornerWidth: () => (gemArt.value ? CORNER_W_WITH_ART : CORNER_PX),
        includeWalletTabs: true,
        includeHudActions: true,
        cornerOnlyWhenOff: true,
        // Todos os widgets ocultos ficam em linha na faixa reservada do canto superior direito.
        offCornerRect: () => minimizedSlotFor(GEM_STEPS_TYPE, wm.size.value),
      },
    );

    watch([mode, expanded, pobOpen, notesOpen], replaceButtons);

    const { waits, buttonTitle, buttonStyle } = useGemButtonLook({
      root,
      colors,
      off,
    });

    return {
      t,
      mode,
      gems,
      build: selectedBuild,
      buildPending,
      busy: buildBusy,
      pobStatus,
      openingPob,
      openPob,
      lag: buildLag,
      root,
      gemArt,
      off,
      offInGame,
      buttonHost,
      buttons,
      waits,
      placeButtons,
      buttonTitle,
      buttonStyle,
      toggleMode,
      toggleOff,
      expanded,
      focusedStepKey,
      pobOpen,
      pobState,
      notesOpen,
      toggleExpanded,
      onFocusStep,
      onTogglePob,
      onToggleNotes,
      onActiveTarget,
    };
  },
});
</script>

<style scoped>
/* Escondida no jogo: guarda o lugar sem deixar a pílula no centro. */
.ext-gemw-wrap[data-off] {
  visibility: hidden;
}
.ext-gemw {
  box-sizing: border-box;
  width: max-content;
  min-width: min(33rem, 90vw);
  max-width: min(44rem, 92vw);
  padding: var(--ext-space-4);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-surface);
  font-size: var(--ext-text-sm);
}
.ext-gemw[data-mode="cut"] {
  width: clamp(25rem, 29vw, 31rem);
  max-width: 90vw;
  min-width: 0;
}
.ext-gemw__lag {
  margin: 0 0 var(--ext-space-2);
  padding: var(--ext-pad-chip);
  border-radius: var(--ext-radius);
  background: color-mix(
    in srgb,
    oklch(from var(--ext-verdict-caution) var(--ext-tint)) 12%,
    transparent
  );
  color: var(--ext-verdict-caution);
  font-size: var(--ext-text-xs);
}
.ext-gemw__empty {
  max-width: 26rem;
  margin: 0;
  color: var(--ext-muted);
}
</style>
