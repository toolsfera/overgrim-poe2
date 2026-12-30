<template>
  <!-- [ext] Janela grande com o painel de abas ligado: o conteúdo vai para a aba. -->
  <div v-if="docked">
    <Teleport :to="dockPanel ?? 'body'" :disabled="!dockPanel">
      <div v-show="activeDockId === config.wmId" class="ext-docked">
        <AppErrorBoundary :where="config.wmType">
          <slot :isEditing="false" :isMoving="false" />
        </AppErrorBoundary>
      </div>
    </Teleport>
  </div>
  <!-- [ext] Widget de apoio com o modo V3 ligado: o conteúdo vai para a coluna lateral. -->
  <div v-else-if="sided">
    <Teleport :to="sidePanel ?? 'body'" :disabled="!sidePanel">
      <div v-show="activeSideId === config.wmId" class="ext-sided">
        <AppErrorBoundary :where="config.wmType">
          <slot :isEditing="sideEditingId === config.wmId" :isMoving="false" />
        </AppErrorBoundary>
      </div>
    </Teleport>
  </div>
  <div v-else @mousedown="handleMouseDown">
    <div
      ref="widgetEl"
      data-wm-widget
      :data-wm-type="config.wmType"
      :data-ext-hud="hudLayer ? '' : undefined"
      :data-ext-off-game="offInGame ? '' : undefined"
      :class="[
        $style.widget,
        {
          'opacity-75': dragging,
          [$style.off]: offGame,
          [$style.hudDimmed]: hudDimmed,
        },
      ]"
      :data-ext-fit="
        magnet.spot.value ? (magnet.spot.value.fill ? 'fill' : '') : undefined
      "
      :style="widgetPosition"
      @mouseenter="placeActions"
    >
      <div
        ref="walletCardEl"
        :class="[
          $style.walletCard,
          { [$style.walletBehind]: walletPlacement?.isBehind },
        ]"
        :style="walletStyle"
      >
        <button
          v-if="walletPlacement?.isBehind"
          type="button"
          data-wallet-tab
          :class="[
            $style.walletTab,
            walletPlacement.stepDir === 'down'
              ? $style.walletTabBottom
              : $style.walletTabTop,
          ]"
          :title="widgetName"
          @mousedown.stop="focusWallet"
        >
          <img
            v-if="widgetArt"
            :src="widgetArt"
            :class="$style.eyeArt"
            alt=""
          />
          <span>{{ widgetName }}</span>
        </button>
        <!-- [ext] um erro fica nesta janela, sem levar as outras junto -->
        <AppErrorBoundary :where="config.wmType" framed>
          <slot :isEditing="isEditing" :isMoving="dragging || movingHud" />
        </AppErrorBoundary>
      </div>
      <!-- [ext] Segurar a borda move a janela, sem ligar nada antes. -->
      <template v-if="movable && !movingHud">
        <div
          v-for="side in ['top', 'right', 'bottom', 'left']"
          :key="side"
          :class="[$style.edge, $style[`edge_${side}`]]"
          @mousedown="startDrag"
        />
      </template>
      <!-- [ext] Trilho de ações preso à borda de fora da moldura; o nome do ícone sob o
           mouse desliza para o lado de fora, sem cobrir o widget nem o jogo acima. -->
      <div
        :class="[
          $style.rail,
          $style[`rail_${railSide}`],
          $style[`label_${labelSide}`],
        ]"
        v-if="!movingHud"
      >
        <!-- [ext] Janela grande solta: volta a ser aba do painel. -->
        <button
          v-if="redockable"
          type="button"
          @click="redock"
          :class="$style.action"
          :aria-label="t('ext.dock.redock')"
          @mouseenter="showHint('redock', $event)"
          @focus="showHint('redock', $event)"
          @mouseleave="hint = null"
          @blur="hint = null"
        >
          <i class="fas fa-table-columns" aria-hidden="true" />
        </button>
        <button
          v-if="hideable && !eyeShown"
          type="button"
          @click="hide"
          :class="$style.action"
          :aria-label="t('ext.tooltips.widget_hide')"
          @mouseenter="showHint('hide', $event)"
          @focus="showHint('hide', $event)"
          @mouseleave="hint = null"
          @blur="hint = null"
        >
          <i class="fas fa-eye-slash" aria-hidden="true" />
        </button>
        <button
          v-if="canEdit"
          type="button"
          @click="toggleEdit"
          :class="[$style.action, { [$style.active]: isEditing }]"
          :aria-label="t('ext.tooltips.widget_edit')"
          :aria-pressed="editMode === 'inline' ? isEditing : undefined"
          @mouseenter="showHint('edit', $event)"
          @focus="showHint('edit', $event)"
          @mouseleave="hint = null"
          @blur="hint = null"
        >
          <i class="fas fa-pen" aria-hidden="true" />
        </button>
        <!-- [ext] Alça: segurar e arrastar, como na borda. -->
        <button
          v-if="movable"
          type="button"
          @mousedown="startDrag"
          :class="[$style.action, $style.grab]"
          :aria-label="t('ext.tooltips.widget_move')"
          @mouseenter="showHint('move', $event)"
          @focus="showHint('move', $event)"
          @mouseleave="hint = null"
          @blur="hint = null"
        >
          <i class="fas fa-up-down-left-right" aria-hidden="true" />
        </button>
        <button
          v-if="removable"
          type="button"
          @mousedown="startRemoveTimer"
          @mouseup="cancelRemoveTimer"
          @mouseleave="
            cancelRemoveTimer();
            hint = null;
          "
          :class="[
            $style.action,
            $style.removable,
            { [$style.removing]: isRemoving },
          ]"
          :aria-label="t('ext.tooltips.widget_delete')"
          @mouseenter="showHint('delete', $event)"
          @focus="showHint('delete', $event)"
          @blur="hint = null"
        >
          <i class="fas fa-trash-can" aria-hidden="true" />
        </button>
        <span
          v-if="hintLabel"
          :key="hint ?? ''"
          :class="$style.railLabel"
          :style="vertical ? { top: `${hintTop}px` } : undefined"
          role="tooltip"
          >{{ hintLabel }}</span
        >
      </div>
      <!-- [ext] O que fica no jogo: desligado, some lá e continua aqui, apagado. -->
      <button
        v-if="eyeShown"
        type="button"
        :class="$style.eye"
        :title="eyeLabel"
        :aria-label="eyeLabel"
        :aria-pressed="!offGame"
        @click="toggleInGame"
      >
        <img v-if="widgetArt" :src="widgetArt" :class="$style.eyeArt" alt="" />
        <i
          :class="offGame ? 'fas fa-eye-slash' : 'fas fa-eye'"
          aria-hidden="true"
        />
      </button>
      <!-- [ext] Em jogo, pílula [ícone + olho] e clique da aba do wallet sem tirar foco do jogo. -->
      <Teleport v-if="gameEyeHost" :to="gameEyeHost">
        <button
          v-for="button in gameEyeButtons"
          :key="button.act"
          type="button"
          :data-act="button.act"
          :data-tip="button.act === 'wallet' ? widgetName : eyeLabel"
          :aria-label="button.act === 'wallet' ? widgetName : eyeLabel"
          :style="{
            ...gameEyeStyle(button.act === 'corner'),
            ...button.style,
          }"
        >
          <template v-if="button.act === 'corner'">
            <img v-if="widgetArt" :src="widgetArt" alt="" />
            <AppIcon :name="offGame ? 'eye-off' : 'eye'" />
          </template>
        </button>
      </Teleport>
      <!-- [ext] Modo de mover: a janela inteira é a alça, e nada dentro dela responde. -->
      <div
        v-if="movable && movingHud"
        :class="$style.cover"
        @mousedown="startDrag"
      />
    </div>
    <!-- [ext] Linhas-guia enquanto o ponto está encaixado na borda de outro widget. -->
    <div
      v-if="guides.x != null"
      :class="[$style.guide, $style.guideV]"
      :style="{ left: `${guides.x}px` }"
    />
    <div
      v-if="guides.y != null"
      :class="[$style.guide, $style.guideH]"
      :style="{ top: `${guides.y}px` }"
    />
  </div>
