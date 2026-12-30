<template>
  <section class="hl">
    <header class="hl-head">
      <div>
        <h3 class="hl-title">{{ t("loot_filter.curation.title") }}</h3>
        <p class="hl-note">{{ t("loot_filter.curation.intro") }}</p>
      </div>
      <AppButton
        :disabled="busy || !!aiUnavailable || !eligible.length"
        @click="generate"
        :label="
          t(
            busy
              ? 'loot_filter.curation.busy'
              : suggestions.length || saved.length
                ? 'loot_filter.curation.more'
                : 'loot_filter.curation.generate',
          )
        "
      />
    </header>
    <AiSettingsNotice
      v-if="aiUnavailable || aiError"
      :unavailable="aiUnavailable"
      :error="aiError"
    />
    <p v-else-if="!eligible.length" class="hl-note">
      {{ t("loot_filter.curation.no_candidates") }}
    </p>
    <p v-if="status" class="hl-note" role="status">{{ status }}</p>

    <div v-if="pending.length" class="hl-review">
      <AppCheckbox
        :model-value="selectedChoices.length === pending.length"
        :indeterminate="
          selectedChoices.length > 0 && selectedChoices.length < pending.length
        "
        :label="t('loot_filter.highlights.select_all')"
        @update:model-value="
          selectedNames = $event ? pending.map(({ drop }) => drop.baseType) : []
        "
      />
      <AppButton
        :disabled="!selectedChoices.length"
        @click="apply"
        :label="
          t('loot_filter.curation.apply_batch', { n: selectedChoices.length })
        "
      />
    </div>
    <ul v-if="pending.length" class="hl-grid loot-curation__grid">
      <li v-for="{ drop, choice, reason } in pending" :key="drop.baseType">
        <AppCheckbox
          class="hl-item loot-curation__card"
          v-model="selectedNames"
          :value="drop.baseType"
          :aria-label="
            t('loot_filter.highlights.select_one', {
              name: localizedBaseName(drop.baseType),
            })
          "
          ><span class="hl-body">
            <span class="loot-curation__change">
              <ItemLabel
                :text="localizedBaseName(drop.baseType)"
                :visuals="drop.visuals"
                :hidden="drop.hidden"
                ground
              />
              <span class="loot-curation__after">
                <AppIcon
                  name="arrow-right"
                  :title="
                    t(
                      drop.hidden
                        ? 'loot_filter.curation.hidden'
                        : 'loot_filter.curation.before',
                    )
                  "
                />
                <ItemLabel
                  :text="localizedBaseName(drop.baseType)"
                  :visuals="
                    curatedDropVisuals(
                      drop,
                      choice.style,
                      dropStyle(overrides.highlightStyles, drop.group),
                    )
                  "
                  ground
                />
              </span>
            </span>
            <span class="loot-curation__reason">{{ reason }}</span>
            <span v-if="drop.hidden" class="hl-detail">
              <AppIcon name="eye" />{{ t("loot_filter.curation.will_show") }}
            </span>
            <span v-if="choice.style === 'marker'" class="hl-detail">
              <AppIcon name="map" />{{ t("loot_filter.curation.on_minimap") }}
            </span>
          </span></AppCheckbox
        >
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { getSavedConfig } from "../../adapters/ee2/config";
import { useLeagues } from "../../adapters/ee2/leagues";
import { usePoeninja } from "../../adapters/ee2/prices";
import { getAddonSettings } from "../../adapters/ee2-config/addon-settings";
import { localizedBaseName } from "../../adapters/ee2-data/weapon-class";
import { runAi, type AiClientError } from "../../adapters/host/ai-client";
import {
  CURATION_BATCH_SIZE,
  curateDropsPrompt,
  curatedDropVisuals,
  dropStyle,
  readDropCuration,
} from "../../core/loot-filter/curated-drops";
import AiSettingsNotice from "../ai/AiSettingsNotice.vue";
import { selectedBuild } from "../build-checker/selected-build";
import { useExtI18n } from "../i18n";
import ItemLabel from "./ItemLabel.vue";
import {
  curatableDrops,
  overrides,
  setCuratedDrops,
} from "./loot-filter-store";
import { AppButton, AppCheckbox, AppIcon } from "../components";

