<template>
  <Widget :config="config" move-handles="corners">
    <AppWindowFrame>
      <AppWidgetLayout class="ext-theme ext-upgrade">
        <template #header>
          <AppWindowBanner
            art="upgrade"
            :title="t('upgrade.name')"
            :intro="t('upgrade.workshop.intro')"
          />
        </template>

        <template v-if="!hasBuild">
          <NeedsBuild gain="workshop" />
          <AppTopicBand :title="t('missing.workshop_now')">
            <p>{{ t("missing.workshop_key", [priceKey()]) }}</p>
          </AppTopicBand>
        </template>
        <AppCallout
          v-else-if="!worn.length"
          :text="t('upgrade.workshop.no_worn')"
        />

        <AppMasterDetail v-if="selected" ref="layout">
          <template #list>
            <div v-if="worn.length" class="ext-pick-group">
              <h3>{{ t("item_picker.worn") }}</h3>
              <div
                class="ext-pick-group__rows"
                role="listbox"
                :aria-label="t('item_picker.worn')"
              >
                <AppSelectableRow
                  v-for="piece in worn"
                  :key="piece.slot"
                  :image="piece.icon"
                  :name="piece.slotName"
                  :note="
                    piece.gear
                      ? t(`build_checker.gear.state.${piece.gear}`)
                      : undefined
                  "
                  :tone="TONE[piece.gear ?? 'good']"
                  :hint="pieceHint(piece)"
                  :disabled="!piece.candidate"
                  :selected="
                    piece.candidate !== undefined &&
                    piece.candidate.id === selected.id
                  "
                  @click="piece.candidate && choose(piece.candidate.id)"
                />
              </div>
            </div>
            <div v-if="upgradeCandidates.length" class="ext-pick-group">
              <h3>{{ t("upgrade.workshop.pick") }}</h3>
              <div class="ext-pick-group__rows">
                <div
                  v-for="candidate in upgradeCandidates"
                  :key="candidate.id"
                  class="ext-upgrade__pin"
                >
                  <AppSelectableRow
                    :image="iconOf(candidate)"
                    :name="candidate.name"
                    :note="
                      candidate.level === null
                        ? undefined
                        : t('upgrade.inspected', [candidate.level])
                    "
                    :selected="candidate.id === selected.id"
                    @click="choose(candidate.id)"
                  />
                  <AppButton
                    icon-only
                    small
                    variant="ghost"
                    icon="close"
                    :label="t('upgrade.workshop.remove_pick', [candidate.name])"
                    @click="removeUpgradeCandidate(candidate.id)"
                  />
                </div>
              </div>
            </div>
            <!-- Do jogo, qualquer peça entra pelo Ctrl+D. -->
            <div class="ext-pick-group">
              <p>
                {{ t("upgrade.workshop.pin_hint_before") }}
                <kbd>Ctrl+D</kbd>
                {{ t("upgrade.workshop.pin_hint_after") }}
              </p>
            </div>
          </template>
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
          <p v-else class="ext-part">
            {{ t("upgrade.workshop.repin") }}
          </p>
        </AppMasterDetail>
      </AppWidgetLayout>
    </AppWindowFrame>
  </Widget>
</template>

<script lang="ts">
import {
  computed,
  defineComponent,
  inject,
  onMounted,
  useTemplateRef,
  type PropType,
} from "vue";
import Widget from "../../adapters/ee2/WidgetFrame";
import type { WidgetManager, WidgetSpec } from "../../adapters/ee2/overlay";
import { itemIcon, uniqueIcon } from "../../adapters/ee2-data/crafting-text";
import { selectedBuild } from "../build-checker/selected-build";
import type { EssencesWidget } from "../crafting/widget";
import { extKey, useExtI18n } from "../i18n";
import NeedsBuild from "../missing/NeedsBuild.vue";
import { priceKey } from "../tour/price-key";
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
  AppWindowBanner,
  AppButton,
  AppTopicBand,
  AppCallout,
  AppWindowFrame,
  AppSelectableRow,
  AppMasterDetail,
  AppWidgetLayout,
} from "../components";

/** Do que mais precisa de troca ao que já está bom. */
const TONE = {
  empty: "bad",
  replace: "bad",
  improve: "warn",
  good: "good",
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
    NeedsBuild,
    AppWidgetLayout,
    AppWindowBanner,
    AppButton,
    AppTopicBand,
    AppCallout,
    AppWindowFrame,
    AppSelectableRow,
    AppMasterDetail,
    ItemWorkshopPanel,
    Widget,
  },
  props: {
    config: { type: Object as PropType<EssencesWidget>, required: true },
  },
  setup(props) {
    const wm = inject<WidgetManager>("wm")!;
    const hasBuild = computed(() => selectedBuild.value !== null);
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
    const layout =
      useTemplateRef<InstanceType<typeof AppMasterDetail>>("layout");
    function choose(id: string) {
      selectedCandidateId.value = id;
      return layout.value?.reveal();
    }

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
      hasBuild,
      priceKey,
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
  padding: var(--ext-window-pad);
  background: var(--ext-panel-surface);
  color: var(--ext-ink);
  border: var(--ext-frame);
  border-radius: var(--ext-radius);
}
.ext-upgrade__pin {
  display: flex;
  align-items: center;
  gap: var(--ext-space-1);
}
</style>