</template>

<script lang="ts">
import {
  defineComponent,
  PropType,
  computed,
  inject,
  onMounted,
  onUnmounted,
  provide,
  ref,
} from "vue";
import { Widget, Anchor, WidgetManager } from "./interfaces";
import { useI18n } from "vue-i18n";
import { fitOnScreen } from "./widget-fit"; // [ext]
import { edgePadding } from "@/ext/adapters/ee2-config/addon-settings"; // [ext]
import {
  activeDockId,
  canRedock,
  dockPanel,
  DOCKED_KEY,
  isWidgetDocked,
  overlayOpenedByHotkey,
  redockWidget,
} from "@/ext/ui/dock/dock-store"; // [ext]
import {
  activeSideId,
  canReside,
  isWidgetSided,
  resideWidget,
  sideEditingId,
  sideMeta,
  sidePanel,
} from "@/ext/ui/dock/side-store"; // [ext]
import { watch } from "vue"; // [ext]

import { Host } from "@/web/background/IPC"; // [ext]
import { registry } from "./widget-registry"; // [ext]
import AppErrorBoundary from "@/ext/ui/components/feedback/AppErrorBoundary.vue"; // [ext]
import AppIcon from "@/ext/ui/components/ui/AppIcon.vue"; // [ext]
import { useGameButtons } from "@/ext/ui/hud/game-button"; // [ext]
import {
  minimizedSignature,
  minimizedSlotFor,
  setMinimizedWidget,
} from "@/ext/ui/hud/minimized-dock"; // [ext]
import { gameWidgetsHidden } from "@/ext/ui/hud/game-widgets"; // [ext]
import {
  bringToFrontWallet,
  registerHudRect,
  unregisterHudRect,
  walletMap,
} from "@/ext/ui/hud/hud-wallet-store"; // [ext]
import { isDefaultTitle, widgetImage } from "@/ext/ui/dock/widget-icons"; // [ext]
import {
  BEHIND,
  isHudLayer,
  isOffGame,
  movingHud,
  OFF_GAME_FLAG,
  onlyFixed,
  shouldDimHudWidget,
  staysInGame,
} from "@/ext/ui/hud/hud-mode"; // [ext]
import { useWidgetDrag } from "@/ext/ui/layout/widget-drag"; // [ext]
import { useWindowMagnet } from "@/ext/ui/layout/window-magnet"; // [ext]

