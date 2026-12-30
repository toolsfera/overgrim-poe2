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
          <header class="ext-gemw__head">
            <h3>
              {{
                t(
                  mode === "cut"
                    ? "build_checker.gems.cut_name"
                    : "build_checker.gems.pinned_name",
                )
              }}
            </h3>
            <div class="ext-gemw__head-acts">
              <AppButton
                small
                variant="ghost"
                icon="swap"
                :label="
                  t(
                    mode === 'cut'
                      ? 'build_checker.gems.mode_skills'
                      : 'build_checker.gems.mode_cut',
                  )
                "
                data-hud-act="mode"
                @click="toggleMode"
              />
              <!-- Só abre: ao voltar para o jogo, a build que você salvou entra sozinha. -->
              <AppButton
                v-if="pobStatus?.exe"
                small
                icon-only
                variant="ghost"
                icon="refresh"
                :loading="openingPob || busy"
                :label="t('build_checker.gems.open_pob')"
                :data-alert="t('build_checker.gems.open_pob')"
                data-hud-act="open-pob"
                @click="openPob"
              />
              <button
                type="button"
                class="ext-gemw__eye"
                :title="t('hud.hide_in_game')"
                :aria-label="t('hud.hide_in_game')"
                data-hud-act="corner"
                @click="toggleOff"
              >
                <img
                  v-if="gemArt"
                  :src="gemArt"
                  class="ext-gemw__eye-art"
                  alt=""
                  draggable="false"
                />
                <AppIcon name="eye" />
              </button>
            </div>
          </header>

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
import {
  gemIcon,
  genericGemIcon,
  isKnownGem,
  localGemName,
} from "../../adapters/ee2-data/gem-text";
import { askPobEngine } from "../../adapters/host/pob-engine-client";
import { useToolStorage } from "../../adapters/host/tool-storage";
import { loadGems } from "../../adapters/ext-data/load-crafting-data";
import { supportReport } from "../../core/build-checker/impact";
import type { Gem } from "../../core/reference/gems";
import { extKey, useExtI18n } from "../i18n";
import { AppButton, AppWindowFrame, AppIcon, AppLoader } from "../components";
import { useGameButtons, type GameButton } from "../hud/game-button";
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
import GemCutOverlay, { type PobSupportsState } from "./GemCutOverlay.vue";
import GemStepsList from "./GemStepsList.vue";
import { isSwapPending, toggleSwap, type SwapMark } from "./gem-swaps-store";
import {
  buildBusy,
  buildPending,
  selectedBuild,
  selectedBuildForEngine,
} from "./selected-build";
import { pobStatus, refreshPobStatus } from "./pob-app-store";
import { usePobUpdate } from "./pob-update";
import { buildLag } from "./stage-step-store";
import { GEM_STEPS_TYPE } from "./use-pinned-gems";

type OverlayMode = "skills" | "cut";

