<template>
  <widget
    :config="config"
    edit-mode="inline"
    :hideable="false"
    :removable="false"
    :move-handles="v3Topbar ? 'none' : 'corners'"
    v-slot="{ isEditing }"
  >
    <!-- [ext] Menu no visual do addon: widgets por categoria e catálogo para adicionar. -->
    <AppWindowFrame>
      <div
        class="ext-theme ext-menu"
        :class="{
          'ext-menu--v3': v3Topbar,
          'ext-menu--compact': v3Topbar && !layoutSpec.showMenuLabels,
        }"
      >
        <div class="ext-menu__bar">
          <MenuBrand
            :vertical="!v3Topbar && multiline"
            :compact="v3Topbar && layoutSpec.tier === 'notebook'"
          />
          <div ref="groupList" class="ext-menu__groups">
            <AppInsetGroup
              v-for="group in widgetGroups"
              :key="group.category"
              :title="
                v3Topbar && !layoutSpec.showMenuLabels
                  ? ''
                  : t(`ext.widget_menu.categories.${group.category}`)
              "
              :data-tour="group.category"
            >
              <div class="ext-menu__icons">
                <div
                  v-for="widget in group.items"
                  :key="widget.wmId"
                  class="ext-menu__slot"
                  :class="{
                    'ext-menu__slot--confirm': confirmId === widget.wmId,
                  }"
                  @mouseleave="confirmId = null"
                >
                  <!-- [ext] Arte do addon quando o tipo tem ícone pintado. -->
                  <AppItemSlot
                    button
                    :class="{
                      'ext-menu__btn--text': !widget.image && !widget.icon,
                    }"
                    :image="widget.image"
                    :icon="widget.glyph"
                    :mark="widget.copy"
                    :active="widget.on"
                    :danger="confirmId === widget.wmId"
                    :label="widget.name"
                    :data-tour="widget.wmType"
                    @click="toggle(widget)"
                  >
                    <i
                      v-if="!widget.image && widget.savedIcon"
                      class="fas"
                      :class="widget.savedIcon"
                      aria-hidden="true"
                    />
                    <span v-if="widget.title">{{ widget.title }}</span>
                  </AppItemSlot>
                  <!-- Remover: o primeiro clique arma, o segundo remove; sair do ícone desarma. -->
                  <button
                    v-if="widget.removable"
                    type="button"
                    class="ext-menu__remove"
                    :title="removeLabel(widget)"
                    :aria-label="removeLabel(widget)"
                    @click="removeWidget(widget.wmId)"
                  >
                    <i
                      class="fas"
                      :class="
                        confirmId === widget.wmId ? 'fa-trash-can' : 'fa-xmark'
                      "
                      aria-hidden="true"
                    />
                  </button>
                </div>
                <!-- [ext] Escolher o que fica na tela durante o jogo. -->
                <AppItemSlot
                  v-if="group.category === 'pinned'"
                  button
                  :icon="pinning ? 'close' : 'pushpin'"
                  :active="pinning"
                  :label="t(pinning ? 'ext.pins.close' : 'ext.pins.open')"
                  data-tour="pins"
                  @click="pinning = !pinning"
                />
              </div>
            </AppInsetGroup>
          </div>
          <div class="ext-menu__tools">
            <AppItemSlot
              button
              class="ext-menu__tool"
              :icon="adding ? 'close' : 'plus'"
              :active="adding"
              :label="
                adding
                  ? t('ext.widget_menu.add_close')
                  : t('ext.widget_menu.add')
              "
              data-tour="add"
              @click="toggleCatalog(false)"
            />
            <AppItemSlot
              button
              class="ext-menu__tool ext-menu__tool--search"
              icon="search"
              :active="adding && searchMode"
              :label="t('ext.widget_menu.search_open')"
              @click="toggleCatalog(true)"
            />
          </div>
          <div v-if="v3Topbar" class="ext-menu__v3-end">
            <AppButton
              v-if="showStepChip"
              small
              :variant="stepChipOpen ? 'primary' : 'default'"
              :label="t('ext.side_panel.step_chip', [stepCount])"
              @click="stepChipOpen = !stepChipOpen"
            />
            <MenuExtras
              :vertical="false"
              :show-label="layoutSpec.showMenuLabels"
            />
            <AppItemSlot
              button
              :image="settingsArt"
              icon="settings"
              :label="t('ext.decider.settings')"
              @click="openSettings"
            />
          </div>
          <!-- [ext] atalhos do addon numa coluna só deles, fora da fila de janelas -->
          <MenuExtras v-else :vertical="multiline" />
        </div>
        <!-- [ext] O campo de colar item do EE2 saiu: o preço abre pelo atalho. -->
      </div>
    </AppWindowFrame>
    <!-- [ext] O que o menu abre fica por cima das janelas: crescendo, ele empurraria todas. -->
    <div
      v-if="adding || pinning || isEditing"
      class="ext-theme ext-menu__pop"
      :data-up="popUp || undefined"
      :data-end="popEnd || undefined"
      :style="{ '--pop-room': `${popRoom}px` }"
    >
      <WidgetCatalog
        v-if="adding"
        :entries="catalog"
        :autofocus="searchMode"
        @pick="createOfType"
      />
      <PinnedPicker v-if="pinning" :name-of="nameOf" />
      <div v-if="isEditing" class="ext-menu__foot">
        <ui-toggle v-model="config.alwaysShow">{{
          t(":always_show")
        }}</ui-toggle>
      </div>
    </div>
    <Teleport v-if="adding || pinning" to="#overlay-window">
      <div class="ext-menu-shade" @click="closePop" />
    </Teleport>
  </widget>
