<template>
  <section v-if="view" class="ext-theme ext-gemguide">
    <header>
      <AppItemSlot size="2.5rem" :image="view.icon" icon="gem" />
      <div>
        <h3>{{ view.name }}</h3>
        <p>{{ view.about }}</p>
      </div>
    </header>

    <p
      v-if="answer"
      class="ext-gemguide__answer"
      :data-tone="answer.tone"
      role="status"
    >
      <AppIcon :name="answer.icon" />
      <span>
        <strong>{{ answer.title }}</strong>
        {{ answer.detail }}
      </span>
      <span v-if="answer.gain" :title="answer.gain.hint">{{
        answer.gain.text
      }}</span>
    </p>

    <ul v-if="suggestions.length">
      <li v-for="entry in suggestions" :key="entry.key">
        <GemSwapLine v-bind="entry.line">
          <template v-if="entry.cutText" #meta>
            <span>{{ entry.cutText }}</span>
          </template>
        </GemSwapLine>
        <GemCopyButton :name="entry.cutName" />
      </li>
    </ul>

    <footer v-if="gem && openWidget">
      <AppButton
        small
        icon="book"
        :label="t('reference.gems.in_price.open')"
        @click="openGem"
      />
      <AppButton
        v-if="supports !== null"
        small
        icon="list"
        :label="t('reference.gems.in_price.supports', [supports])"
        @click="openSupports"
      />
    </footer>
  </section>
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
import { gemToCut, type Gem } from "../../core/reference/gems";
import { supportsFor } from "../../core/reference/gem-support";
import { loadGems } from "../../adapters/ext-data/load-crafting-data";
import {
  gemIcon,
  genericGemIcon,
  isKnownGem,
  localGemName,
} from "../../adapters/ee2-data/gem-text";
import { AppButton, AppIcon, AppItemSlot } from "../components";
import type { IconName } from "../icons/icons";
import GemCopyButton from "../build-checker/GemCopyButton.vue";
import GemSwapLine from "../build-checker/GemSwapLine.vue";
import { selectedBuild } from "../build-checker/selected-build";
import {
  useGemLine,
  type GemGainText,
  type GemLine,
} from "../build-checker/use-gem-line";
import { useGemPlan } from "../build-checker/use-gem-plan";
import { useExtI18n } from "../i18n";
import { useOpenWidget } from "../composables/use-open-widget";
import { useGemTagName } from "../reference/gem-tags";
import { useGemCut } from "../reference/gem-cut";
import { gemsState } from "../reference/gems-store";

const MAX_SUGGESTIONS = 4;

/** Gema ou pedra bruta no price check: serve na build, onde entra e o que cortar com ela. */
const props = defineProps<{ item: ParsedItem }>();

const { t } = useExtI18n();
const tagName = useGemTagName();
const { groups } = useGemCut();
const openWidget = useOpenWidget();
const { gainOf, roleOf, shortLevel } = useGemLine();

const uncut = computed(() => parseUncutGem(props.item));
const isGem = computed(
  () =>
    props.item.info.namespace === "GEM" && isKnownGem(props.item.info.refName),
);
const gems = ref<Gem[]>([]);

if (isGem.value || uncut.value) {
  loadGems()
    .then((result) => {
      if (result.isOk()) {
        gems.value = result.value.filter((gem) => isKnownGem(gem.name));
      }
    })
    .catch(() => undefined);
}

const gemsByName = computed(
  () => new Map(gems.value.map((gem) => [gem.name, gem])),
);

const hasBuildGuide = computed(
  () =>
    Boolean(selectedBuild.value?.character) &&
    Boolean(selectedBuild.value?.guideGems),
);

/**
 * Reaproveita o mesmo cálculo de passos do overlay/verificador (sem duplicar
 * gem-steps.ts).
 */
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

interface Suggestion {
  key: string;
  line: GemLine;
  cutName: string;
  cutText: string;
}

/** O que cortar com esta pedra bruta, do que mais rende ao que menos rende. */
const suggestions = computed<Suggestion[]>(() => {
  if (!uncut.value || !hasBuildGuide.value) {
    return [];
  }

  return uncutGemSuggestions(uncut.value, {
    cards: cardSummaries.value,
    lowGems: plan.lowGems.value,
    gems: gemsByName.value,
  })
    .slice(0, MAX_SUGGESTIONS)
    .map((suggestion, index) => {
      const cut = gemsByName.value.get(suggestion.gemRef);
      const action =
        suggestion.action === "level-up"
          ? t("build_checker.gems.guide.level_up", [suggestion.nowLevel ?? 1])
          : t(`build_checker.gems.action.${suggestion.action}`);
      return {
        key: `${index}-${suggestion.gemRef}-${suggestion.skillName}`,
        cutName: localGemName(gemToCut(suggestion.gemRef)),
        cutText: cut?.tier
          ? [shortLevel(cut.tier), groups(cut)].filter(Boolean).join(" · ")
          : "",
        line: {
          name: localGemName(suggestion.gemRef),
          icon:
            gemIcon(suggestion.gemRef) ??
            genericGemIcon(suggestion.kind === "support"),
          why:
            suggestion.kind === "support"
              ? [
                  t("build_checker.gems.guide.for_skill", {
                    skill: suggestion.skillName,
                  }),
                  suggestion.replacesRef
                    ? t("build_checker.gems.guide.replaces", [
                        localGemName(suggestion.replacesRef),
                      ])
                    : "",
                ]
                  .filter(Boolean)
                  .join(", ")
              : action,
          gain: gainOf(suggestion.gain),
          ...roleOf(suggestion.role, suggestion.gain),
          flags: [],
        },
      };
    });
});