const DEFAULT_SKILLS_ANCHOR: Anchor = { pos: "tc", x: 50, y: 12 };
/** Encaixe direito livre ao lado da janela de Lapidação de Gemas (Decisão 1A). */
const CUT_ANCHOR: Anchor = { pos: "tr", x: 99.3, y: 2.2 };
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
    AppButton,
    AppWindowFrame,
    AppIcon,
    AppLoader,
    GemCutOverlay,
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

    const mode = useToolStorage<OverlayMode>("gem-overlay-mode", "skills");
    const savedSkillsAnchor = useToolStorage<Anchor>(
      "gem-overlay-skills-anchor",
      DEFAULT_SKILLS_ANCHOR,
    );

    if (props.config.wmFlags[0] === "uninitialized") {
      props.config.anchor =
        mode.value === "cut" ? { ...CUT_ANCHOR } : { ...DEFAULT_SKILLS_ANCHOR };
      // Sem `invisible-on-blur`: mantém o widget visível com o overlay fechado.
      props.config.wmFlags = [];
      wm.show(props.config.wmId);
    }

    // Sempre por trás das janelas; `bringToTop` não a levanta.
    props.config.wmZorder = BEHIND;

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
    const pobOpen = ref(false);
    const notesOpen = ref(false);
    const pobState = ref<PobSupportsState>({
      loading: false,
      error: false,
      items: [],
    });
    const lastPobQuery = ref<{ skillId: string; skillRef: string } | null>(
      null,
    );
    const activeTarget = ref<{ skillId: string; skillRef: string } | null>(
      null,
    );

    function onActiveTarget(
      target: { skillId: string; skillRef: string } | null,
    ) {
      // Outra habilidade em foco: o que o PoB respondeu da anterior não vale mais.
      if (target?.skillId !== activeTarget.value?.skillId) {
        pobOpen.value = false;
      }

      activeTarget.value = target;
    }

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

    function applyMode(next: OverlayMode) {
      if (next === mode.value) {
        return;
      }

      if (next === "cut") {
        savedSkillsAnchor.value = { ...props.config.anchor };
        mode.value = "cut";
        props.config.anchor = { ...CUT_ANCHOR };
      } else {
        mode.value = "skills";
        props.config.anchor = { ...savedSkillsAnchor.value };
      }

      pobOpen.value = false;
      notesOpen.value = false;
      nextTick(placeButtons).catch(() => undefined);
    }

    function toggleMode() {
      applyMode(mode.value === "skills" ? "cut" : "skills");
    }

    // Troca automática quando a Lapidação de Gemas abre/fecha no jogo.
    const watchScreenActive = computed(
      () => Host.isElectron && inGame.value && !off.value,
    );
    watch(
      watchScreenActive,
      (active) => {
        if (!Host.isElectron) {
          return;
        }

        Host.sendEvent({
          name: "OVERLAY->MAIN::gem-screen-watch",
          payload: { active },
        });
      },
      { immediate: true },
    );
    const screenSub = Host.onEvent(
      "MAIN->OVERLAY::gem-screen",
      ({ screen }) => {
        if (off.value || !inGame.value) {
          return;
        }

        applyMode(screen);
      },
    );
    onBeforeUnmount(() => {
      screenSub.abort();

      if (Host.isElectron) {
        Host.sendEvent({
          name: "OVERLAY->MAIN::gem-screen-watch",
          payload: { active: false },
        });
      }
    });

    function toggleExpanded() {
      expanded.value = !expanded.value;
      nextTick(placeButtons).catch(() => undefined);
    }

    function onFocusStep(key: string) {
      focusedStepKey.value = key;
      nextTick(placeButtons).catch(() => undefined);
    }

    function onToggleNotes() {
      notesOpen.value = !notesOpen.value;
      nextTick(placeButtons).catch(() => undefined);
    }

    /** Trocar de habilidade no meio da conta descarta a resposta da anterior. */
    let pobRequest = 0;

    async function loadPobSupports(skillId: string, skillRef: string) {
      const request = ++pobRequest;
      const engineBuild = selectedBuildForEngine.value;

      if (!engineBuild) {
        pobState.value = { loading: false, error: true, items: [] };
        return;
      }

      pobState.value = { loading: true, error: false, items: [] };
      const skillsAnswer = await askPobEngine(engineBuild, { op: "skills" });

      if (request !== pobRequest) {
        return;
      }

      if (skillsAnswer.isErr()) {
        pobState.value = { loading: false, error: true, items: [] };
        return;
      }

      const skill = skillsAnswer.value.skills.find(
        (skill) =>
          (skillId && skill.id === skillId) ||
          skill.name === skillRef ||
          skill.name.split(": ")[0] === skillRef,
      );

      if (!skill) {
        pobState.value = { loading: false, error: false, items: [] };
        return;
      }

      const optionsAnswer = await askPobEngine(engineBuild, {
        op: "supports",
        index: skill.index,
      });

      if (request !== pobRequest) {
        return;
      }

      if (optionsAnswer.isErr()) {
        pobState.value = { loading: false, error: true, items: [] };
        return;
      }

      const report = supportReport(
        optionsAnswer.value.options,
        gemsByName.value,
        {
          maxTier: 5,
          uncuttable: false,
          guide: new Set(),
        },
      );
      pobState.value = {
        loading: false,
        error: false,
        items: report.better.slice(0, 5).map((opt) => ({
          name: opt.name,
          label: localGemName(opt.name),
          icon: gemIcon(opt.name) ?? genericGemIcon(true),
          gain: opt.gain,
          tier: opt.tier,
        })),
      };
      nextTick(placeButtons).catch(() => undefined);
    }

    function onTogglePob(skillId: string, skillRef: string) {
      if (
        pobOpen.value &&
        lastPobQuery.value?.skillId === skillId &&
        lastPobQuery.value?.skillRef === skillRef
      ) {
        pobOpen.value = false;
        nextTick(placeButtons).catch(() => undefined);
        return;
      }

      lastPobQuery.value = { skillId, skillRef };
      pobOpen.value = true;
      loadPobSupports(skillId, skillRef).catch(() => {
        pobState.value = { loading: false, error: true, items: [] };
      });
    }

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
        if (activeTarget.value) {
          onTogglePob(activeTarget.value.skillId, activeTarget.value.skillRef);
        } else if (lastPobQuery.value) {
          onTogglePob(lastPobQuery.value.skillId, lastPobQuery.value.skillRef);
        }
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

    watch([mode, expanded, pobOpen, notesOpen], () =>
      nextTick(placeButtons).catch(() => undefined),
    );

    const isSwapAct = (act: string) => act.startsWith("{");
    const waits = (act: string) =>
      isSwapAct(act) && isSwapPending(JSON.parse(act) as SwapMark);

    function buttonTitle(button: GameButton) {
      if (button.act.startsWith("alert:")) {
        return button.act.slice(6);
      }

      // O botão por cima da linha esconde a dica dela: o motivo do alerta vai nele.
      if (button.over) {
        return (
          root.value?.querySelector<HTMLElement>(
            `[data-hud-act="${CSS.escape(button.act)}"]`,
          )?.dataset.alert ?? ""
        );
      }

      if (button.act === "corner") {
        return t(off.value ? "hud.show_in_game" : "hud.hide_in_game");
      }

      return t(
        waits(button.act) ? "undo.button" : "build_checker.gems.swapped",
      );
    }

    function buttonStyle(act: string) {
      const currentColors = colors.value;

      if (!currentColors) {
        return undefined;
      }

      // O olho não tem caixa; marcar e desfazer têm, com o fundo da skin.
      if (act === "corner") {
        return { color: currentColors.gold };
      }

      return {
        color: waits(act) ? currentColors.gold : currentColors.done,
        borderColor: currentColors.line,
        background: currentColors.background,
      };
    }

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
.ext-gemw__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-2);
  margin-bottom: var(--ext-space-3);
}
.ext-gemw__head-acts {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-1);
}
.ext-gemw__eye {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: 50px;
  height: var(--ext-control-sm);
  color: var(--ext-gold);
  opacity: 0.85;
  cursor: pointer;
  transition:
    opacity 120ms,
    filter 120ms;
}
.ext-gemw__eye:hover {
  opacity: 1;
  filter: brightness(1.25);
}
.ext-gemw__eye-art {
  display: block;
  flex: none;
  width: 1rem;
  height: 1rem;
  object-fit: contain;
  -webkit-user-drag: none;
}
.ext-gemw h3 {
  margin: 0;
  color: var(--ext-gold);
  font: normal var(--ext-text-lg) var(--ext-font-display);
  letter-spacing: 0.04em;
  white-space: nowrap;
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
