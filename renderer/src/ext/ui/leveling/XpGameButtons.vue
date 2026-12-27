<template>
  <!-- Durante o jogo a página deixa o mouse passar: os botões ficam numa janelinha própria. -->
  <Teleport v-if="body" :to="body">
    <button
      v-for="button in buttons"
      :key="button.act"
      type="button"
      :data-act="button.act"
      data-over
      :style="{ color: colors?.gold, ...button.style }"
      :title="isLevel(button.act) ? t('xp.level_hint') : undefined"
      :aria-label="
        t(isLevel(button.act) ? 'xp.level_hint' : 'area_card.toggle')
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
import { Host } from "@/web/background/IPC";
import type { Anchor, Widget, WidgetManager } from "@/web/overlay/interfaces";
import { shownChips } from "../area/sight-chips";
import SightCard from "../area/SightCard.vue";
import { useGameButtons } from "../hud/game-button";
import { gameWidgetsHidden } from "../hud/game-widgets";
import { isOffGame } from "../hud/hud-mode";
import { useExtI18n } from "../i18n";
import { campaignLive, setMarked } from "../reference/campaign-live";

/** Com o overlay fechado, o nível e os lugares da área continuam clicáveis na faixa de experiência. */
const props = defineProps<{
  config: Widget & { anchor: Anchor; thin?: boolean };
  /** A faixa na tela. */
  strip: HTMLElement | null;
  level: number;
}>();
const emit = defineEmits<{ (e: "level", value: number): void }>();
/** `["level", 1]` sobe um nível; o resto é `[lugar, feito]`. */
type Act = ["level", number] | [string, boolean];
const isLevel = (act: string) => (JSON.parse(act) as Act)[0] === "level";
const wm = inject<WidgetManager>("wm")!;
const { t } = useExtI18n();

const inGame = computed(
  () =>
    !wm.active.value &&
    props.config.wmWants === "show" &&
    !isOffGame(props.config) &&
    !gameWidgetsHidden.value &&
    // O Ctrl+D na tela esconde o resto.
    !wm.widgets.value.some(
      (w) => w.wmZorder === "exclusive" && w.wmWants === "show",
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
    wm.size.value,
    campaignLive.zone,
    campaignLive.taken,
    campaignLive.fights,
  ],
  () => false,
  (act) => {
    const [key, value] = JSON.parse(act) as Act;
    if (typeof value === "number") emit("level", props.level + value);
    else setMarked(key, value);
  },
  { noCorner: true, onHover: (act) => (over.value = act) },
);
const hovered = computed(() => {
  if (!over.value || !props.strip) return undefined;
  const [key] = JSON.parse(over.value) as Act;
  const chip = shownChips.value.find((item) => item.key === key);
  const el = [...props.strip.querySelectorAll<HTMLElement>("[data-tick]")].find(
    (item) => (JSON.parse(item.dataset.tick!) as Act)[0] === key,
  );
  return chip && el ? { chip, at: el.getBoundingClientRect() } : undefined;
});
</script>