/** [ext] Largura do trilho de ações; menos espaço que isso ao lado e ele entra no widget. */
const RAIL_WIDTH_PX = 32;
/** [ext] Espaço para o nome do ícone deslizar para fora; sem ele, desliza por cima do widget. */
const RAIL_LABEL_WIDTH_PX = 200;
/** [ext] Medidas do trilho em pé (top 1rem, botões de 1.5rem + 1px, padding e borda). */
const RAIL_TOP_PX = 16;
const RAIL_BUTTON_PX = 25;
const RAIL_PADDING_PX = 6;
const RAIL_LABEL_HEIGHT_PX = 28;

function useRemovable(remove: () => void) {
  const isRemoving = ref(false);
  let tmid: ReturnType<typeof setTimeout> | null = null;

  function startRemoveTimer() {
    isRemoving.value = true;
    tmid = setTimeout(remove, 1000);
  }
  function cancelRemoveTimer() {
    isRemoving.value = false;
    if (tmid !== null) {
      clearTimeout(tmid);
      tmid = null;
    }
  }

  return { startRemoveTimer, cancelRemoveTimer, isRemoving };
}

export default defineComponent({
  components: { AppErrorBoundary, AppIcon },
  props: {
    config: {
      type: Object as PropType<Widget & { anchor: Anchor }>,
      required: true,
    },
    moveHandles: {
      type: [String, Array] as PropType<string | string[]>,
      default: undefined,
    },
    readonly: {
      type: Boolean,
      default: false,
    },
    removable: {
      type: Boolean,
      default: true,
    },
    hideable: {
      type: Boolean,
      default: true,
    },
    /** [ext] O widget só oferece o lápis quando declara um editor. */
    editMode: String as PropType<"inline" | "settings">,
    /** [ext] Faixa pequena: não encolhe perto da borda da tela, desliza para caber. */
    keepSize: {
      type: Boolean,
      default: false,
    },
    /** [ext] O widget já gerencia o próprio botão de olho em jogo (ex.: WidgetGemSteps). */
    ownGameEye: {
      type: Boolean,
      default: false,
    },
  },
  setup(props) {
    const wm = inject<WidgetManager>("wm")!;

    // [ext] Painel com abas ou coluna lateral: a moldura e as opções flutuantes não aparecem lá dentro.
    const docked = computed(() => isWidgetDocked(props.config));
    const sided = computed(() => isWidgetSided(props.config));
    const inPanel = computed(() => docked.value || sided.value);
    provide(DOCKED_KEY, inPanel);
    const redockable = computed(
      () => canRedock(props.config) || canReside(props.config),
    );
    watch(
      () => [sided.value, props.config.wmId, props.editMode, props.removable],
      ([isSided]) => {
        if (!isSided) return;
        const prev = sideMeta.value[props.config.wmId];
        if (
          prev &&
          prev.editMode === props.editMode &&
          prev.removable === props.removable
        ) {
          return;
        }
        sideMeta.value = {
          ...sideMeta.value,
          [props.config.wmId]: {
            editMode: props.editMode,
            removable: props.removable,
          },
        };
      },
      { immediate: true },
    );
    onUnmounted(() => {
      if (props.config.wmId in sideMeta.value) {
        const next = Object.fromEntries(
          Object.entries(sideMeta.value).filter(
            ([id]) => Number(id) !== props.config.wmId,
          ),
        );
        sideMeta.value = next;
      }
      if (sideEditingId.value === props.config.wmId) {
        sideEditingId.value = null;
      }
    });
    // [ext] abriu por cima de outra janela: vai para o vão livre mais perto
    const widgetEl = ref<HTMLElement | null>(null);
    const walletCardEl = ref<HTMLElement | null>(null);
    const magnet = useWindowMagnet(() => props.config, widgetEl, inPanel);
    // [ext] arrasta pela borda ou, no modo de mover, por qualquer ponto
    const movable = computed(() => props.moveHandles !== "none");
    const {
      dragging,
      guides,
      start: startDrag,
    } = useWidgetDrag(
      () => props.config.anchor,
      () => props.moveHandles,
      widgetEl,
      magnet,
    );

    // [ext] tamanho próprio da faixa, para mantê-la inteira na tela (keepSize)
    const ownSize = ref<{ width: number; height: number } | null>(null);
    const sizeObserver = new ResizeObserver(() => {
      const el = widgetEl.value?.firstElementChild as HTMLElement | null;
      if (el?.offsetWidth)
        ownSize.value = { width: el.offsetWidth, height: el.offsetHeight };
    });
    onMounted(() => {
      const el = widgetEl.value?.firstElementChild;
      if (props.keepSize && el) sizeObserver.observe(el);
    });
    onUnmounted(() => sizeObserver.disconnect());

    const isEditing = ref(false);
    // [ext] Camada fixa do jogo: fica atrás e esmaecida enquanto o overlay está aberto.
    const hudLayer = computed(() => isHudLayer(props.config));
    const offGame = computed(() => isOffGame(props.config));
    const hudDimmed = computed(() =>
      shouldDimHudWidget({
        isHud: hudLayer.value,
        overlayOpen: overlayOpenedByHotkey.value,
        onlyFixed: onlyFixed.value,
        movingHud: movingHud.value,
        dragging: dragging.value,
        editing: isEditing.value,
      }),
    );
    const walletPlacement = computed(() =>
      hudLayer.value && !offGame.value && !dragging.value
        ? walletMap.value.get(props.config.wmId)
        : undefined,
    );
    const walletStyle = computed(() => {
      const p = walletPlacement.value;
      if (!p) return undefined;
      return {
        transform: `translateY(${p.offsetY}px) scale(${p.scale})`,
        transformOrigin: p.stepDir === "down" ? "center bottom" : "center top",
      };
    });
    function resolveZIndex(
      base: number | "exclusive" | null,
    ): number | undefined {
      const p = walletPlacement.value;
      if (p) {
        if (hudDimmed.value) return BEHIND - p.depth;
        return typeof base === "number" && base >= 0
          ? base + (p.total - p.depth)
          : 10 - p.depth;
      }
      if (hudDimmed.value) return BEHIND;
      return typeof base === "number" ? base : undefined;
    }
    function focusWallet() {
      bringToFrontWallet(props.config.wmId);
      if (props.config.wmId != null) wm.bringToTop(props.config.wmId);
    }
    const widgetRectObserver = new ResizeObserver(syncWalletRect);
    function syncWalletRect() {
      if (
        !hudLayer.value ||
        offGame.value ||
        dragging.value ||
        !widgetEl.value
      ) {
        unregisterHudRect(props.config.wmId);
        return;
      }
      const r = widgetEl.value.getBoundingClientRect();
      if (!r.width || !r.height) {
        unregisterHudRect(props.config.wmId);
        return;
      }
      registerHudRect({
        id: props.config.wmId,
        left: r.left,
        top: r.top,
        right: r.right,
        bottom: r.bottom,
      });
    }
    onMounted(() => {
      if (widgetEl.value) widgetRectObserver.observe(widgetEl.value);
      window.addEventListener("resize", syncWalletRect);
      syncWalletRect();
    });
    onUnmounted(() => {
      widgetRectObserver.disconnect();
      window.removeEventListener("resize", syncWalletRect);
      unregisterHudRect(props.config.wmId);
    });
    watch(
      () => [
        hudLayer.value,
        offGame.value,
        dragging.value,
        props.config.anchor.pos,
        props.config.anchor.x,
        props.config.anchor.y,
        wm.size.value.width,
        wm.size.value.height,
        wm.active.value,
      ],
      () => requestAnimationFrame(syncWalletRect),
    );

    const widgetPosition = computed(() => {
      const { anchor, wmZorder, wmType } = props.config;
      // [ext] respiro até a borda do monitor; o que fica sobre o jogo não sai do lugar
      const edge = props.config.wmFlags.includes("invisible-on-blur")
        ? edgePadding()
        : 0;

      // [ext]
      const spot = magnet.spot.value;
      if (spot) {
        return {
          "top": `${spot.top}px`,
          "left": `${spot.left}px`,
          "max-width": `${spot.maxWidth}px`,
          "max-height": `${spot.maxHeight}px`,
          "--ext-fit-width": `${spot.maxWidth}px`,
          "--ext-fit-height": `${spot.maxHeight}px`,
          "z-index": typeof wmZorder === "number" ? wmZorder : undefined,
        };
      }

      // <top, center, bottom><left, center, right>
      let translate: string | undefined;
      let max = { w: 100, h: 100 };
      if (anchor.pos === "tl") {
        translate = undefined;
        max = { w: 100 - anchor.x, h: 100 - anchor.y };
      } else if (anchor.pos === "tc") {
        translate = "translate(-50%, 0%)";
        max = { w: 2 * Math.min(100 - anchor.x, anchor.x), h: 100 - anchor.y };
      } else if (anchor.pos === "tr") {
        translate = "translate(-100%, 0%)";
        max = { w: anchor.x, h: 100 - anchor.y };
      } else if (anchor.pos === "cr") {
        translate = "translate(-100%, -50%)";
        max = { w: anchor.x, h: 2 * Math.min(100 - anchor.y, anchor.y) };
      } else if (anchor.pos === "br") {
        translate = "translate(-100%, -100%)";
        max = { w: anchor.x, h: anchor.y };
      } else if (anchor.pos === "bc") {
        translate = "translate(-50%, -100%)";
        max = { w: 2 * Math.min(100 - anchor.x, anchor.x), h: anchor.y };
      } else if (anchor.pos === "bl") {
        translate = "translate(0%, -100%)";
        max = { w: 100 - anchor.x, h: anchor.y };
      } else if (anchor.pos === "cl") {
        translate = "translate(0%, -50%)";
        max = { w: 100 - anchor.x, h: 2 * Math.min(100 - anchor.y, anchor.y) };
      } else if (anchor.pos === "cc") {
        translate = "translate(-50%, -50%)";
        max = {
          w: 2 * Math.min(100 - anchor.x, anchor.x),
          h: 2 * Math.min(100 - anchor.y, anchor.y),
        };
      }

      // [ext]
      if (props.keepSize && ownSize.value) {
        const { x, y } = fitOnScreen(
          anchor,
          ownSize.value,
          wm.size.value,
          edge,
        );
        return {
          "top": `${y}px`,
          "left": `${x}px`,
          "z-index": resolveZIndex(wmZorder),
        };
      }

      const inset = (percent: number, side: string) =>
        side === "l" || side === "t"
          ? `max(${edge}px, ${percent}%)`
          : side === "c"
            ? `${percent}%`
            : `min(100% - ${edge}px, ${percent}%)`;
      // As janelas soltas o ímã é que afasta da borda; apertadas aqui, ele as mediria menores.
      const within = (percent: number) =>
        wmType === "menu"
          ? `min(${percent}% - ${edge}px, 100% - ${2 * edge}px)`
          : `${percent}%`;
      return {
        "top": inset(anchor.y, anchor.pos[0]),
        "left": inset(anchor.x, anchor.pos[1]),
        "max-width": within(max.w),
        "max-height": within(max.h),
        "transform": translate,
        "z-index": resolveZIndex(wmZorder),
      };
    });

    // [ext] Widget alto: trilho vertical na borda de fora (direita, ou esquerda se não
    // couber; só entra no widget sem espaço dos dois lados), com o nome do ícone
    // deslizando para fora. Widget baixo (uma barra, por exemplo): o trilho em pé
    // passaria da borda de baixo, então vira uma tira deitada colada em cima (ou
    // embaixo, se não couber em cima), com o nome acima ou abaixo dela.
    const railSide = ref<"right" | "left" | "inside" | "top" | "bottom">(
      "right",
    );
    const labelSide = ref<"toRight" | "toLeft" | "above" | "below">("toRight");
    const vertical = computed(
      () => railSide.value !== "top" && railSide.value !== "bottom",
    );
    const settings = computed(() =>
      wm.widgets.value.find((widget) => widget.wmType === "settings"),
    );
    const canEdit = computed(
      () =>
        !props.readonly &&
        (props.editMode === "inline" ||
          (props.editMode === "settings" && !!settings.value)),
    );
    const actionCount = computed(
      () =>
        [
          redockable.value,
          props.hideable,
          canEdit.value,
          props.moveHandles !== "none",
          props.removable,
        ].filter(Boolean).length,
    );
    function placeActions() {
      const rect = widgetEl.value?.getBoundingClientRect();
      if (!rect) return;
      const railHeight =
        RAIL_TOP_PX + actionCount.value * RAIL_BUTTON_PX + RAIL_PADDING_PX;
      if (rect.height < railHeight) {
        if (
          rect.top >=
          RAIL_BUTTON_PX + RAIL_PADDING_PX + RAIL_LABEL_HEIGHT_PX
        ) {
          railSide.value = "top";
          labelSide.value = "above";
        } else {
          railSide.value = "bottom";
          labelSide.value = "below";
        }
        return;
      }
      const spaceRight = window.innerWidth - rect.right;
      const roomy = (space: number) =>
        space >= RAIL_WIDTH_PX + RAIL_LABEL_WIDTH_PX;
      if (spaceRight >= RAIL_WIDTH_PX) {
        railSide.value = "right";
        labelSide.value = roomy(spaceRight) ? "toRight" : "toLeft";
      } else if (rect.left >= RAIL_WIDTH_PX) {
        railSide.value = "left";
        labelSide.value = roomy(rect.left) ? "toLeft" : "toRight";
      } else {
        railSide.value = "inside";
        labelSide.value = "toLeft";
      }
    }

    // [ext] esconder só no jogo; o botão aparece ao arrumar a tela (com ícone do widget + olho)
    const { t } = useI18n();
    const eyeShown = computed(
      () => (movingHud.value || onlyFixed.value) && staysInGame(props.config),
    );
    const widgetArt = computed(() => widgetImage(props.config.wmType));
    const widgetName = computed(() => {
      const spec = registry.widgets.find(
        (item) => item.widget.type === props.config.wmType,
      )?.widget;
      const own = props.config.wmTitle.replace(/^\{icon=[^}]+\}\s*/, "");
      if (own && !isDefaultTitle(props.config.wmType, own)) return own;
      return spec?.trNameKey ? t(spec.trNameKey) : props.config.wmType;
    });
    const eyeLabel = computed(
      () =>
        `${widgetName.value} — ${t(offGame.value ? "ext.hud.show_in_game" : "ext.hud.hide_in_game")}`,
    );
    const inGame = computed(
      () =>
        !wm.active.value &&
        props.config.wmWants === "show" &&
        !gameWidgetsHidden.value &&
        !wm.widgets.value.some(
          (w) => w.wmZorder === "exclusive" && w.wmWants === "show",
        ),
    );
    const offInGame = computed(() => offGame.value && inGame.value);
    const eyeId = `hud-eye-${props.config.wmId}`;
    watch(
      () =>
        [
          Host.isElectron &&
            hudLayer.value &&
            !props.ownGameEye &&
            offInGame.value &&
            !docked.value &&
            !sided.value,
          widgetArt.value ? 50 : 28,
        ] as const,
      ([hidden, width]) => setMinimizedWidget(eyeId, hidden, width),
      { immediate: true },
    );
    onUnmounted(() => setMinimizedWidget(eyeId, false, 0));
    const {
      body: gameEyeHost,
      buttons: gameEyeButtons,
      colors: gameEyeColors,
    } = useGameButtons(
      eyeId,
      walletCardEl,
      () =>
        Host.isElectron &&
        hudLayer.value &&
        !props.ownGameEye &&
        inGame.value &&
        !docked.value &&
        !sided.value,
      () => [
        props.config.anchor,
        wm.size.value,
        walletPlacement.value?.offsetY,
        walletPlacement.value?.depth,
        minimizedSignature.value,
      ],
      () => offGame.value,
      (act) => {
        if (act === "corner") {
          wm.setFlag(props.config.wmId, OFF_GAME_FLAG, !offGame.value);
        } else if (act === "wallet") {
          focusWallet();
        }
      },
      {
        cornerWidth: () => (widgetArt.value ? 50 : 28),
        includeWalletTabs: true,
        noTicks: true,
        offCornerRect: () => minimizedSlotFor(eyeId, wm.size.value),
      },
    );
    function gameEyeStyle(corner: boolean) {
      if (!corner) return undefined;
      return { color: gameEyeColors.value?.gold };
    }

    const { startRemoveTimer, cancelRemoveTimer, isRemoving } = useRemovable(
      () => {
        wm.remove(props.config.wmId);
      },
    );

    // [ext] Nome do ícone sob o mouse; muda com o estado (editando, segurando).
    type ActionHint = "redock" | "hide" | "edit" | "move" | "delete";
    const hint = ref<ActionHint | null>(null);
    const hintTop = ref(0);
    function showHint(key: ActionHint, e: Event) {
      hint.value = key;
      hintTop.value = (e.currentTarget as HTMLElement).offsetTop;
    }
    const hintLabel = computed(() => {
      const key = hint.value;
      if (!key) return null;
      if (key === "redock")
        return t(
          canReside(props.config) ? "ext.side_panel.redock" : "ext.dock.redock",
        );
      const on =
        (key === "edit" && isEditing.value) ||
        (key === "delete" && isRemoving.value);
      return t(`ext.tooltips.widget_rail.${key}${on ? "_on" : ""}`);
    });

    return {
      t,
      magnet,
      docked,
      sided,
      sidePanel,
      activeSideId,
      sideEditingId,
      redockable,
      redock() {
        if (canReside(props.config)) {
          resideWidget(wm.setFlag, props.config.wmId);
        } else {
          redockWidget(wm.setFlag, props.config.wmId);
        }
      },
      dockPanel,
      activeDockId,
      movable,
      movingHud,
      hudLayer,
      hudDimmed,
      offGame,
      eyeShown,
      toggleInGame() {
        wm.setFlag(props.config.wmId, OFF_GAME_FLAG, !offGame.value);
      },
      dragging,
      startDrag,
      widgetEl,
      walletCardEl,
      walletPlacement,
      walletStyle,
      focusWallet,
      widgetArt,
      widgetName,
      eyeLabel,
      offInGame,
      gameEyeHost,
      gameEyeButtons,
      gameEyeStyle,
      placeActions,
      railSide,
      labelSide,
      vertical,
      guides,
      widgetPosition,
      handleMouseDown() {
        // @TODO: why null check?
        if (props.config.wmId != null) {
          if (walletPlacement.value) bringToFrontWallet(props.config.wmId);
          wm.bringToTop(props.config.wmId);
        }
      },
      isEditing,
      canEdit,
      hide() {
        wm.hide(props.config.wmId);
      },
      toggleEdit() {
        if (!canEdit.value) return;
        if (props.editMode === "inline") {
          isEditing.value = !isEditing.value;
          return;
        }
        if (props.editMode === "settings" && settings.value) {
          const id = settings.value.wmId;
          wm.setFlag(id, `settings::widget=${props.config.wmId}`, true);
          wm.show(id);
        }
      },
      startRemoveTimer,
      cancelRemoveTimer,
      isRemoving,
      hint,
      hintTop,
      showHint,
      hintLabel,
    };
  },
});
</script>

