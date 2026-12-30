<template>
  <section class="hl">
    <h3 class="hl-title">
      {{
        t(
          isBuild
            ? "loot_filter.suggestions.build"
            : "loot_filter.suggestions.craft",
        )
      }}
    </h3>
    <template v-if="isBuild">
      <NeedsBuild v-if="!build" gain="highlights" />
      <p v-else class="hl-note">
        {{ t("loot_filter.suggestions.build_source") }}
      </p>
      <div v-if="build" class="loot-suggestions__actions">
        <AppButton
          :disabled="!canAskAi || busy"
          @click="askAi"
          :label="
            t(
              busy
                ? 'loot_filter.suggestions.ai_busy'
                : 'loot_filter.suggestions.ai_run',
            )
          "
        />
      </div>
      <AiSettingsNotice
        v-if="build && (aiUnavailable || aiError)"
        :unavailable="aiUnavailable"
        :error="aiError"
      />
      <p v-if="aiNoMatches" class="hl-note" role="status">
        {{ t("loot_filter.suggestions.ai_no_matches") }}
      </p>
      <p v-else-if="build && !buildRows.length" class="hl-note">
        {{ t("loot_filter.suggestions.no_build_candidates") }}
      </p>
    </template>
    <template v-else>
      <p v-if="craftData" class="hl-note">
        {{
          t("loot_filter.suggestions.craft_source", {
            source: craftData.source.name,
            version: craftData.source.version,
            level: craftData.itemLevel,
          })
        }}
      </p>
      <p v-if="craftData && !craftRows.length" class="hl-note">
        {{ t("loot_filter.suggestions.no_craft_candidates") }}
      </p>
      <p v-else-if="craftFailed" class="hl-note">
        {{ t("loot_filter.suggestions.craft_failed") }}
      </p>
    </template>

    <div v-if="availableRows.length" class="hl-review">
      <AppCheckbox
        :model-value="selectedEntries.length === availableRows.length"
        :indeterminate="
          selectedEntries.length > 0 &&
          selectedEntries.length < availableRows.length
        "
        :label="t('loot_filter.highlights.select_all')"
        @update:model-value="
          selectedNames = $event ? availableRows.map((row) => row.baseType) : []
        "
      />
      <AppButton
        :disabled="!selectedEntries.length"
        @click="addSelected"
        :label="
          t('loot_filter.curation.apply_batch', { n: selectedEntries.length })
        "
      />
    </div>
    <ul v-if="rows.length" class="hl-grid">
      <li v-for="row in rows" :key="row.baseType">
        <label
          class="hl-item loot-suggestions__card"
          :class="{
            'hl-item--plain': !itemIcon(row.baseType),
            'loot-suggestions__card--added': alreadyAdded.has(row.baseType),
          }"
        >
          <img
            v-if="itemIcon(row.baseType)"
            class="hl-icon"
            :src="itemIcon(row.baseType)"
            alt=""
            loading="lazy"
          />
          <span class="hl-body">
            <ItemLabel
              :text="row.name"
              :visuals="
                personalHighlightVisuals(
                  { purpose: row.purpose },
                  overrides.highlightStyles?.[row.purpose],
                )
              "
              ground
            />
            <span class="hl-detail">{{
              t(`loot_filter.suggestions.${row.tag}`)
            }}</span>
            <span v-if="isBuild && aiReasons.get(row.baseType)">{{
              aiReasons.get(row.baseType)
            }}</span>
          </span>
          <AppIcon
            name="check"
            v-if="alreadyAdded.has(row.baseType)"
            class="loot-suggestions__added"
            role="img"
            :title="t('loot_filter.suggestions.added')"
            :aria-label="t('loot_filter.suggestions.added')"
          />
          <input
            v-else
            v-model="selectedNames"
            type="checkbox"
            class="ext-check__box"
            :value="row.baseType"
            :aria-label="
              t('loot_filter.highlights.select_one', { name: row.name })
            "
          />
        </label>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { getSavedConfig } from "../../adapters/ee2/config";
import { getAddonSettings } from "../../adapters/ee2-config/addon-settings";
import { itemIcon } from "../../adapters/ee2-data/crafting-text";
import {
  loadBases,
  loadCommunityCraftingBases,
} from "../../adapters/ext-data/load-crafting-data";
import { runAi, type AiClientError } from "../../adapters/host/ai-client";
import {
  buildSuggestionsPrompt,
  highlightVariants,
  readHighlightSuggestions,
} from "../../core/loot-filter/build-suggestions";
import { personalHighlightVisuals } from "../../core/loot-filter/personal-highlights";
import type { PersonalHighlight } from "../../core/loot-filter/types";
import type { BaseItem } from "../../core/reference/bases";
import type { CommunityCraftingBases } from "../../core/reference/crafting-bases";
import AiSettingsNotice from "../ai/AiSettingsNotice.vue";
import { selectedBuild } from "../build-checker/selected-build";
import { useExtI18n } from "../i18n";
import NeedsBuild from "../missing/NeedsBuild.vue";
import type { BaseChoice } from "./base-catalog";
import ItemLabel from "./ItemLabel.vue";
import { overrides } from "./loot-filter-store";
import { AppButton, AppCheckbox, AppIcon } from "../components";

const props = defineProps<{
  catalog: BaseChoice[];
  alreadyAdded: Set<string>;
  view: "build" | "craft";
}>();
const emit = defineEmits<{
  (event: "add", entries: PersonalHighlight[]): void;
}>();
const { t, locale } = useExtI18n();
const build = selectedBuild;
const baseData = ref<BaseItem[]>([]);
const craftData = ref<CommunityCraftingBases>();
const craftFailed = ref(false);
onMounted(() => {
  loadBases().then((result) => {
    if (result.isOk()) {
      baseData.value = result.value;
    }
  });
  loadCommunityCraftingBases().then((result) => {
    if (result.isOk()) {
      craftData.value = result.value;
    } else {
      craftFailed.value = true;
    }
  });
});