const gem = computed(() =>
  isGem.value
    ? gems.value.find((gem) => gem.name === props.item.info.refName)
    : undefined,
);

const supports = computed(() =>
  gem.value && !gem.value.support
    ? supportsFor(gem.value, gems.value).length
    : null,
);

const view = computed(() => {
  if (uncut.value) {
    const { kind, level } = uncut.value;
    return {
      name: t(`build_checker.gems.guide.uncut_${kind}`, [level]),
      about: t("build_checker.gems.guide.uncut_about"),
      icon: genericGemIcon(kind === "support"),
    };
  }

  const currentGem = gem.value;

  if (!currentGem) {
    return undefined;
  }

  const kind = currentGem.tier
    ? t(`reference.gems.in_price.${currentGem.support ? "support" : "skill"}`, [
        currentGem.tier,
      ])
    : t("reference.gems.in_price.no_tier");
  return {
    name: localGemName(currentGem.name),
    about: [kind, currentGem.tags.map(tagName).join(", ")]
      .filter(Boolean)
      .join(" · "),
    icon: gemIcon(currentGem.name) ?? genericGemIcon(currentGem.support),
  };
});

interface Answer {
  tone: "good" | "calm" | "none";
  icon: IconName;
  title: string;
  detail?: string;
  gain?: GemGainText;
}

/** A resposta, antes dos detalhes: esta gema serve para a build? */
const answer = computed<Answer | undefined>(() => {
  if (!hasBuildGuide.value) {
    return uncut.value
      ? {
          tone: "none",
          icon: "info",
          title: t("build_checker.gems.guide.no_build"),
        }
      : undefined;
  }

  if (uncut.value) {
    return suggestions.value.length
      ? {
          tone: "good",
          icon: "check",
          title: t("build_checker.gems.guide.uncut_use"),
        }
      : {
          tone: "calm",
          icon: "check",
          title: t("build_checker.gems.guide.no_pending", [uncut.value.level]),
        };
  }

  if (!gem.value) {
    return undefined;
  }

  const hint = readyGemBuildHint(gem.value.name, {
    cards: cardSummaries.value,
    character: selectedBuild.value!.character,
    guideGems: selectedBuild.value!.guideGems,
  });

  if (hint.status === "outside") {
    return {
      tone: "none",
      icon: "minus",
      title: t("build_checker.gems.guide.ready_outside"),
    };
  }

  const skill = localGemName(hint.skillName);

  if (hint.status === "equipped") {
    return {
      tone: "calm",
      icon: "check",
      title: t("build_checker.gems.guide.ready_equipped", { skill }),
    };
  }

  return {
    tone: "good",
    icon: "check",
    title: t("build_checker.gems.guide.ready_needed", { skill }),
    detail:
      hint.replacesRef &&
      t(
        `build_checker.gems.guide.${hint.action === "upgrade" ? "upgrade" : "swap"}`,
        [localGemName(hint.replacesRef)],
      ),
    gain: gainOf(hint.gain),
  };
});

function openGem() {
  if (!gem.value) {
    return;
  }

  gemsState.kind = null;
  gemsState.attribute = null;
  gemsState.supportsFor = null;
  gemsState.query = localGemName(gem.value.name);
  openWidget?.("ext-gems");
}

function openSupports() {
  if (!gem.value) {
    return;
  }

  gemsState.attribute = null;
  gemsState.query = "";
  gemsState.supportsFor = gem.value.name;
  openWidget?.("ext-gems");
}
</script>

<style scoped>
.ext-gemguide {
  display: grid;
  gap: var(--ext-space-3);
  padding: var(--ext-pad-box);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-raised);
}
.ext-gemguide :is(h3, p, ul) {
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-gemguide header {
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
}
.ext-gemguide h3 {
  color: var(--ext-rarity-gem);
  font: normal var(--ext-text-box) var(--ext-font-display);
}
.ext-gemguide header p {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-gemguide__answer {
  --tone: var(--ext-muted);
  display: flex;
  align-items: baseline;
  gap: var(--ext-space-2);
  color: var(--ext-muted);
}
.ext-gemguide__answer[data-tone="good"] {
  --tone: var(--ext-verdict-run);
}
.ext-gemguide__answer strong {
  color: var(--ext-ink);
  font-weight: 600;
}
.ext-gemguide__answer > :is(i, span + span) {
  color: var(--tone);
}
.ext-gemguide__answer > span + span {
  margin-inline-start: auto;
  font-weight: 600;
  white-space: nowrap;
  cursor: help;
}
.ext-gemguide li {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  min-height: 2.5rem;
}
.ext-gemguide footer {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-2);
}
</style>