<style lang="postcss" module>
.widget {
  position: absolute;
  display: flex;

  &:not(:hover) {
    .rail {
      display: none;
    }
  }
}

/*
 * [ext] Trilho de ícones preso à borda de fora da moldura, como uma alça do widget.
 * Cores dos tokens globais do addon (ext/ui/theme/tokens.css).
 */
.rail {
  position: absolute;
  top: 1rem;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding: 2px;
  border: var(--ext-frame);
  background: var(--ext-panel);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.6);
}

/* Colado na moldura: sem borda e sem canto arredondado do lado que encosta. */
.rail_right {
  left: 100%;
  border-left: none;
  border-radius: 0 3px 3px 0;
}

.rail_left {
  right: 100%;
  border-right: none;
  border-radius: 3px 0 0 3px;
}

.rail_inside {
  right: 0;
  border-right: none;
  border-radius: 3px 0 0 3px;
}

/* Deitada, para widgets baixos: colada na borda de cima (ou de baixo), à direita. */
.rail_top,
.rail_bottom {
  flex-direction: row;
  right: 0;
}

.rail_top {
  top: auto;
  bottom: 100%;
  border-bottom: none;
  border-radius: 3px 3px 0 0;
}

.rail_bottom {
  top: 100%;
  border-top: none;
  border-radius: 0 0 3px 3px;
}

