<template>
  <Widget :config="config" move-handles="corners">
    <ExtFrame>
      <ExtWidgetLayout class="ext-theme ext-upgrade">
        <template #header>
          <ExtBanner
            art="upgrade"
            :title="t('upgrade.name')"
            :intro="t('upgrade.workshop.intro')"
          />
        </template>

        <template v-if="worn.length || upgradeCandidates.length" #toolbar>
          <template v-if="worn.length">
            <!-- O que a pessoa veste já está aqui; do jogo, qualquer peça entra pelo Ctrl+D. -->
            <span class="ext-upgrade__muted">{{ t("item_picker.worn") }}</span>
            <div class="ext-pieces">
              <button
                v-for="piece in worn"
                :key="piece.slot"
                type="button"
                class="ext-upgrade__pick ext-piece"
                :aria-pressed="piece.candidate?.id === selected?.id"
                :title="pieceHint(piece)"
                :disabled="!piece.candidate"
                @click="piece.candidate && choose(piece.candidate.id)"
              >
                <ExtSlot
                  size="2.75rem"
                  :image="piece.icon"
                  icon="armour"
                  :active="
                    piece.candidate !== undefined &&
                    piece.candidate.id === selected?.id
                  "
                />
                <span>{{ piece.slotName }}</span>
                <span
                  class="ext-piece__state"
                  :data-tone="TONE[piece.gear ?? 'good']"
                  >{{
                    piece.gear
                      ? t(`build_checker.gear.state.${piece.gear}`)
                      : "–"
                  }}</span
                >
              </button>
            </div>
          </template>
          <div v-if="upgradeCandidates.length" class="ext-upgrade__pinned">
            <span class="ext-upgrade__muted">{{
              t("upgrade.workshop.pick")
            }}</span>
            <span
              v-for="candidate in upgradeCandidates"
              :key="candidate.id"
              class="ext-upgrade__pin"
              :data-active="candidate.id === selected?.id"
            >
              <button type="button" @click="choose(candidate.id)">
                <img v-if="iconOf(candidate)" :src="iconOf(candidate)" alt="" />
                {{ candidate.name }}
                <small v-if="candidate.level !== null">{{
                  t("upgrade.inspected", [candidate.level])
                }}</small>
              </button>
              <ExtButton
                icon-only
                small
                variant="ghost"
                icon="close"
                :label="t('upgrade.workshop.remove_pick', [candidate.name])"
                @click="removeUpgradeCandidate(candidate.id)"
              />
            </span>
          </div>
        </template>

        <ExtEmptyState
          v-if="!worn.length"
          scene="craft"
          compact
          :headline="t('empty_state.default_headline')"
          :title="t('upgrade.workshop.no_worn')"
        >
          <ExtButton
            v-if="openWidget"
            small
            variant="cta"
            icon="person"
            :label="t('upgrade.checker')"
            @click="openWidget('ext-build-checker')"
          />
        </ExtEmptyState>

        <template v-if="selected">
          <ItemWorkshopPanel
            v-if="diagnosis"
            :key="selected.id"
            :candidate="selected"
            :icon="selectedIcon"
            :slot-name="selectedPiece?.slotName"
            :behind="selectedPiece?.gear === 'replace'"
            :diagnosis="diagnosis"
            :build="build ?? null"
          />
          <p v-else class="ext-upgrade__muted">
            {{ t("upgrade.workshop.repin") }}
          </p>
        </template>
        <ExtNote
          v-if="!upgradeCandidates.length"
          callout
          tone="tip"
          icon="tip"
          :title="t('upgrade.workshop.pin_tip_title')"
          class="ext-upgrade__tip"
        >
          {{ t("upgrade.workshop.pin_hint_before") }}
          <kbd>Ctrl+D</kbd>
          {{ t("upgrade.workshop.pin_hint_after") }}
        </ExtNote>
      </ExtWidgetLayout>
    </ExtFrame>
  </Widget>
</template>

<script lang="ts">
import {
  computed,
  defineComponent,
  inject,
  onMounted,
  type PropType,
} from "vue";
import Widget from "@/web/overlay/Widget.vue";
import type { WidgetManager, WidgetSpec } from "@/web/overlay/interfaces";
import { itemIcon, uniqueIcon } from "../../adapters/ee2-data/crafting-text";
import { selectedBuild } from "../build-checker/selected-build";
import type { EssencesWidget } from "../crafting/widget";
import { useOpenWidget } from "../composables/use-open-widget";
import { extKey, useExtI18n } from "../i18n";
import ItemWorkshopPanel from "./ItemWorkshopPanel.vue";
import {
  removeUpgradeCandidate,
  selectedCandidateId,
  upgradeCandidates,
  type UpgradeCandidate,
} from "./upgrade-candidates";
import { useDiagnosis } from "./use-diagnosis";
import { useWornCandidates, type WornCandidate } from "./worn-candidates";
import {
  ExtBanner,
  ExtButton,
  ExtEmptyState,
  ExtFrame,
  ExtNote,
  ExtSlot,
  ExtWidgetLayout,
} from "../components";

