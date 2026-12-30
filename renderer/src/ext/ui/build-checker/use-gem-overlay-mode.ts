import { computed, onBeforeUnmount, watch, type Ref } from "vue";
import { Host } from "../../adapters/ee2/ipc";
import type { Anchor, Widget } from "../../adapters/ee2/overlay";
import { useToolStorage } from "../../adapters/host/tool-storage";

type OverlayMode = "skills" | "cut";

const DEFAULT_SKILLS_ANCHOR: Anchor = { pos: "tc", x: 50, y: 12 };
/** Encaixe direito livre ao lado da janela de Lapidação de Gemas (Decisão 1A). */
const CUT_ANCHOR: Anchor = { pos: "tr", x: 99.3, y: 2.2 };

/**
 * Lista de habilidades ou corte ao lado da Lapidação de Gemas, cada um com o seu lugar na tela.
 * Troca sozinho quando a Lapidação abre ou fecha no jogo.
 */
export function useGemOverlayMode(
  config: Widget & { anchor: Anchor },
  options: {
    /** À vista no jogo: só aí vale vigiar a tela. */
    live: Readonly<Ref<boolean>>;
    onChange: () => void;
  },
) {
  const { live, onChange } = options;
  const mode = useToolStorage<OverlayMode>("gem-overlay-mode", "skills");
  const savedSkillsAnchor = useToolStorage<Anchor>(
    "gem-overlay-skills-anchor",
    DEFAULT_SKILLS_ANCHOR,
  );

  if (config.wmFlags[0] === "uninitialized") {
    config.anchor =
      mode.value === "cut" ? { ...CUT_ANCHOR } : { ...DEFAULT_SKILLS_ANCHOR };
  }

  function applyMode(next: OverlayMode) {
    if (next === mode.value) {
      return;
    }

    if (next === "cut") {
      savedSkillsAnchor.value = { ...config.anchor };
      mode.value = "cut";
      config.anchor = { ...CUT_ANCHOR };
    } else {
      mode.value = "skills";
      config.anchor = { ...savedSkillsAnchor.value };
    }

    onChange();
  }

  function toggleMode() {
    applyMode(mode.value === "skills" ? "cut" : "skills");
  }

  // Troca automática quando a Lapidação de Gemas abre/fecha no jogo.
  const watchScreenActive = computed(() => Host.isElectron && live.value);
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
  const screenSub = Host.onEvent("MAIN->OVERLAY::gem-screen", ({ screen }) => {
    if (!live.value) {
      return;
    }

    applyMode(screen);
  });
  onBeforeUnmount(() => {
    screenSub.abort();

    if (Host.isElectron) {
      Host.sendEvent({
        name: "OVERLAY->MAIN::gem-screen-watch",
        payload: { active: false },
      });
    }
  });

  return { mode, toggleMode };
}