.railLabel {
  position: absolute;
  display: flex;
  align-items: center;
  height: 1.5rem;
  margin-top: 0;
  padding: 0 0.5rem;
  white-space: nowrap;
  border: 1px solid var(--ext-field-line);
  border-radius: 2px;
  background: var(--ext-panel);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.7);
  color: var(--ext-gold);
  font-size: 0.75rem;
  pointer-events: none;
  animation: railLabelIn 120ms ease-out;
}

.label_toRight .railLabel {
  left: calc(100% + 3px);
  --rail-slide: -4px;
}

.label_toLeft .railLabel {
  right: calc(100% + 3px);
  --rail-slide: 4px;
}

.label_above .railLabel {
  right: 0;
  bottom: calc(100% + 3px);
  --rail-slide-y: 4px;
}

.label_below .railLabel {
  right: 0;
  top: calc(100% + 3px);
  --rail-slide-y: -4px;
}

@keyframes railLabelIn {
  from {
    opacity: 0;
    transform: translate(var(--rail-slide, 0), var(--rail-slide-y, 0));
  }
}

@media (prefers-reduced-motion: reduce) {
  .railLabel {
    animation: none;
  }
}

.action {
  position: relative;
  display: grid;
  place-items: center;
  width: 1.625rem;
  height: 1.5rem;
  border-radius: 2px;
  color: var(--ext-muted);
  font-size: 0.75rem;
  overflow: hidden;

  &:hover {
    background: var(--ext-hover);
    color: var(--ext-gold);
  }

  &.active {
    background: var(--ext-selected);
    color: var(--ext-gold);
  }

  /* Excluir: segurar 1 s; a barra vermelha enche de baixo enquanto segura. */
  &.removable:hover {
    color: var(--ext-verdict-skip);
  }

  &.removable::after {
    content: "";
    position: absolute;
    inset: auto 0 0 0;
    height: 0;
    background: color-mix(in srgb, var(--ext-verdict-skip) 35%, transparent);
  }

  &.removing::after {
    height: 100%;
    transition: height 1s linear;
  }
}

