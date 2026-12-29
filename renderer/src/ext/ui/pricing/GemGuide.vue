<template>
  <div v-if="uncutView" class="ext-theme ext-gemguide">
    <p class="ext-gemguide__head">
      <span class="ext-gemguide__kind">{{ uncutView.title }}</span>
    </p>

    <p v-if="!hasBuildGuide" class="ext-gemguide__note">
      {{ t("build_checker.gems.guide.no_build") }}
    </p>
    <p v-else-if="!uncutView.items.length" class="ext-gemguide__note">
      {{ t("build_checker.gems.guide.no_pending", [uncutView.level]) }}
    </p>
    <ul v-else class="ext-gemguide__list">
      <li v-for="entry in uncutView.items" :key="entry.key">
        <div class="ext-gemguide__item-main">
          <span class="ext-gemguide__action">{{ entry.actionLabel }}</span>
          <strong :title="entry.english">{{ entry.name }}</strong>
          <span v-if="entry.detail" class="ext-gemguide__detail">{{
            entry.detail
          }}</span>
        </div>
        <div class="ext-gemguide__item-meta">
          <span v-if="entry.gain" class="ext-gemguide__gain">{{
            entry.gain
          }}</span>
          <span v-else-if="entry.role" class="ext-gemguide__role">{{
            entry.role
          }}</span>
          <span v-if="entry.cutText" class="ext-gemguide__cut">{{
            entry.cutText
          }}</span>
          <button
            type="button"
            class="ext-gemguide__copy"
            :data-copied="copied === entry.cutName || undefined"
            @click="copyGemName(entry.cutName)"
          >
            <ExtIcon :name="copied === entry.cutName ? 'check' : 'copy'" />
            <span>{{
              t(
                copied === entry.cutName
                  ? "build_checker.gems.copied"
                  : "build_checker.gems.copy",
              )
            }}</span>
          </button>
        </div>
      </li>
    </ul>
  </div>

  <div v-else-if="view" class="ext-theme ext-gemguide">
    <p class="ext-gemguide__head">
      <span class="ext-gemguide__kind">{{ view.kind }}</span>
      <span v-if="view.tags" class="ext-gemguide__tags">{{ view.tags }}</span>
    </p>
    <p
      v-if="readyStatus"
      class="ext-gemguide__build"
      :data-status="readyStatus.status"
    >
      {{ readyStatus.text }}
    </p>
    <div v-if="openWidget" class="ext-gemguide__actions">
      <button type="button" class="ext-link" @click="openGem">
        {{ t("reference.gems.in_price.open") }}
      </button>
      <button
        v-if="view.supports !== null"
        type="button"
        class="ext-link"
        @click="openSupports"
      >
        {{ t("reference.gems.in_price.supports", [view.supports]) }}
      </button>
    </div>
  </div>
</template>

<script lang="ts">
export default { name: "ExtGemGuide" };
</script>

<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import type { ParsedItem } from "@/parser";
import {
  parseUncutGem,
  readyGemBuildHint,
  uncutGemSuggestions,
  type OverlayCardSummary,
} from "../../core/build-checker/gem-overlay";
import { changes } from "../../core/build-checker/impact";
import { gemToCut, type Gem } from "../../core/reference/gems";
import { supportsFor } from "../../core/reference/gem-support";
import { loadGems } from "../../adapters/ext-data/load-crafting-data";
import {
  englishGemName,
  isKnownGem,
  localGemName,
} from "../../adapters/ee2-data/gem-text";
import { ExtIcon } from "../components";
import { copiedGem, copyGemName } from "../build-checker/copy-gem";
import { selectedBuild } from "../build-checker/selected-build";
import { useGemPlan } from "../build-checker/use-gem-plan";
import { useExtI18n } from "../i18n";
import { useOpenWidget } from "../composables/use-open-widget";
import { useGemTagName } from "../reference/gem-tags";
import { useGemCut } from "../reference/gem-cut";
import { gemsState } from "../reference/gems-store";

const MAX_SUGGESTIONS = 4;

/** Gema ou pedra bruta no price check: dicas da build, corte e cópia rápida. */
const props = defineProps<{ item: ParsedItem }>();

const { t } = useExtI18n();
const tagName = useGemTagName();
const { cutText } = useGemCut();
const openWidget = useOpenWidget();
const copied = copiedGem;