function normalize(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();
}

const catalogByBase = computed(
  () => new Map(props.catalog.map((base) => [base.baseType, base])),
);
const guideRows = computed(() => {
  const names = new Set(
    Object.values(build.value?.slots ?? {}).flatMap((slot) =>
      slot?.baseType && !slot.uniqueName ? [normalize(slot.baseType)] : [],
    ),
  );
  return props.catalog.filter(
    (base) =>
      names.has(normalize(base.baseType)) || names.has(normalize(base.name)),
  );
});
const guideNames = computed(
  () => new Set(guideRows.value.map((base) => base.baseType)),
);
const guideData = computed(() =>
  baseData.value.filter((base) => guideNames.value.has(base.name)),
);
const variants = computed(() =>
  build.value
    ? highlightVariants(
        build.value.character,
        baseData.value,
        guideData.value,
      ).flatMap((base) => catalogByBase.value.get(base.name) ?? [])
    : [],
);
const candidates = computed(() => [...guideRows.value, ...variants.value]);
const candidateData = computed(() => {
  const names = new Set(candidates.value.map((base) => base.baseType));
  return baseData.value.filter((base) => names.has(base.name));
});
const aiReasons = ref(new Map<string, string>());
const ai = computed(() => getAddonSettings(getSavedConfig()).ai);
const aiUnavailable = computed(() => {
  if (!ai.value.enabled) {
    return "disabled";
  }

  if (!ai.value.command.trim()) {
    return "not-configured";
  }
});
const canAskAi = computed(
  () => !aiUnavailable.value && !!build.value && candidateData.value.length > 0,
);
const aiError = ref<AiClientError | null>(null);
const aiNoMatches = ref(false);
watch(ai, () => (aiError.value = null));
const busy = ref(false);
watch(build, () => {
  aiReasons.value = new Map();
  aiError.value = null;
  aiNoMatches.value = false;
});
const buildRows = computed(() => {
  const ordered = [
    ...[...aiReasons.value.keys()].flatMap(
      (name) => catalogByBase.value.get(name) ?? [],
    ),
    ...candidates.value,
  ];
  const seen = new Set<string>();
  return ordered
    .filter((row) => {
      if (seen.has(row.baseType)) {
        return false;
      }

      seen.add(row.baseType);
      return true;
    })
    .slice(0, 10)
    .map((row) => ({ ...row, guide: guideNames.value.has(row.baseType) }));
});

const craftRows = computed(() => {
  if (!craftData.value) {
    return [];
  }

  const classes = new Set([
    ...candidates.value.map((base) => base.itemClass),
    ...(build.value?.character.items.flatMap(
      (item) => catalogByBase.value.get(item.baseType ?? "")?.itemClass ?? [],
    ) ?? []),
  ]);
  return [...craftData.value.ranks]
    .flatMap(([name, rank]) => {
      const base = catalogByBase.value.get(name);
      return base && classes.has(base.itemClass) ? [{ ...base, rank }] : [];
    })
    .sort(
      (left, right) =>
        Number(right.rank === "preferred") - Number(left.rank === "preferred"),
    )
    .slice(0, 8);
});

const isBuild = computed(() => props.view === "build");
const rows = computed(() =>
  isBuild.value
    ? buildRows.value.map((row) => ({
        ...row,
        purpose: "build" as const,
        minItemLevel: 1,
        tag: row.guide ? "guide_target" : "variant",
      }))
    : craftRows.value.map((row) => ({
        ...row,
        purpose: "craft" as const,
        minItemLevel: craftData.value?.itemLevel ?? 1,
        tag: row.rank,
      })),
);
const selection = ref({ build: [] as string[], craft: [] as string[] });
const selectedNames = computed({
  get: () => selection.value[isBuild.value ? "build" : "craft"],
  set: (names) => {
    selection.value[isBuild.value ? "build" : "craft"] = names;
  },
});
const availableRows = computed(() =>
  rows.value.filter((row) => !props.alreadyAdded.has(row.baseType)),
);
const selectedEntries = computed<PersonalHighlight[]>(() =>
  availableRows.value
    .filter((row) => selectedNames.value.includes(row.baseType))
    .map(({ baseType, itemClass, purpose, minItemLevel }) => ({
      baseType,
      itemClass,
      purpose,
      minItemLevel,
    })),
);

function addSelected() {
  if (!selectedEntries.value.length) {
    return;
  }

  emit("add", selectedEntries.value);
  selectedNames.value = [];
}

async function askAi() {
  const current = build.value;

  if (!current || !canAskAi.value || busy.value) {
    return;
  }

  const data = candidateData.value;
  busy.value = true;
  aiError.value = null;
  aiNoMatches.value = false;

  try {
    const response = await runAi(
      buildSuggestionsPrompt(
        current.character,
        data,
        [...guideNames.value],
        locale.value,
      ),
    );

    if (current !== build.value) {
      return;
    }

    if (response.isErr()) {
      aiError.value = response.error;
      return;
    }

    aiReasons.value = readHighlightSuggestions(
      response.value,
      new Set(data.map((base) => base.name)),
    );
    aiNoMatches.value = !aiReasons.value.size;
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped src="./highlights.css"></style>
<style scoped>
.loot-suggestions__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2) var(--ext-space-3);
}
.loot-suggestions__card {
  height: 100%;
  cursor: pointer;
}
.loot-suggestions__card--added {
  cursor: default;
}
.loot-suggestions__added {
  color: var(--ext-verdict-run);
}
</style>
