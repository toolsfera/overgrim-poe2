<template>
  <div class="ext-parts">
    <section class="ext-part" data-tone="mine">
      <h4>{{ t("upgrade.workshop.look") }}</h4>
      <!-- Afixos: quantos de cada lado, em pontos (cheio = ocupado). -->
      <div v-if="diagnosis.prefixes.max" class="ext-workshop__affixes">
        <span
          v-for="side in sides"
          :key="side.id"
          class="ext-workshop__affix"
          :title="side.hint"
        >
          {{ side.label }}
          <span class="ext-workshop__pips" aria-hidden="true">
            <i v-for="n in side.max" :key="n" :data-used="n <= side.used" />
          </span>
          <span>{{ side.free }}</span>
        </span>
      </div>
      <ul v-if="diagnosis.mods.length" class="ext-workshop__mods">
        <li
          v-for="(mod, index) in diagnosis.mods"
          :key="index"
          :data-useful="build ? mod.reasons.length > 0 : undefined"
          :title="
            !build
              ? undefined
              : mod.reasons.length
                ? t('upgrade.workshop.helps', [reasonsText(mod.reasons)])
                : t('upgrade.workshop.no_help')
          "
        >
          <AppIcon
            :name="mod.reasons.length ? 'check' : 'minus'"
            v-if="build"
          />
          <span class="ext-workshop__mod-label">{{ mod.label }}</span>
          <AppBadge
            v-if="mod.rank"
            :label="`T${mod.rank}`"
            :hint="t('upgrade.workshop.tier_hint')"
          />
          <AppBadge
            v-if="mod.fractured"
            :label="t('crafting.tiers.fractured')"
          />
        </li>
      </ul>
      <p v-else class="ext-workshop__muted">
        {{ t("upgrade.workshop.no_mods") }}
      </p>
    </section>

    <section v-if="build" class="ext-part" data-tone="goal">
      <h4 :title="t('build_checker.crit_guide_hint')">
        {{ t("build_checker.crit_guide_missing", [missing.length]) }}
      </h4>
      <ul v-if="missing.length" class="ext-workshop__mods">
        <li v-for="gap in missing" :key="gap.label">
          <AppIcon name="close" class="ext-workshop__bad" />
          <span class="ext-workshop__mod-label">{{ gap.label }}</span>
          <AppBadge
            v-if="gap.rank"
            tone="gold"
            icon="star"
            :label="t('crafting.mods.guide', [gap.rank])"
            :hint="t('crafting.mods.guide_hint', [gap.rank])"
          />
        </li>
      </ul>
      <p v-else class="ext-workshop__ok">
        <AppIcon name="check" />
        {{ t("upgrade.workshop.nothing_missing") }}
      </p>
    </section>
    <p v-else class="ext-part ext-workshop__muted">
      {{ t("upgrade.workshop.no_build") }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { BuildAnalysis } from "../../../core/build-checker/analyze-build";
import type { Diagnosis } from "../../../core/crafting/item-diagnosis";
import { parseStatPriority } from "../../../core/build-plan/stat-priority";
import { useExtI18n } from "../../i18n";
import { plainPriority, usePriorityLabel } from "../../pricing/priority-label";
import { useWorkshopSteps } from "../workshop-steps";
import { AppBadge, AppIcon } from "../../components";

const props = defineProps<{
  diagnosis: Diagnosis;
  build: BuildAnalysis | null;
}>();

const { t } = useExtI18n();
const priorityLabel = usePriorityLabel();
const { reasonText, reasonsText } = useWorkshopSteps();

/** O que falta, dito pelo nome do mod: "prioridade 2 do guia" sozinho não ajuda ninguém. */
const missing = computed(() =>
  props.diagnosis.missing.map((gap) =>
    gap.kind === "priority"
      ? {
          rank: gap.rank,
          label: plainPriority(
            priorityLabel(parseStatPriority(gap.rank, gap.text)),
          ),
        }
      : { rank: undefined, label: reasonText(gap) },
  ),
);

const sides = computed(() =>
  (["prefix", "suffix"] as const).map((id) => {
    const side = props.diagnosis[id === "prefix" ? "prefixes" : "suffixes"];
    const free = Math.max(0, side.max - side.used);
    const label = t(
      `upgrade.workshop.${id === "prefix" ? "prefixes" : "suffixes"}`,
    );
    return {
      id,
      label,
      ...side,
      free: free
        ? t("upgrade.workshop.free", { n: free }, free)
        : t("upgrade.workshop.full"),
      hint: `${label}: ${side.used} / ${side.max}`,
    };
  }),
);
</script>

<style src="./item-workshop.css" scoped></style>
<style scoped>
.ext-workshop__ok {
  margin: 0;
}
.ext-workshop__affixes {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-3);
}
.ext-workshop__affix {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-2);
  font-family: var(--ext-font-display);
  color: var(--ext-muted);
}
.ext-workshop__pips {
  display: inline-flex;
  --pip-gap: 3px;
  gap: var(--pip-gap);
}
.ext-workshop__pips i {
  width: 0.6rem;
  height: 0.6rem;
  border: 1px solid var(--ext-edge);
  border-radius: 50%;
}
.ext-workshop__pips i[data-used="true"] {
  background: var(--ext-gold);
  border-color: var(--ext-gold);
}
.ext-workshop__mods {
  display: grid;
  gap: var(--ext-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-workshop__mods li {
  display: flex;
  align-items: baseline;
  gap: var(--ext-space-2);
  font-size: 1rem;
}
.ext-workshop__mods li[data-useful="true"] .ext-icon {
  color: var(--ext-verdict-run);
}
.ext-workshop__mods li .ext-workshop__bad {
  color: var(--ext-verdict-skip);
}
.ext-workshop__mods li[data-useful="false"] {
  color: var(--ext-muted);
}
.ext-workshop__mod-label {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}
.ext-workshop__ok {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-2);
  color: var(--ext-verdict-run);
}
</style>
