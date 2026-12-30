<template>
  <section class="ext-pins">
    <AppWindowBanner
      compact
      art="lookup"
      tag="h3"
      :title="t('pins.title')"
      :intro="t('pins.intro')"
    />
    <ul>
      <li v-for="row in rows" :key="row.key">
        <AppItemSlot
          size="2.5rem"
          :image="widgetImage(row.type)"
          :icon="WIDGET_TYPE_ICONS[row.type] ?? 'windows'"
        />
        <AppSwitch
          :model-value="row.on"
          :aria-label="row.name"
          @update:model-value="set(row, $event)"
        >
          <span class="ext-pins__text">
            <strong>{{ row.name }}</strong>
            <span>{{ t(`pins.about.${row.type}`) }}</span>
          </span>
        </AppSwitch>
      </li>
    </ul>
    <p>{{ t("pins.place") }}</p>
  </section>
</template>

<script setup lang="ts">
import { computed, inject, nextTick } from "vue";
import type { Widget, WidgetManager } from "../../adapters/ee2/overlay";
import { AppWindowBanner, AppItemSlot, AppSwitch } from "../components";
import { WIDGET_TYPE_ICONS, widgetImage } from "../dock/widget-icons";
import { useExtI18n } from "../i18n";
import { isPinned, PIN_TYPES, pinWidget, unpinWidget } from "./pinned-widgets";

/** Um lugar só para escolher o que continua na tela durante o jogo. */
const props = defineProps<{
  /** O nome como está no menu; sem a janela criada, o do tipo. */
  nameOf: (type: string, widget?: Widget) => string;
}>();
const wm = inject<WidgetManager>("wm")!;
const { t } = useExtI18n();

interface Row {
  key: string;
  type: string;
  name: string;
  on: boolean;
  widget?: Widget;
}

/** O nome do EE2 para a faixa ("penalidade pelo nível da área") só fala de uma parte dela. */
const nameFor = (type: string, widget?: Widget) =>
  type === "experience-tracker" ? t("pins.area") : props.nameOf(type, widget);

const rows = computed<Row[]>(() =>
  PIN_TYPES.flatMap((type): Row[] => {
    const made = wm.widgets.value.filter((widget) => widget.wmType === type);

    if (!made.length) {
      return [{ key: type, type, name: nameFor(type), on: false }];
    }

    return made.map((widget) => ({
      key: String(widget.wmId),
      type,
      name: nameFor(type, widget),
      on: isPinned(widget),
      widget,
    }));
  }),
);

async function set({ type, widget }: Row, enabled: boolean) {
  if (widget && !enabled) {
    unpinWidget(wm, widget);
    return;
  }

  if (!widget) {
    wm.create(type);
    // A janela nova só recebe as marcas dela ao ser montada.
    await nextTick();
  }

  const target =
    widget ?? wm.widgets.value.find((widget) => widget.wmType === type);

  if (target) {
    pinWidget(wm, target.wmId);
  }
}
</script>

<style scoped>
.ext-pins {
  display: grid;
  gap: var(--ext-space-4);
  padding: var(--ext-window-pad);
}
.ext-pins ul {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(20rem, 1fr));
  gap: var(--ext-space-4) var(--ext-space-5);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-pins li {
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
}
.ext-pins__text {
  display: grid;
  gap: 1px;
  line-height: 1.3;
}
.ext-pins__text strong {
  color: var(--ext-ink);
  font: normal var(--ext-text-md) var(--ext-font-display);
}
.ext-pins__text span,
.ext-pins p {
  margin: 0;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
</style>