const uncut = computed(() => parseUncutGem(props.item));
const isGem = computed(
  () =>
    props.item.info.namespace === "GEM" && isKnownGem(props.item.info.refName),
);
const gems = ref<Gem[]>([]);
if (isGem.value || uncut.value) {
  loadGems()
    .then((r) => {
      if (r.isOk()) gems.value = r.value.filter((g) => isKnownGem(g.name));
    })
    .catch(() => undefined);
}
const gemsByName = computed(() => new Map(gems.value.map((g) => [g.name, g])));

const hasBuildGuide = computed(
  () =>
    Boolean(selectedBuild.value?.character) &&
    Boolean(selectedBuild.value?.guideGems),
);

// Reaproveita o mesmo cálculo de passos do overlay/verificador (sem duplicar gem-steps.ts).
const planSource = reactive({
  character: computed(
    () =>
      selectedBuild.value?.character ?? {
        level: 1,
        stats: {},
        skills: [],
        items: [],
      },
  ),
  findings: computed(() => selectedBuild.value?.findings ?? []),
  gems: computed(() => gems.value),
  guideGems: computed(() => selectedBuild.value?.guideGems),
});
const plan = useGemPlan(planSource);

const cardSummaries = computed<OverlayCardSummary[]>(() =>
  plan.todo.value.map((card) => ({
    skillRef: card.ref,
    skillName: card.name,
    missing: card.missing,
    steps: card.steps.map((step) => ({
      kind: step.kind,
      takeRef: step.take?.ref,
      putRef: step.put?.ref,
      gain: step.gain,
      role: step.role,
    })),
  })),
);

const formatGain = (gain?: { damage: number; life: number }) => {
  if (!gain) return "";
  if (changes(gain.damage)) {
    const sign = gain.damage > 0 ? "+" : "";
    return `${sign}${gain.damage.toFixed(1).replace(/\.0$/, "")}% ${t("build_checker.gems.gain.damage")}`;
  }
  if (changes(gain.life)) {
    const sign = gain.life > 0 ? "+" : "";
    return `${sign}${gain.life.toFixed(1).replace(/\.0$/, "")}% ${t("build_checker.gems.gain.life")}`;
  }
  return "";
};

const uncutView = computed(() => {
  const info = uncut.value;
  if (!info) return undefined;
  const title = t(`build_checker.gems.guide.uncut_${info.kind}`, [info.level]);
  if (!hasBuildGuide.value) return { title, level: info.level, items: [] };
  const suggestions = uncutGemSuggestions(info, {
    cards: cardSummaries.value,
    lowGems: plan.lowGems.value,
    gems: gemsByName.value,
  }).slice(0, MAX_SUGGESTIONS);
  return {
    title,
    level: info.level,
    items: suggestions.map((s, idx) => {
      const gem = gemsByName.value.get(s.gemRef);
      const cutRef = gemToCut(s.gemRef);
      const actionLabel =
        s.action === "level-up"
          ? t("build_checker.gems.guide.level_up", [s.nowLevel ?? 1])
          : t(`build_checker.gems.action.${s.action}`);
      const detailParts = [
        s.kind !== "level-up"
          ? t("build_checker.gems.guide.for_skill", { skill: s.skillName })
          : "",
        s.replacesRef
          ? t("build_checker.gems.guide.replaces", [
              localGemName(s.replacesRef),
            ])
          : "",
      ].filter(Boolean);
      return {
        key: `${idx}-${s.gemRef}-${s.skillName}`,
        name: localGemName(s.gemRef),
        cutName: localGemName(cutRef),
        english: englishGemName(s.gemRef),
        actionLabel,
        detail: detailParts.join(" · "),
        gain: formatGain(s.gain),
        role: s.role ? t(`build_checker.gems.role.${s.role}`) : "",
        cutText: gem?.tier ? cutText(gem) : "",
      };
    }),
  };
});

const gem = computed(() =>
  isGem.value
    ? gems.value.find((g) => g.name === props.item.info.refName)
    : undefined,
);

