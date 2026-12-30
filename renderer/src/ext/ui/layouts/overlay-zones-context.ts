import {
  computed,
  inject,
  onBeforeUnmount,
  onMounted,
  provide,
  shallowRef,
  type ComputedRef,
  type InjectionKey,
  type Ref,
} from "vue";
import { AppConfig } from "../../adapters/ee2/config";
import type { WidgetManager } from "../../adapters/ee2/overlay";
import { getAddonSettings } from "../../adapters/ee2-config/addon-settings";
import type { Size } from "../../core/layout/free-spot";
import {
  overlayLayoutFor,
  type OverlayLayoutSpec,
} from "../../core/layout/overlay-layout";
import type { AddonSettings } from "../../core/settings/addon-settings";
import { overlayOpenedByHotkey } from "../dock/dock-store";
import { xpEditing } from "../leveling/xp-edit-store";

interface OverlayZones {
  screen: Readonly<Ref<Size>>;
  /** As medidas da faixa de tela: Full HD, 1680 ou notebook. */
  spec: ComputedRef<OverlayLayoutSpec>;
  layout: ComputedRef<AddonSettings["layout"]>;
  /** O painel pode aparecer: overlay ativo e nada por cima dele. */
  dockAllowed: ComputedRef<boolean>;
  /** A coluna lateral e a barra inferior: só com o painel ligado e o overlay aberto pela tecla. */
  zonesAllowed: ComputedRef<boolean>;
}

const ZONES_KEY: InjectionKey<OverlayZones> = Symbol("ext-overlay-zones");

/** Chamado uma vez, pela `AppOverlayShell`. */
export function provideOverlayZones(wm: WidgetManager): OverlayZones {
  const readScreen = () => ({
    width: window.innerWidth,
    height: window.innerHeight,
  });
  const screen = shallowRef<Size>(readScreen());
  const onResize = () => (screen.value = readScreen());
  onMounted(() => window.addEventListener("resize", onResize));
  onBeforeUnmount(() => window.removeEventListener("resize", onResize));

  const spec = computed(() => overlayLayoutFor(screen.value));
  const layout = computed(() => getAddonSettings(AppConfig()).layout);

  const shown = (
    test: (widget: { wmType: string; wmZorder: unknown }) => boolean,
  ) =>
    wm.widgets.value.some(
      (widget) => widget.wmWants === "show" && test(widget),
    );
  /**
   * Uma janela exclusiva aberta esconde o resto do overlay. Vinda do Ctrl+D, o painel some
   * junto; aberta de dentro do overlay do Shift+Space (a busca de item colado), o painel
   * fica onde estava.
   */
  const exclusiveOpen = computed(() =>
    shown((widget) => widget.wmZorder === "exclusive"),
  );
  /** Configurações abertas no overlay escondem as zonas (um `v-show` de fora brigaria com o delas). */
  const settingsOpen = computed(() =>
    shown((widget) => widget.wmType === "settings"),
  );
  const dockAllowed = computed(
    () =>
      wm.active.value &&
      !xpEditing.value &&
      !settingsOpen.value &&
      (!exclusiveOpen.value || overlayOpenedByHotkey.value),
  );
  const zonesAllowed = computed(
    () => layout.value.dock && overlayOpenedByHotkey.value && dockAllowed.value,
  );

  const zones = { screen, spec, layout, dockAllowed, zonesAllowed };
  provide(ZONES_KEY, zones);
  return zones;
}

export function useOverlayZones(): OverlayZones {
  const zones = inject(ZONES_KEY);

  if (!zones) {
    throw new Error("useOverlayZones: falta a AppOverlayShell");
  }

  return zones;
}