</template>

<script lang="ts">
import {
  defineComponent,
  PropType,
  computed,
  inject,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from "vue";
import { getAddonSettings } from "@/ext/adapters/ee2-config/addon-settings"; // [ext]
import { overlayLayoutFor } from "@/ext/core/layout/overlay-layout"; // [ext]
import {
  currentStep,
  stepReady,
} from "@/ext/ui/build-checker/stage-step-store"; // [ext]
import {
  activeDockId,
  isDockableType,
  isWidgetDocked,
} from "@/ext/ui/dock/dock-store"; // [ext]
import { stepChipOpen } from "@/ext/ui/dock/side-store"; // [ext]
import { useOpenWidget } from "@/ext/ui/composables/use-open-widget"; // [ext]
import { useDialog } from "@/ext/ui/composables/use-dialog"; // [ext]
import { useLeaveOverlay } from "@/ext/ui/composables/use-leave-overlay"; // [ext]
import { offerUndo } from "@/ext/ui/toast/toast-store"; // [ext]
import { AppConfig } from "@/web/Config"; // [ext]
import UiToggle from "@/web/ui/UiToggle.vue";
import {
  Widget as IWidget,
  WidgetManager,
  WidgetMenu,
  WidgetSpec,
} from "./interfaces";
import { registry } from "./widget-registry";
import Widget from "./Widget.vue";
import { useI18nNs } from "@/web/i18n";
import {
  DEFAULT_SAVED_ICONS,
  isDefaultTitle,
  WIDGET_TYPE_ICONS,
  widgetImage,
} from "@/ext/ui/dock/widget-icons"; // [ext]
import { useShrinkWrap } from "@/ext/ui/dock/use-shrink-wrap"; // [ext]
import MenuExtras from "@/ext/ui/dock/MenuExtras.vue"; // [ext]
import MenuBrand from "@/ext/ui/dock/MenuBrand.vue"; // [ext]
import { groupByCategory } from "@/ext/ui/dock/widget-categories"; // [ext]
import { widgetCategory } from "@/ext/ui/dock/widget-categories"; // [ext]
import PinnedPicker from "@/ext/ui/hud/PinnedPicker.vue"; // [ext]
import { isPinKind, isPinned, pinWidget } from "@/ext/ui/hud/pinned-widgets"; // [ext]
import WidgetCatalog from "@/ext/ui/dock/WidgetCatalog.vue"; // [ext]
import {
  AppButton,
  AppWindowFrame,
  AppItemSlot,
  AppInsetGroup,
} from "@/ext/ui/components"; // [ext]

/** [ext] Folga entre o que abre e a borda da tela. */
const POP_GAP_PX = 16;

export default defineComponent({
  widget: {
    type: "menu",
    instances: "single",
    initInstance: (): WidgetMenu => {
      return {
        wmId: 0,
        wmType: "menu",
        wmTitle: "",
        wmWants: "show",
        wmZorder: 1,
        wmFlags: ["invisible-on-blur", "menu::skip"],
        anchor: {
          pos: "tl",
          x: 0, // [ext] no canto, como "Organizar janelas" deixa
          y: 0,
        },
        // [ext] A janela aberta continua no menu, acesa: sem isto ele encolhe a cada clique.
        alwaysShow: true,
      };
    },
  } satisfies WidgetSpec,
  components: {
    MenuBrand,
    MenuExtras,
    Widget,
    UiToggle,
    WidgetCatalog,
    PinnedPicker,
    AppButton,
    AppWindowFrame,
    AppItemSlot,
    AppInsetGroup,
  },
  props: {
    config: {
      type: Object as PropType<WidgetMenu>,
      required: true,
    },
  },
  setup(props) {
    const wm = inject<WidgetManager>("wm")!;
    const { t } = useI18nNs("widget_menu");

    const v3Topbar = computed(() => getAddonSettings(AppConfig()).layout.dock);
    const screen = ref({
      width: window.innerWidth,
      height: window.innerHeight,
    });
    const onResize = () => {
      screen.value = { width: window.innerWidth, height: window.innerHeight };
    };
    const layoutSpec = computed(() => overlayLayoutFor(screen.value));
    const showStepChip = computed(
      () =>
        v3Topbar.value && stepReady.value && !layoutSpec.value.showStepInline,
    );
    const stepCount = computed(() => currentStep.value?.changes?.length ?? 0);
    const settingsArt = computed(() => widgetImage("settings"));

    const widgets = computed(() => {
      return wm.widgets.value
        .filter(
          (widget) =>
            !widget.wmFlags.includes("menu::skip") &&
            (!v3Topbar.value || isDockableType(widget.wmType)) &&
            (props.config.alwaysShow ||
              widget.wmWants === "hide" ||
              isPinKind(widget)), // [ext] os fixos ficam sempre no menu,
        )
        .map((widget) => {
          const regexMatch = widget.wmTitle.match(
            /^(?:\{icon=(?<icon>[^}]+)\}\s*)?(?<title>.*)$/,
          );
          // [ext] Sem título salvo, usa o nome traduzido do tipo em vez de "#<id>".
          const trNameKey = registry.widgets.find(
            ({ widget: spec }) => spec.type === widget.wmType,
          )?.widget.trNameKey;
          const typeName = trNameKey ? t(trNameKey) : undefined;
          // [ext] O título padrão do tipo ("XP") não é escolha do usuário: vale a arte.
          const rawTitle = regexMatch?.groups!.title ?? "";
          const byDefault = isDefaultTitle(widget.wmType, rawTitle);
          const savedTitle = byDefault ? "" : rawTitle;
          // [ext] Sem título salvo, widgets com ícone conhecido mostram só o ícone
          // (nome no tooltip) para a barra não vazar da tela com muitos widgets.
          const savedIcon = regexMatch?.groups!.icon;
          const glyph =
            savedIcon || savedTitle
              ? undefined
              : WIDGET_TYPE_ICONS[widget.wmType];
          const icon = savedIcon ?? glyph;
          const spec = registry.widgets.find(
            ({ widget: s }) => s.type === widget.wmType,
          )?.widget;
          const sameType = wm.widgets.value.filter(
            (w) => w.wmType === widget.wmType,
          );
          return {
            wmId: widget.wmId,
            wmType: widget.wmType,
            wmFlags: widget.wmFlags,
            // [ext] Nome para leitores de tela e o botão de remover.
            // Duas buscas prontas têm o mesmo ícone: a dica diz qual é qual.
            name:
              savedTitle ||
              (byDefault && sameType.length > 1
                ? `${typeName}: ${rawTitle}`
                : typeName) ||
              `#${widget.wmId}`,
            // [ext] Só os tipos que se pode criar de novo saem do menu.
            removable: spec?.instances === "multi",
            copy:
              sameType.length > 1
                ? sameType.findIndex((w) => w.wmId === widget.wmId) + 1
                : undefined,
            wmWants: widget.wmWants,
            // [ext] Nos fixos, aceso é estar à vista durante o jogo.
            pinned: isPinKind(widget),
            on: isPinKind(widget)
              ? isPinned(widget)
              : widget.wmWants === "show",
            title:
              savedTitle ||
              (!icon ? (typeName ?? `#${widget.wmId}`) : undefined),
            icon,
            glyph,
            savedIcon,
            image:
              icon &&
              (!savedIcon || savedIcon === DEFAULT_SAVED_ICONS[widget.wmType])
                ? widgetImage(widget.wmType)
                : undefined,
          };
        });
    });

    const openExtWidget = useOpenWidget(); // [ext]
    // [ext] o menu acaba onde os ícones acabam, sem um vazio no fim da linha
    const groupList = ref<HTMLElement | null>(null);
    const { multiline } = useShrinkWrap(groupList, () => widgets.value);
    // [ext] Catálogo para adicionar, aberto no próprio menu (sem o popover branco).
    const adding = ref(false);
    const searchMode = ref(false);
    function toggleCatalog(withSearch: boolean) {
      if (adding.value && searchMode.value === withSearch) {
        adding.value = false;
        searchMode.value = false;
        return;
      }
      searchMode.value = withSearch;
      adding.value = true;
    }
    // [ext] Para que lado ele abre: o que tem mais espaço a partir do menu.
    const popUp = ref(false);
    const popEnd = ref(false);
    const popRoom = ref(0);
    function placePop() {
      const menu = groupList.value
        ?.closest(".ext-frame")
        ?.getBoundingClientRect();
      if (!menu) return;
      const below = window.innerHeight - menu.bottom;
      popUp.value = menu.top > below;
      popEnd.value = menu.left > window.innerWidth - menu.right;
      popRoom.value = Math.max(menu.top, below) - POP_GAP_PX;
    }
    /** [ext] A lista do que fica fixo no jogo; abre no lugar do catálogo. */
    const pinning = ref(false);
    watch(
      [adding, pinning],
      ([add, pin], [added]) => {
        if (add && pin) (added ? adding : pinning).value = false;
        placePop();
      },
      { flush: "sync" },
    );
    onMounted(() => {
      window.addEventListener("resize", onResize);
      placePop();
    });
    onBeforeUnmount(() => window.removeEventListener("resize", onResize));
    function closePop() {
      adding.value = false;
      searchMode.value = false;
      pinning.value = false;
    }
    useLeaveOverlay(closePop); // [ext]
    // [ext] Esc fecha só o catálogo
    useDialog(() => adding.value || pinning.value, closePop);
    // [ext] Remover em dois cliques no "x" do ícone.
    const confirmId = ref<number | null>(null);
    // [ext] Tipos que dá para criar; o que já está no menu aparece marcado no catálogo.
    const catalog = computed(() => {
      const present = new Set(wm.widgets.value.map((w) => w.wmType));
      return registry.widgets
        .filter(({ widget }) => widget.instances === "multi")
        .map(({ widget }) => ({
          type: widget.type,
          name: t(widget.trNameKey ?? widget.type),
          present: present.has(widget.type),
        }));
    });

    return {
      t,
      v3Topbar,
      layoutSpec,
      showStepChip,
      stepChipOpen,
      stepCount,
      settingsArt,
      openSettings() {
        const settings = wm.widgets.value.find((w) => w.wmType === "settings");
        if (settings) wm.show(settings.wmId);
      },
      groupList,
      multiline,
      widgets,
      adding,
      searchMode,
      toggleCatalog,
      pinning,
      closePop,
      /** [ext] O título que a pessoa deu, ou o nome do tipo. */
      nameOf(type: string, widget?: IWidget) {
        const spec = registry.widgets.find((w) => w.widget.type === type);
        const typeName = t(spec?.widget.trNameKey ?? type);
        const own = widget?.wmTitle.replace(/^\{icon=[^}]+\}\s*/, "");
        return own && !isDefaultTitle(type, own) ? own : typeName;
      },
      popUp,
      popEnd,
      popRoom,
      confirmId,
      removeWidget(wmId: number) {
        if (confirmId.value !== wmId) {
          confirmId.value = wmId;
          return;
        }
        confirmId.value = null;
        const before = AppConfig().widgets;
        wm.remove(wmId);
        // [ext]
        offerUndo("widget", () => (AppConfig().widgets = before));
      },
      widgetGroups: computed(() =>
        groupByCategory(
          widgets.value,
          (w) => w.wmType,
          (w) => (w.pinned ? "pinned" : widgetCategory(w.wmType)),
        ),
      ),
      catalog,
      removeLabel: (widget: { wmId: number; name: string }) =>
        confirmId.value === widget.wmId
          ? t("ext.widget_menu.remove_confirm")
          : t("ext.widget_menu.remove", [widget.name]),
      createOfType(type: string) {
        // [ext] Janela do addon que já existe: mostra a que está aberta em vez de
        // criar outra igual (abas repetidas no painel).
        if (type.startsWith("ext-") && openExtWidget) openExtWidget(type);
        else wm.create(type);
        adding.value = false;
      },
      toggle(
        widget: Pick<IWidget, "wmId" | "wmType" | "wmFlags"> & {
          on: boolean;
          pinned: boolean;
        },
      ) {
        if (widget.pinned && !widget.on) {
          pinWidget(wm, widget.wmId); // [ext]
          return;
        }
        if (
          v3Topbar.value &&
          widget.on &&
          isWidgetDocked(widget) &&
          activeDockId.value !== widget.wmId
        ) {
          activeDockId.value = widget.wmId;
          return;
        }
        if (!widget.on) {
          wm.show(widget.wmId);
        } else {
          wm.hide(widget.wmId);
        }
      },
    };
  },
});
</script>