.guide {
  position: fixed;
  z-index: 9999;
  pointer-events: none;
  border: 0 dashed color-mix(in srgb, var(--ext-gold) 85%, transparent);
}

.guideV {
  top: 0;
  bottom: 0;
  border-left-width: 1px;
}

.guideH {
  left: 0;
  right: 0;
  border-top-width: 1px;
}

/* [ext] A borda da janela, um pouco para dentro e para fora da moldura. */
.edge {
  position: absolute;
  z-index: 1;
  cursor: move;
}

.edge_top,
.edge_bottom {
  left: -6px;
  right: -6px;
  height: 10px;
}

.edge_left,
.edge_right {
  top: 4px;
  bottom: 4px;
  width: 10px;
}

.edge_top {
  top: -6px;
}

.edge_bottom {
  bottom: -6px;
}

.edge_left {
  left: -6px;
}

.edge_right {
  right: -6px;
}

.widget:has(> .edge:hover)::after,
.cover {
  position: absolute;
  inset: -3px;
  border: 1px solid var(--ext-gold);
  border-radius: var(--ext-radius);
}

.widget:has(> .edge:hover)::after {
  content: "";
  pointer-events: none;
}

/* Tracejado enquanto espera; cheio e tingido na que está sob o mouse. */
.cover {
  z-index: 2;
  border-style: dashed;
  cursor: move;
}