const { t, locale } = useExtI18n();
const prices = usePoeninja();
const league = useLeagues().selectedId;
const ai = computed(() => getAddonSettings(getSavedConfig()).ai);
const aiUnavailable = computed(() => {
  if (!ai.value.enabled) {
    return "disabled";
  }

  if (!ai.value.command.trim()) {
    return "not-configured";
  }
});
const saved = computed(() => overrides.value.curatedDrops ?? []);
const savedNames = computed(
  () => new Set(saved.value.map((drop) => drop.baseType)),
);
const currentKeys = computed(
  () =>
    new Set(
      curatableDrops.value.map((drop) => drop.blockKey + "|" + drop.baseType),
    ),
);
const suggestions = ref<ReturnType<typeof readDropCuration>>([]);
const selectedNames = ref<string[]>([]);
const pending = computed(() =>
  suggestions.value.filter(({ drop }) => !savedNames.value.has(drop.baseType)),
);
const eligible = computed(() => {
  const reviewed = new Set(suggestions.value.map(({ drop }) => drop.baseType));
  return curatableDrops.value.filter(
    (drop) =>
      !savedNames.value.has(drop.baseType) && !reviewed.has(drop.baseType),
  );
});
const selectedChoices = computed(() =>
  pending.value
    .filter(
      ({ drop }) =>
        selectedNames.value.includes(drop.baseType) &&
        currentKeys.value.has(drop.blockKey + "|" + drop.baseType),
    )
    .map(({ choice }) => choice),
);
const busy = ref(false);
const status = ref("");
const aiError = ref<AiClientError | null>(null);
watch(ai, () => (aiError.value = null));
const scope = computed(() =>
  JSON.stringify([
    league.value,
    overrides.value.strictness,
    overrides.value.style,
    curatableDrops.value.map(({ blockKey, baseType, hidden }) => [
      blockKey,
      baseType,
      hidden,
    ]),
  ]),
);
let revision = 0;
watch(
  [scope, () => selectedBuild.value],
  () => {
    revision++;
    suggestions.value = [];
    selectedNames.value = [];
    status.value = "";
    aiError.value = null;
    busy.value = false;
  },
  { flush: "sync" },
);
onBeforeUnmount(() => {
  revision++;
});

function apply() {
  const batch = selectedChoices.value;

  if (!batch.length) {
    return;
  }

  setCuratedDrops([...saved.value, ...batch]);
  const applied = new Set(batch.map((entry) => entry.baseType));
  suggestions.value = suggestions.value.filter(
    ({ drop }) => !applied.has(drop.baseType),
  );
  selectedNames.value = [];
  status.value = t(
    "loot_filter.curation.applied_count",
    { n: batch.length },
    batch.length,
  );
}

async function generate() {
  if (aiUnavailable.value || busy.value || !eligible.value.length) {
    return;
  }

  const token = ++revision;
  busy.value = true;
  status.value = "";
  aiError.value = null;
  const character = selectedBuild.value;
  const ranked = eligible.value
    .map((drop) => ({
      drop,
      marketDivine: league.value
        ? prices.findPriceByQuery({ ns: "ITEM", name: drop.baseType })
            ?.primaryValue
        : undefined,
    }))
    .sort(
      (left, right) =>
        (right.marketDivine ?? 0) - (left.marketDivine ?? 0) ||
        left.drop.tier.localeCompare(right.drop.tier),
    );
  const perGroup = new Map<string, number>();
  const shortlist = ranked.filter(({ drop }) => {
    const count = perGroup.get(drop.group) ?? 0;
    perGroup.set(drop.group, count + 1);
    return count < CURATION_BATCH_SIZE;
  });

  try {
    const response = await runAi(
      curateDropsPrompt(
        {
          league: league.value,
          build: character
            ? {
                level: character.character.level,
                skills: character.character.skills.flatMap((group) =>
                  group.enabled
                    ? group.gems
                        .filter((gem) => gem.enabled && !gem.isSupport)
                        .map((gem) => gem.name)
                    : [],
                ),
                guideTargets: Object.values(character.slots ?? {}).flatMap(
                  (slot) => slot?.uniqueName ?? slot?.baseType ?? [],
                ),
              }
            : undefined,
          candidates: shortlist.map(({ drop, marketDivine }) => ({
            baseType: drop.baseType,
            name: localizedBaseName(drop.baseType),
            group: drop.group,
            tier: drop.tier,
            hidden: drop.hidden,
            hasMarker: !!drop.visuals.minimapIcon,
            marketDivine,
          })),
        },
        locale.value,
      ),
    );

    if (token !== revision) {
      return;
    }

    if (response.isErr()) {
      aiError.value = response.error;
      return;
    }

    const next = readDropCuration(
      response.value,
      shortlist.map(({ drop }) => drop),
    );
    suggestions.value = [...suggestions.value, ...next];

    if (!next.length) {
      status.value = t("loot_filter.suggestions.ai_no_matches");
    }
  } finally {
    if (token === revision) {
      busy.value = false;
    }
  }
}
</script>

<style scoped src="./highlights.css"></style>
<style scoped>
.loot-curation__grid {
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 22rem), 1fr));
}
.loot-curation__card {
  grid-template-columns: auto minmax(0, 1fr);
  align-items: start;
  height: 100%;
  padding: var(--ext-space-2);
  cursor: pointer;
}
.loot-curation__card .hl-body {
  gap: var(--ext-space-1);
}
.loot-curation__change,
.loot-curation__after {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-1) var(--ext-space-2);
}
.loot-curation__after {
  flex-wrap: nowrap;
}
.loot-curation__after > i {
  color: var(--ext-muted);
  font-size: 0.8em;
}
.loot-curation__reason {
  line-height: 1.4;
}
</style>