/** Do que mais precisa de troca ao que já está bom. */
const TONE = {
  empty: "bad",
  replace: "bad",
  improve: "warn",
  good: undefined,
} as const;
const URGENCY = { empty: 3, replace: 0, improve: 1, good: 2 } as const;

/** Oficina: escolhe-se uma peça e ela diz se vale mexer, o que falta e o passo de agora. */
export default defineComponent({
  widget: {
    type: "ext-upgrade",
    instances: "multi",
    trNameKey: extKey("upgrade.name"),
  } satisfies WidgetSpec,
  components: {
    ExtWidgetLayout,
    ExtBanner,
    ExtButton,
    ExtEmptyState,
    ExtFrame,
    ExtNote,
    ExtSlot,
    ItemWorkshopPanel,
    Widget,
  },
  props: {
    config: { type: Object as PropType<EssencesWidget>, required: true },
  },
  setup(props) {
    const wm = inject<WidgetManager>("wm")!;
    const openWidget = useOpenWidget();
    const { t } = useExtI18n();
    if (props.config.wmFlags.includes("uninitialized")) {
      props.config.anchor = { pos: "tc", x: 50, y: 8 };
      props.config.wmFlags = ["invisible-on-blur"];
      wm.show(props.config.wmId);
    }

    // Uma Oficina só: janelas repetidas (abertas pelo catálogo antes) somem e a
    // primeira aparece no lugar.
    onMounted(() => {
      const first = wm.widgets.value.find(
        (w) => w.wmType === props.config.wmType && w.wmId < props.config.wmId,
      );
      if (!first) return;
      wm.remove(props.config.wmId);
      wm.show(first.wmId);
    });

    const build = selectedBuild;
    const worn = useWornCandidates();
    /** Sem nada escolhido, abre na peça vestida que mais precisa de ajuda. */
    const selected = computed((): UpgradeCandidate | undefined => {
      const all = [
        ...upgradeCandidates.value,
        ...worn.value.flatMap((piece) => piece.candidate ?? []),
      ];
      const neediest = [...worn.value]
        .filter((piece) => piece.candidate)
        .sort(
          (a, b) => URGENCY[a.gear ?? "good"] - URGENCY[b.gear ?? "good"],
        )[0]?.candidate;
      return (
        all.find(({ id }) => id === selectedCandidateId.value) ??
        upgradeCandidates.value[0] ??
        neediest
      );
    });
    const choose = (id: string) => (selectedCandidateId.value = id);

    const selectedPiece = computed(() =>
      worn.value.find(
        ({ candidate }) => candidate && candidate.id === selected.value?.id,
      ),
    );
    /** Fixado no Ctrl+D guarda a base em inglês no diagnóstico: dela sai o ícone. */
    const iconOf = ({ diagnosis }: UpgradeCandidate) =>
      diagnosis?.base
        ? (itemIcon(diagnosis.base) ?? uniqueIcon(diagnosis.base))
        : undefined;
    const selectedIcon = computed(
      () =>
        selectedPiece.value?.icon ??
        (selected.value ? iconOf(selected.value) : undefined),
    );
    function pieceHint(piece: WornCandidate): string {
      if (!piece.candidate) {
        return t("item_picker.empty_slot", { slot: piece.slotName });
      }
      return piece.gear
        ? `${piece.candidate.name}\n${t(`build_checker.gear.state.${piece.gear}`)}`
        : piece.candidate.name;
    }

    const diagnose = useDiagnosis();
    const diagnosis = computed(() => diagnose(selected.value));

    return {
      t,
      TONE,
      openWidget,
      build,
      worn,
      choose,
      pieceHint,
      iconOf,
      upgradeCandidates,
      removeUpgradeCandidate,
      selected,
      selectedPiece,
      selectedIcon,
      diagnosis,
    };
  },
});
</script>

<style scoped>
.ext-upgrade {
  width: min(60rem, 94vw);
  max-height: 84vh;
  overflow: auto;
  padding: var(--ext-space-3);
  background: var(--ext-panel-surface);
  color: var(--ext-ink);
  border: var(--ext-frame);
  border-radius: var(--ext-radius);
}
.ext-upgrade__pick:disabled {
  opacity: var(--ext-dim);
}
.ext-upgrade__pinned {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2);
}
.ext-upgrade__pin {
  display: inline-flex;
  align-items: center;
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
}
.ext-upgrade__pin[data-active="true"] {
  border-color: var(--ext-gold);
  color: var(--ext-gold);
}
.ext-upgrade__pin > button:first-child {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-2);
  padding: var(--ext-space-1) var(--ext-space-2);
}
.ext-upgrade__pin img {
  width: 1.75rem;
  height: 1.75rem;
  object-fit: contain;
}
.ext-upgrade__muted,
.ext-upgrade small {
  margin: 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-upgrade__tip {
  width: 100%;
  margin-inline: auto;
}
</style>