const view = computed(() => {
  const g = gem.value;
  if (!g) return undefined;
  const kind = g.tier
    ? t(`reference.gems.in_price.${g.support ? "support" : "skill"}`, [g.tier])
    : t("reference.gems.in_price.no_tier");
  return {
    kind,
    tags: g.tags.map(tagName).join(", "),
    supports: g.support ? null : supportsFor(g, gems.value).length,
  };
});

const readyStatus = computed(() => {
  const g = gem.value;
  if (!g || !hasBuildGuide.value) return undefined;
  const hint = readyGemBuildHint(g.name, {
    cards: cardSummaries.value,
    character: selectedBuild.value!.character,
    guideGems: selectedBuild.value!.guideGems,
  });
  if (hint.status === "needed") {
    const base = t("build_checker.gems.guide.ready_needed", {
      skill: localGemName(hint.skillName),
      action: t(`build_checker.gems.action.${hint.action}`),
    });
    const extra = [
      hint.replacesRef
        ? t("build_checker.gems.guide.ready_replaces", [
            localGemName(hint.replacesRef),
          ])
        : "",
      formatGain(hint.gain),
    ].filter(Boolean);
    return {
      status: hint.status,
      text: extra.length ? `${base} · ${extra.join(" · ")}` : base,
    };
  }
  if (hint.status === "equipped") {
    return {
      status: hint.status,
      text: t("build_checker.gems.guide.ready_equipped", {
        skill: localGemName(hint.skillName),
      }),
    };
  }
  return {
    status: hint.status,
    text: t("build_checker.gems.guide.ready_outside"),
  };
});

function openGem() {
  if (!gem.value) return;
  gemsState.kind = null;
  gemsState.attribute = null;
  gemsState.supportsFor = null;
  gemsState.query = localGemName(gem.value.name);
  openWidget?.("ext-gems");
}

function openSupports() {
  if (!gem.value) return;
  gemsState.attribute = null;
  gemsState.query = "";
  gemsState.supportsFor = gem.value.name;
  openWidget?.("ext-gems");
}
</script>

<style scoped>
.ext-gemguide {
  margin-bottom: var(--ext-space-3);
  padding: var(--ext-space-2) var(--ext-space-3);
  background: var(--ext-panel-surface);
  font-size: 0.875rem;
}
.ext-gemguide__head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--ext-space-2);
  margin: 0;
}
.ext-gemguide__kind {
  color: var(--ext-gold);
}
.ext-gemguide__tags {
  color: var(--ext-muted);
}
.ext-gemguide__note {
  margin: var(--ext-space-1) 0 0;
  color: var(--ext-muted);
  font-size: var(--ext-text-xs);
}
.ext-gemguide__build {
  margin: var(--ext-space-1) 0 0;
  font-size: var(--ext-text-xs);
  color: var(--ext-muted);
}
.ext-gemguide__build[data-status="needed"] {
  color: var(--ext-verdict-run);
  font-weight: 600;
}
.ext-gemguide__list {
  display: grid;
  gap: 6px;
  margin: var(--ext-space-2) 0 0;
  padding: 0;
  list-style: none;
}
.ext-gemguide__list li {
  display: grid;
  gap: 3px;
  padding: 5px 7px;
  border: var(--ext-hairline);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
  font-size: var(--ext-text-xs);
}
.ext-gemguide__item-main {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 5px;
}
.ext-gemguide__action {
  color: var(--ext-gold);
  font-weight: 600;
}
.ext-gemguide__detail {
  color: var(--ext-muted);
}
.ext-gemguide__item-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  color: var(--ext-muted);
}
.ext-gemguide__gain {
  color: var(--ext-verdict-run);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.ext-gemguide__role {
  color: var(--ext-muted);
}
.ext-gemguide__cut {
  flex: 1;
  min-width: 0;
}
.ext-gemguide__copy {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: var(--ext-control-sm);
  padding: 0 6px;
  border: 1px solid var(--ext-field-line);
  border-radius: var(--ext-radius);
  background: var(--ext-field);
  color: var(--ext-ink);
  font: inherit;
  font-size: var(--ext-text-xs);
  cursor: pointer;
}
.ext-gemguide__copy[data-copied] {
  border-color: var(--ext-verdict-run);
  color: var(--ext-verdict-run);
}
.ext-gemguide__copy:hover {
  border-color: var(--ext-gold);
}
.ext-gemguide__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-3);
  margin-top: var(--ext-space-1);
}
</style>