<style scoped>
.ext-menu {
  /* A marca soma a largura dela: os grupos quebram como antes. */
  max-width: calc(min(52rem, 64vw) + 9rem);
  border: var(--ext-frame);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-surface);
}
.ext-menu--v3 {
  max-width: none;
  width: 100%;
}
.ext-menu--v3 .ext-menu__bar {
  width: 100%;
  align-items: center;
  gap: var(--ext-space-3);
  padding: var(--ext-frame-pad) var(--ext-window-pad);
}
.ext-menu--v3 .ext-menu__groups {
  flex: 0 1 auto;
  flex-wrap: nowrap;
  overflow-x: auto;
  scrollbar-width: none;
}
.ext-menu--v3 .ext-menu__groups::-webkit-scrollbar {
  display: none;
}
.ext-menu__tools {
  display: flex;
  flex: none;
  align-items: center;
  gap: var(--ext-space-1);
  align-self: flex-end;
  margin-bottom: calc(var(--ext-space-2) + 1px);
}
.ext-menu--v3 .ext-menu__tools {
  align-self: center;
  margin-bottom: 0;
  padding-left: var(--ext-space-2);
  border-left: 1px solid var(--ext-line);
}
.ext-menu__tool {
  border-color: var(--ext-line);
}
.ext-menu--compact {
  --ext-slot-size: 2rem;
}
/* O "+" abre o mesmo catálogo, com a busca dentro. */
.ext-menu--compact .ext-menu__tool--search {
  display: none;
}
.ext-menu--compact .ext-menu__bar {
  padding: var(--ext-space-1) var(--ext-space-2);
  gap: var(--ext-space-2);
}
.ext-menu--compact .ext-menu__groups {
  gap: var(--ext-space-1);
  mask-image: linear-gradient(to right, #000 calc(100% - 1.25rem), transparent);
}
/* No notebook cabem todos os grupos: menos moldura em volta de cada um. */
.ext-menu--compact .ext-menu__groups :deep(.ext-well) {
  padding: 2px;
}
.ext-menu--compact .ext-menu__icons {
  gap: 2px;
}
.ext-menu--compact .ext-menu__tools {
  padding-left: var(--ext-space-1);
}
.ext-menu--compact .ext-menu__v3-end {
  gap: var(--ext-space-1);
}
.ext-menu__v3-end {
  display: flex;
  flex: none;
  align-items: center;
  gap: var(--ext-space-2);
  margin-left: auto;
}
.ext-menu__groups {
  display: flex;
  flex: 0 1 auto;
  flex-wrap: wrap;
  align-items: stretch;
  gap: var(--ext-space-2);
  min-width: 0;
}
.ext-menu__bar {
  display: flex;
  align-items: stretch;
  gap: var(--ext-space-2);
  padding: var(--ext-space-3) var(--ext-space-3) var(--ext-space-2);
}
.ext-menu__icons {
  display: flex;
  gap: var(--ext-space-1);
}
.ext-menu__slot {
  position: relative;
}
/* Aberta tem um traço embaixo; fechada fica apagada. Contorno em todas não destacava nenhuma. */
.ext-menu__slot :deep(.ext-slot--on:not(.ext-slot--danger)) {
  border-color: var(--ext-line);
  box-shadow: inset 0 -2px 0 var(--ext-gold);
}
.ext-menu__slot
  :deep(.ext-slot:not(.ext-slot--on, :hover, :focus-visible))
  img {
  opacity: 0.6;
}
.ext-menu__btn--text {
  width: auto;
  padding: 0 var(--ext-space-2);
  color: var(--ext-ink);
}
.ext-menu__remove {
  position: absolute;
  top: -0.375rem;
  right: -0.375rem;
  display: none;
  place-items: center;
  width: 1.125rem;
  height: 1.125rem;
  border: 1px solid var(--ext-field-line);
  border-radius: 50%;
  background: var(--ext-panel);
  color: var(--ext-muted);
  font-size: 0.625rem;
}
.ext-menu__slot:hover .ext-menu__remove,
.ext-menu__remove:focus-visible {
  display: grid;
}
.ext-menu__remove:hover {
  border-color: var(--ext-edge-on);
  color: var(--ext-verdict-skip);
}
.ext-menu__slot--confirm .ext-menu__remove {
  display: grid;
  border-color: var(--ext-verdict-skip);
  background: var(--ext-verdict-skip);
  color: var(--ext-bg);
}
.ext-menu__add {
  align-self: flex-end;
  margin-bottom: calc(var(--ext-space-2) + 1px);
  border-style: dashed;
}
.ext-menu__pop {
  position: absolute;
  top: calc(100% + 2px);
  left: 0;
  z-index: 3;
  width: min(56rem, 70vw);
  max-height: var(--pop-room);
  overflow-y: auto;
  border: 1px solid var(--ext-edge);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-surface);
  box-shadow: 0 10px 24px rgb(0 0 0 / 0.7);
}
.ext-menu__pop[data-up] {
  top: auto;
  bottom: calc(100% + 2px);
}
.ext-menu__pop[data-end] {
  right: 0;
  left: auto;
}
.ext-menu__foot {
  padding: var(--ext-space-3);
}
</style>

<style>
/* [ext] No modo V3, o menu ocupa 100% da largura no topo, alinhado com dock e coluna lateral. */
#overlay-window [data-wm-type="menu"]:has(.ext-menu--v3) {
  top: var(--ext-screen-edge, 0px) !important;
  left: var(--ext-screen-edge, 0px) !important;
  right: var(--ext-screen-edge, 0px) !important;
  transform: none !important;
  max-width: none !important;
  width: auto !important;
}
#overlay-window [data-wm-type="menu"]:has(.ext-menu--v3) > div:first-child,
#overlay-window [data-wm-type="menu"]:has(.ext-menu--v3) .ext-frame {
  width: 100%;
  max-width: 100%;
}
/* [ext] Com o catálogo aberto, tudo menos o menu escurece, e nada sai do lugar. */
.ext-menu-shade {
  position: absolute;
  inset: 0;
  z-index: 950;
  background: rgb(0 0 0 / 0.65);
}
#overlay-window:has(> .ext-menu-shade) [data-wm-type="menu"] {
  z-index: 951 !important;
}
</style>
