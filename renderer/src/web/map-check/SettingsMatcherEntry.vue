<template>
  <div class="ext-mapmods__row" :data-set="removable() || undefined">
    <div class="ext-mapmods__name">
      <span
        v-if="matcher.tag === StatTag.Outdated"
        :class="[$style['tag'], $style['tag-outdated']]"
        >{{ t("map.mods.outdated") }}</span
      >
      <span
        v-if="matcher.tag === StatTag.HeistExclusive"
        :class="[$style['tag'], $style['tag-heist']]"
        >{{ t("map.mods.heist") }}</span
      >
      <span
        v-if="matcher.tag === StatTag.UberMapExclusive"
        :class="[$style['tag'], $style['tag-uber']]"
        >{{ t("map.mods.uber") }}</span
      >
      <span class="truncate">{{ matcher.matchStr }}</span>
      <unsaved-dot :dirty="decisionDirty" />
    </div>
    <!-- [ext] um botão por coluna, sempre à vista; clicar no que está aceso apaga -->
    <button
      v-for="option in MAP_DECISIONS"
      :key="option.id"
      type="button"
      class="ext-mapmods__pick"
      :data-kind="option.key"
      :aria-pressed="decision === option.id"
      :title="t(`ext.map_mods.${option.key}_hint`)"
      :aria-label="t(`ext.map_mods.${option.key}_hint`)"
      @click="decision = decision === option.id ? '-' : option.id"
    >
      <span><ExtIcon :name="option.icon" /></span>
    </button>
  </div>
</template>

<script lang="ts">
import { defineComponent, computed, PropType } from "vue";
import { useI18n } from "vue-i18n";
import { ExtIcon } from "@/ext/ui/components"; // [ext]
import { MAP_DECISIONS } from "@/ext/ui/settings/map-decisions"; // [ext]
import {
  StatMatcher,
  StatTag,
  decisionHasColor,
  decisionCreate,
  MapCheckStat,
} from "./common.js";
import { originalOf } from "@/ext/ui/settings/unsaved/unsaved-store"; // [ext]

export default defineComponent({
  emits: [],
  components: { ExtIcon },
  props: {
    matcher: {
      type: Object as PropType<StatMatcher>,
      required: true,
    },
    selectedStats: {
      type: Array as PropType<MapCheckStat[]>,
      required: true,
    },
    profile: {
      type: Number,
      required: true,
    },
  },
  setup(props) {
    const { t } = useI18n();

    const entry = computed(() =>
      props.selectedStats.find(
        ({ matcher }) => matcher === props.matcher.matchStr,
      ),
    );

    const decision = computed<string>({
      get() {
        if (!entry.value) return "-";
        return entry.value.decision[props.profile - 1];
      },
      set(value) {
        const newSet = decisionCreate(
          value,
          props.profile,
          entry.value?.decision,
        );
        if (!entry.value) {
          props.selectedStats.push({
            matcher: props.matcher.matchStr,
            decision: newSet,
          });
        } else {
          entry.value.decision = newSet;
        }
      },
    });

    // [ext] pontinho de "não salvo": a escolha deste mod mudou no perfil atual
    const decisionDirty = computed(() => {
      const before = originalOf(props.selectedStats);
      if (!before) return false;
      const old = before.find(
        ({ matcher }) => matcher === props.matcher.matchStr,
      );
      return (old ? old.decision[props.profile - 1] : "-") !== decision.value;
    });

    return {
      t,
      entry,
      decision,
      removable() {
        return decisionHasColor(entry.value?.decision ?? "---", props.profile);
      },
      decisionDirty, // [ext]
      StatTag,
      MAP_DECISIONS, // [ext]
    };
  },
});
</script>

<style lang="postcss" module>
.tag {
  @apply px-1;
  @apply rounded;
  line-height: 1;
}
.tag-heist {
  @apply bg-red-800;
}
.tag-uber {
  @apply bg-purple-600;
}
.tag-outdated {
  @apply bg-red-400 text-black;
}
</style>

<style scoped>
/* [ext] As mesmas colunas do cabeçalho (settings-maps.vue). */
.ext-mapmods__row {
  display: grid;
  grid-template-columns: var(--ext-mapmods-cols);
  align-items: stretch;
  width: 100%;
  height: var(--ext-mapmods-row);
  color: var(--ext-muted);
  line-height: 1.2;
}
.ext-mapmods__row[data-stripe] {
  background: color-mix(in srgb, var(--ext-ink) 4%, transparent);
}
.ext-mapmods__row:hover {
  background: var(--ext-hover);
  color: var(--ext-ink);
}
.ext-mapmods__row[data-set] {
  color: var(--ext-ink);
}
.ext-mapmods__name {
  display: flex;
  align-items: center;
  gap: var(--ext-space-1);
  min-width: 0;
  padding-inline: var(--ext-space-3);
  white-space: nowrap;
}
/* A célula inteira clica; o quadrado mostra o estado. */
.ext-mapmods__pick {
  display: grid;
  place-items: center;
}
.ext-mapmods__pick > span {
  display: grid;
  place-items: center;
  width: 1.75rem;
  height: 1.75rem;
  border: 1px solid var(--ext-field-line);
  border-radius: var(--ext-radius);
  color: color-mix(in srgb, var(--ext-muted) 55%, transparent);
}
.ext-mapmods__pick {
  --tone: var(--ext-verdict-caution);
}
.ext-mapmods__pick[data-kind="deadly"] {
  --tone: var(--ext-verdict-skip);
}
.ext-mapmods__pick[data-kind="good"] {
  --tone: var(--ext-verdict-run);
}
.ext-mapmods__pick:is(:hover, :focus-visible) > span {
  border-color: var(--tone);
  color: var(--tone);
}
.ext-mapmods__pick[aria-pressed="true"] > span {
  border-color: var(--tone);
  background: color-mix(in srgb, var(--tone) 85%, #000);
  color: var(--ext-bg);
}
</style>
