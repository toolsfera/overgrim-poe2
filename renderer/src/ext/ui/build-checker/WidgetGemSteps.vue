<template>
  <Widget
    :config="config"
    :removable="false"
    readonly
    move-handles="top-bottom"
    keep-size
    own-game-eye
  >
    <div
      ref="root"
      class="ext-theme ext-gemw"
      :data-off="offInGame || undefined"
    >
      <h3>{{ t("build_checker.gems.pinned_name") }}</h3>
      <p v-if="lag" class="ext-gemw__lag">
        {{ t("build_checker.gems.pinned_lag", lag) }}
      </p>
      <GemStepsList
        v-if="build?.guideGems"
        :character="build.character"
        :findings="build.findings"
        :gems="gems"
        :guide-gems="build.guideGems"
        @vue:updated="placeButtons"
      />
      <p v-else>{{ t("build_checker.gems.pinned_no_guide") }}</p>
    </div>
    <!-- Os botões durante o jogo ficam numa janelinha própria: esta deixa o mouse passar. -->
    <Teleport v-if="buttonHost" :to="buttonHost">
      <button
        v-for="button in buttons"
        :key="button.act"
        type="button"
        :data-act="button.act"
        :data-undo="waits(button.act) || undefined"
        :style="{
          ...buttonStyle(button.act === 'corner' || waits(button.act)),
          ...button.style,
        }"
        :title="
          button.act !== 'corner'
            ? t(
                waits(button.act)
                  ? 'undo.button'
                  : 'build_checker.gems.swapped',
              )
            : t(off ? 'hud.show_in_game' : 'hud.hide_in_game')
        "
      >
        <img v-if="button.act === 'corner' && gemArt" :src="gemArt" alt="" />
        <ExtIcon
          v-if="button.act !== 'wallet'"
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
  ref,
  shallowRef,
  type PropType,
} from "vue";
import Widget from "@/web/overlay/Widget.vue";
import { Host } from "@/web/background/IPC";
import type {
  Anchor,
  Widget as WidgetConfig,
  WidgetManager,
  WidgetSpec,
} from "@/web/overlay/interfaces";
import { isKnownGem } from "../../adapters/ee2-data/gem-text";
import { loadGems } from "../../adapters/ext-data/load-crafting-data";
import type { Gem } from "../../core/reference/gems";
import { extKey, useExtI18n } from "../i18n";
import GemStepsList from "./GemStepsList.vue";
import { ExtIcon } from "../components";
import { useGameButtons } from "../hud/game-button";
import { gameWidgetsHidden } from "../hud/game-widgets";
import { BEHIND, isOffGame, OFF_GAME_FLAG } from "../hud/hud-mode";
import { bringToFrontWallet } from "../hud/hud-wallet-store";
import { widgetImage } from "../dock/widget-icons";
import { isSwapPending, toggleSwap, type SwapMark } from "./gem-swaps-store";
import { selectedBuild } from "./selected-build";
import { buildLag } from "./stage-step-store";
import { GEM_STEPS_TYPE } from "./use-pinned-gems";

/**
 * As trocas de gemas da build do verificador, sobre o jogo. Só mostra: com o overlay fechado o
 * mouse passa direto para o jogo.
 */
export default defineComponent({
  widget: {
    type: GEM_STEPS_TYPE,
    instances: "multi",
    trNameKey: extKey("build_checker.gems.pinned_name"),
  } satisfies WidgetSpec,
  components: { ExtIcon, GemStepsList, Widget },
  props: {
    config: {
      type: Object as PropType<WidgetConfig & { anchor: Anchor }>,
      required: true,
    },
  },
  setup(props) {
    const wm = inject<WidgetManager>("wm")!;
    const { t } = useExtI18n();

    if (props.config.wmFlags[0] === "uninitialized") {
      // No meio, em cima: entre a tela de gemas e o inventário do jogo.
      props.config.anchor = { pos: "tc", x: 50, y: 12 };
      // Sem `invisible-on-blur`: é o que mantém a lista na tela com o overlay fechado.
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
        // O Ctrl+D na tela esconde o resto.
        !wm.widgets.value.some(
          (w) => w.wmZorder === "exclusive" && w.wmWants === "show",
        ),
    );
    const gemArt = computed(() => widgetImage(GEM_STEPS_TYPE));
    const {
      body: buttonHost,
      buttons,
      colors,
      place: placeButtons,
    } = useGameButtons(
      GEM_STEPS_TYPE,
      root,
      () => Host.isElectron && inGame.value,
      () => [props.config.anchor, wm.size.value],
      () => off.value,
      (act) => {
        if (act === "corner")
          wm.setFlag(props.config.wmId, OFF_GAME_FLAG, !off.value);
        else if (act === "wallet") bringToFrontWallet(props.config.wmId);
        else toggleSwap(JSON.parse(act) as SwapMark);
      },
      {
        cornerWidth: () => (gemArt.value ? 50 : 28),
        includeWalletTabs: true,
      },
    );
    /** Marcada há pouco: o botão desfaz. */
    const waits = (act: string) =>
      act !== "corner" &&
      act !== "wallet" &&
      isSwapPending(JSON.parse(act) as SwapMark);
    /** Quadradinhos vazios: o visto só aparece com o mouse em cima. */
    function buttonStyle(corner: boolean) {
      const c = colors.value;
      return c
        ? {
            color: corner ? c.gold : c.done,
            borderColor: corner ? c.gold : c.line,
            background: c.background,
          }
        : undefined;
    }

    const gems = ref<Gem[]>([]);
    loadGems()
      .then((r) => {
        if (r.isOk()) gems.value = r.value.filter((g) => isKnownGem(g.name));
      })
      .catch(() => undefined);
    return {
      t,
      gems,
      build: selectedBuild,
      lag: buildLag,
      root,
      gemArt,
      off,
      offInGame: computed(() => off.value && inGame.value),
      buttonHost,
      buttons,
      waits,
      placeButtons,
      buttonStyle,
    };
  },
});
</script>

<style scoped>
.ext-gemw {
  padding: var(--ext-space-2) var(--ext-space-4) var(--ext-space-3);
  border: var(--ext-frame);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-surface);
  box-shadow: var(--ext-shadow);
  font-size: var(--ext-text-sm);
}
/* Escondida no jogo: guarda o lugar, para o olho não sair de onde estava. */
.ext-gemw[data-off] {
  visibility: hidden;
}
.ext-gemw h3 {
  padding-right: 2rem;
  margin: 0 0 var(--ext-space-1);
  color: var(--ext-gold);
  font: normal var(--ext-text-md) var(--ext-font-display);
}
.ext-gemw p {
  max-width: 20rem;
  margin: 0;
  color: var(--ext-muted);
}
.ext-gemw .ext-gemw__lag {
  max-width: 30rem;
  margin-bottom: var(--ext-space-1);
  color: var(--ext-verdict-caution);
}
</style>