.cover:hover {
  border-style: solid;
  background: color-mix(in srgb, var(--ext-gold) 12%, transparent);
}

/* Escondido no jogo: apagado, menos o olho que o traz de volta. */
.off > :first-child {
  opacity: 0.3;
}

/* [ext] Camada fixa do jogo atrás do overlay: esmaecida, sem disputar foco com as janelas. */
.hudDimmed {
  opacity: 0.22;
  transition: opacity 150ms ease;

  &:hover,
  &:focus-within {
    opacity: 0.92;
  }
}

.walletCard {
  position: relative;
  display: flex;
  transition:
    transform 180ms ease,
    filter 180ms ease;
}

.walletBehind {
  filter: brightness(0.76);

  &:hover {
    filter: brightness(0.95);
  }
}

@media (prefers-reduced-motion: reduce) {
  .walletCard {
    transition: none;
  }
}

.walletTab {
  position: absolute;
  left: 6px;
  right: 6px;
  z-index: 4;
  display: flex;
  align-items: center;
  gap: 6px;
  height: 24px;
  padding: 0 8px;
  border: 1px solid var(--ext-edge);
  border-radius: var(--ext-radius);
  background: var(--ext-panel);
  color: var(--ext-gold);
  font-size: 0.72rem;
  font-family: var(--ext-font-display);
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.walletTabTop {
  top: -12px;
}

.walletTabBottom {
  bottom: -12px;
}

.widget[data-ext-off-game] .walletCard {
  visibility: hidden;
}

.eye {
  position: absolute;
  top: 4px;
  right: 4px;
  z-index: 5;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  width: auto;
  min-width: 2rem;
  height: 2rem;
  padding: 0 6px;
  border: 1px solid var(--ext-gold);
  border-radius: var(--ext-radius);
  background: var(--ext-panel);
  color: var(--ext-gold);

  &:hover {
    background: var(--ext-panel-raised);
  }
}

/* O widget que reserva um lugar para o olho recebe ele ali, dentro da própria faixa. */
.widget:has([data-hud-corner]) .eye {
  position-anchor: --ext-hud-corner;
  inset: auto;
  top: anchor(top);
  left: anchor(left);
  width: anchor-size(width);
  min-width: 0;
  height: anchor-size(height);
  padding: 0;
  border-color: transparent;
  background: none;
}

.eyeArt {
  width: 1rem;
  height: 1rem;
  object-fit: contain;
  flex-shrink: 0;
}

.off .eye {
  border-color: var(--ext-line);
  color: var(--ext-muted);
}

.grab {
  cursor: move;
}
</style>

<style lang="postcss">
.widget-default-style {
  @apply rounded;
  @apply bg-gray-900;
  box-shadow:
    0 1px 3px 0 rgba(0, 0, 0, 0.75),
    0 1px 2px 0 rgba(0, 0, 0, 0.75);
}
</style>
