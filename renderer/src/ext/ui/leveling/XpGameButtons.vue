<template>
  <!-- Durante o jogo a página deixa o mouse passar: os botões ficam numa janelinha própria. -->
  <Teleport v-if="body" :to="body">
    <button
      v-for="button in buttons"
      :key="button.act"
      type="button"
      :data-act="button.act"
      data-over
      :style="{
        color: colors?.gold,
        cursor: isXp(button.act) ? 'default' : undefined,
        ...button.style,
      }"
      :data-tip="isLevel(button.act) ? t('xp.level_hint') : undefined"
      :aria-label="
        isXp(button.act)
          ? explain
          : t(isLevel(button.act) ? 'xp.level_hint' : 'area_card.toggle')
      "
    />
  </Teleport>
  <Teleport v-if="hovered" to="body">
    <SightCard :chip="hovered.chip" :at="hovered.at" />
  </Teleport>
</template>

<script lang="ts">
export default { name: "ExtXpGameButtons" };
</script>

<script setup lang="ts">
import { computed, inject, ref, toRef } from "vue";
import { Host } from "../../adapters/ee2/ipc";
import type { Anchor, Widget, WidgetManager } from "../../adapters/ee2/overlay";
import { shownChips } from "../area/sight-chips";
import SightCard from "../area/SightCard.vue";
import { widgetImage } from "../dock/widget-icons";
import { useGameButtons } from "../hud/game-button";
import { gameWidgetsHidden } from "../hud/game-widgets";
import { isOffGame } from "../hud/hud-mode";
import { useExtI18n } from "../i18n";
import { campaignLive, setMarked } from "../reference/campaign-live";
import type { Resting } from "../../core/reference/areas";
import { useXpView } from "./xp-view";

/** Com o overlay fechado, o nível e os lugares da área continuam clicáveis na faixa de experiência. */
const props = defineProps<{
  config: Widget & { anchor: Anchor; thin?: boolean };
  /** A faixa na tela. */
  strip: HTMLElement | null;
  level: number;
  known: boolean;
  area: number;
  resting?: Resting;
}>();
const emit = defineEmits<{ (event: "level", value: number): void }>();
/** `["level", 1]` sobe um nível; `["xp", 0]` só explica o número; o resto é `[lugar, feito]`. */
type Act = ["level" | "xp", number] | [string, boolean];
const isLevel = (act: string) => (JSON.parse(act) as Act)[0] === "level";
const isXp = (act: string) => (JSON.parse(act) as Act)[0] === "xp";
const wm = inject<WidgetManager>("wm")!;
const { t } = useExtI18n();
const { expText, explain, headline, rangeText, tone } = useXpView(props);

const inGame = computed(
  () =>
    !wm.active.value &&
    props.config.wmWants === "show" &&
    !isOffGame(props.config) &&
    !gameWidgetsHidden.value &&
    // O Ctrl+D na tela esconde o resto.
    !wm.widgets.value.some(
      (widget) => widget.wmZorder === "exclusive" && widget.wmWants === "show",
    ),
);
/** O botão sob o mouse. Marcar troca o texto dele, então vale a chave do lugar. */
const over = ref<string>();
const { body, buttons, colors } = useGameButtons(
  "experience-tracker",
  toRef(props, "strip"),
  () => Host.isElectron && inGame.value,
  () => [
    props.config.anchor,
    props.config.thin,
    props.level,
    props.area,
    wm.size.value,
    campaignLive.zone,
    campaignLive.taken,
    campaignLive.fights,
  ],
  () => false,
  (act) => {
    if (isXp(act)) {
      return;
    }

    const [key, value] = JSON.parse(act) as Act;

    if (typeof value === "number") {
      emit("level", props.level + value);
    } else {
      setMarked(key, value);
    }
  },
  { noCorner: true, onHover: (act) => (over.value = act) },
);
const hovered = computed(() => {
  if (!over.value || !props.strip) {
    return undefined;
  }

  const [key] = JSON.parse(over.value) as Act;
  const chip =
    key === "xp"
      ? {
          icon: widgetImage("experience-tracker") ?? "",
          kind: t("xp.gain"),
          name: t("xp.of_xp", [expText.value]),
          // Em verde só quando é boa notícia.
          gain: tone.value === "good" ? headline.value : undefined,
          stateText: [
            tone.value === "good" ? "" : `${headline.value}.`,
            explain.value,
            `${rangeText.value}.`,
          ]
            .filter(Boolean)
            .join(" "),
        }
      : shownChips.value.find((item) => item.key === key);
  const el = [...props.strip.querySelectorAll<HTMLElement>("[data-tick]")].find(
    (item) => (JSON.parse(item.dataset.tick!) as Act)[0] === key,
  );
  return chip && el ? { chip, at: el.getBoundingClientRect() } : undefined;
});
</script>
