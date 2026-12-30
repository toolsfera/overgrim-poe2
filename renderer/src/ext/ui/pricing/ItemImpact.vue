<template>
  <ul v-if="shown" class="ext-theme ext-gain" :title="hint">
    <li v-if="!gain" class="ext-gain__wait" role="status">
      <AppIcon name="spinner" spin :title="t('item_impact.measuring')" />
    </li>
    <template v-else>
      <li v-if="worn" class="ext-gain__without">
        {{ t("item_impact.without") }}
      </li>
      <li v-for="row in rows" :key="row.id" :data-way="row.way">
        <strong>{{ row.value }}</strong>
        <span>{{ row.label }}</span>
      </li>
    </template>
  </ul>
</template>

<script lang="ts">
export default { name: "ExtItemImpact" };
</script>

<script setup lang="ts">
import { computed, shallowRef, watch } from "vue";
import type { EngineItemGain } from "@ipc/ext/pob-engine";
import type { ParsedItem } from "@/parser";
import { wornPiece } from "../../adapters/ee2-item/worn-item";
import { localGemName } from "../../adapters/ee2-data/gem-text";
import { askPobEngine } from "../../adapters/host/pob-engine-client";
import { changes } from "../../core/build-checker/impact";
import { POB_SLOT, pobItemText } from "../../core/pob/pob-item-text";
import { gameSkillName } from "../build-checker/impact-queries";
import { useGainText } from "../build-checker/impact-text";
import {
  selectedBuild,
  selectedBuildForEngine,
} from "../build-checker/selected-build";
import { AppIcon } from "../components";
import { useExtI18n } from "../i18n";
import { useItemComparison } from "./use-item-comparison";

/**
 * Quanto a peça muda o dano e a vida efetiva, pelo motor do PoB, no lugar da que sairia; na que já
 * está em uso, o que se perde sem ela. Sem resposta (sem build, sem PoB) não ocupa lugar nenhum.
 */
const props = defineProps<{ item: ParsedItem }>();
const { t } = useExtI18n();
const gainText = useGainText();
const { active, worn, replacedSlot, equippedText } = useItemComparison(
  () => props.item,
);

const query = computed(() => {
  const character = selectedBuild.value?.character;

  if (!character || !active.value || !replacedSlot.value) {
    return null;
  }

  const piece = wornPiece(props.item, character);
  const text = piece && pobItemText(piece.item);
  return text
    ? {
        op: "item" as const,
        slot: POB_SLOT[replacedSlot.value],
        text,
        without: worn.value || undefined,
      }
    : null;
});
/** `null` enquanto mede; `false` quando não há resposta para mostrar. */
const gain = shallowRef<EngineItemGain | null>(false);
const shown = computed(() => gain.value !== false);

let last = 0;
watch(
  () => [selectedBuildForEngine.value, JSON.stringify(query.value)] as const,
  ([build]) => {
    const id = ++last;

    if (!build || !query.value) {
      gain.value = false;
      return;
    }

    gain.value = null;
    askPobEngine(build, query.value)
      .then((answer) => {
        if (id === last) {
          gain.value = answer.unwrapOr(false);
        }
      })
      // `askPobEngine` já devolve a falha como valor.
      .catch(() => undefined);
  },
  { immediate: true },
);

const rows = computed(() => {
  const now = gain.value;
  return now
    ? (["damage", "life"] as const).map((id) => ({
        id,
        label: t(`item_impact.${id}`),
        value: changes(now[id]) ? gainText(now[id]) : "0%",
        way: !changes(now[id]) ? "same" : now[id] > 0 ? "up" : "down",
      }))
    : [];
});
const hint = computed(() => {
  const now = gain.value;

  if (!now) {
    return t("item_impact.measuring");
  }

  return [
    t("item_impact.source"),
    now.skill &&
      t("item_impact.skill", {
        skill: localGemName(gameSkillName({ name: now.skill, id: now.id })),
      }),
    worn.value
      ? t("item_impact.without_hint")
      : equippedText.value || t("item_impact.empty_slot"),
    now.unread.length > 0 &&
      t("item_impact.unread", { lines: now.unread.join("; ") }),
  ]
    .filter(Boolean)
    .join("\n");
});
</script>

<style scoped>
.ext-gain {
  display: flex;
  flex: none;
  align-items: center;
  gap: var(--ext-space-4);
  min-width: 8rem;
  margin: 0;
  padding: 0;
  list-style: none;
  line-height: 1.2;
  cursor: help;
}
.ext-gain li {
  display: grid;
  justify-items: var(--gain-align, end);
}
.ext-gain strong {
  color: var(--ext-ink);
  font: normal 1.125rem var(--ext-font-display);
  font-variant-numeric: tabular-nums;
}
.ext-gain [data-way="up"] strong {
  color: var(--ext-verdict-run);
}
.ext-gain [data-way="down"] strong {
  color: var(--ext-verdict-skip);
}
.ext-gain [data-way="same"] strong,
.ext-gain span {
  color: var(--ext-muted);
}
.ext-gain span {
  font-size: var(--ext-text-sm);
  white-space: nowrap;
}
.ext-gain .ext-gain__without {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-gain__wait {
  flex: 1;
  color: var(--ext-muted);
}
</style>
