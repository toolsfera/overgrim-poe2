<template>
  <div
    class="ext-lf-tier"
    :class="{ 'ext-lf-tier--disabled': tier.disabled && !tier.visible }"
  >
    <div class="ext-lf-tier__head">
      <AppCheckbox
        class="ext-lf-tier__check"
        :title="
          tier.disabled
            ? t('loot_filter_tabs.tier.disabled')
            : t('loot_filter_tabs.tier.visible')
        "
        :model-value="tier.visible"
        :aria-label="t('loot_filter_tabs.tier.visible')"
        @update:model-value="onVisible"
      />
      <ItemLabel
        class="ext-lf-tier__preview"
        :visuals="tier.visuals"
        :text="label.sample"
        :hidden="!tier.visible"
        :sound-type="blockType"
      />
      <!-- O código do filtro só serve para quem edita o arquivo: fica na dica. -->
      <span class="ext-lf-tier__rule" :title="code"
        >{{ label.text
        }}<small v-if="ambiguous"> ({{ tier.tier }})</small></span
      >
      <span
        v-if="changed"
        class="ext-lf-tier__changed"
        :title="t('loot_filter_tabs.tier.changed_hint')"
        >{{ t("loot_filter_tabs.tier.changed") }}</span
      >
      <button
        v-if="changed"
        type="button"
        class="ext-lf-tier__btn"
        :title="t('loot_filter_tabs.tier.reset')"
        :aria-label="t('loot_filter_tabs.tier.reset')"
        @click="reset"
      >
        <AppIcon name="undo" />
      </button>
      <button
        type="button"
        class="ext-lf-tier__btn"
        :class="{ 'ext-lf-tier__btn--on': editing }"
        :title="
          editing
            ? t('loot_filter_tabs.tier.close_edit')
            : t('loot_filter_tabs.tier.edit')
        "
        :aria-label="t('loot_filter_tabs.tier.edit')"
        :aria-pressed="editing"
        @click="editing = !editing"
      >
        <AppIcon name="palette" />
      </button>
      <button
        v-if="tier.bases.length"
        type="button"
        class="ext-lf-tier__btn"
        :title="
          open
            ? t('loot_filter_tabs.tier.collapse')
            : t('loot_filter_tabs.tier.expand')
        "
        :aria-label="t('loot_filter_tabs.tier.expand')"
        :aria-expanded="open"
        @click="open = !open"
      >
        <AppIcon name="chevron-down" class="ext-chevron" />
      </button>
    </div>

    <VisualEditor
      v-if="editing"
      :visuals="tier.visuals"
      :sound-type="blockType"
      @change="visual"
      @clear="clearTierVisual(tier.key, $event)"
    />

    <ul v-if="open && tier.bases.length" class="ext-lf-tier__bases">
      <li v-for="base in tier.bases" :key="base" class="ext-lf-tier__chip">
        <img
          v-if="itemIcon(base)"
          :src="itemIcon(base)"
          alt=""
          class="ext-lf-tier__icon"
          loading="lazy"
        />
        <span
          v-else
          class="ext-lf-tier__icon"
          :title="t('loot_filter_tabs.tier.no_icon')"
          aria-hidden="true"
        ></span>
        <span class="ext-lf-tier__base">{{ localizedBaseName(base) }}</span>
        <AppSelect
          v-if="targets.length"
          class="ext-lf-tier__move"
          :title="
            t('loot_filter_tabs.tier.move_hint', {
              name: localizedBaseName(base),
            })
          "
          :aria-label="
            t('loot_filter_tabs.tier.move_hint', {
              name: localizedBaseName(base),
            })
          "
          @change="onMove(base, $event)"
        >
          <option value="">{{ t("loot_filter_tabs.tier.move_to") }}</option>
          <option v-for="s in targets" :key="s.key" :value="s.key">
            {{ optionText(s) }}
          </option>
        </AppSelect>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { localizedBaseName } from "../../adapters/ee2-data/weapon-class";
import type { CatalogTier } from "../../core/loot-filter/catalog";
import type { VisualOverride } from "../../core/loot-filter/types";
import { itemIcon } from "../../adapters/ee2-data/crafting-text";
import { useExtI18n } from "../i18n";
import ItemLabel from "./ItemLabel.vue";
import { useTierLabel } from "./tier-label";
import VisualEditor from "./VisualEditor.vue";
import {
  clearTierVisual,
  moveBase,
  overrides,
  resetTier,
  setTierOverride,
} from "./loot-filter-store";
import { AppCheckbox, AppIcon, AppSelect } from "../components";

const props = defineProps<{
  tier: CatalogTier;
  /** Outros tiers do mesmo tipo. */
  siblings: CatalogTier[];
  /** Base que a busca achou nesta regra. */
  wanted?: string;
}>();

const { t } = useExtI18n();

/** `$type` do bloco, do começo da chave `type|tier|n`. */
const blockType = computed(() => props.tier.key.split("|")[0]);

const open = ref(false);
const editing = ref(false);

const labelOf = useTierLabel();
const label = computed(() => labelOf(props.tier, props.wanted));
const code = computed(() =>
  t("loot_filter_tabs.tier.code", [`${blockType.value} | ${props.tier.tier}`]),
);

function optionText(tier: CatalogTier): string {
  const { sample, text } = labelOf(tier);
  return `${sample}: ${text}`;
}

/** Outra linha do mesmo grupo diz a mesma coisa: o código desempata. */
const ambiguous = computed(() =>
  props.siblings.some(
    (sibling) =>
      sibling.key !== props.tier.key &&
      optionText(sibling) === optionText(props.tier),
  ),
);

/** Tiers de destino de uma base: irmãos com lista exata de bases. */
const targets = computed(() =>
  props.tier.movable
    ? props.siblings.filter(
        (sibling) => sibling.key !== props.tier.key && sibling.movable,
      )
    : [],
);

const changed = computed(
  () =>
    props.tier.key in overrides.value.tiers ||
    overrides.value.moves.some(
      (move) => move.from === props.tier.key || move.to === props.tier.key,
    ),
);

function visual(patch: VisualOverride) {
  setTierOverride(props.tier.key, { visuals: patch });
}

function onVisible(visible: boolean) {
  setTierOverride(props.tier.key, {
    visible,
  });
}

function onMove(base: string, event: Event) {
  const select = event.target as HTMLSelectElement;
  const to = select.value;
  select.value = "";

  if (to) {
    moveBase(base, props.tier.key, to);
  }
}

function reset() {
  resetTier(props.tier.key);
}
</script>

<style scoped>
.ext-lf-tier {
  container-type: inline-size;
  padding: var(--ext-space-2);
  border-radius: var(--ext-radius);
}
.ext-lf-tier:nth-child(odd) {
  background: color-mix(in srgb, var(--ext-ink) 3%, transparent);
}
.ext-lf-tier--disabled .ext-lf-tier__rule {
  color: var(--ext-dim);
}
.ext-lf-tier__head {
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
}
.ext-lf-tier__check {
  display: inline-flex;
}
.ext-lf-tier__preview {
  flex: 0 1 40%;
  min-width: 0;
}
.ext-lf-tier__rule {
  flex: 1;
  min-width: 0;
  color: var(--ext-ink);
  line-height: 1.35;
}
.ext-lf-tier__rule small {
  color: var(--ext-muted);
}
/* Estreita, a regra desce: o nome do item não encurta para ela caber. */
@container (max-width: 40rem) {
  .ext-lf-tier__head {
    flex-wrap: wrap;
  }
  .ext-lf-tier__head > .ext-lf-tier__preview {
    flex: 1 1 60%;
  }
  .ext-lf-tier__head > .ext-lf-tier__rule {
    flex: 1 0 100%;
    order: 1;
    --check: 1.25rem;
    padding-inline-start: calc(var(--check) + var(--ext-space-3));
    color: var(--ext-muted);
  }
}
@container (max-width: 28rem) {
  .ext-lf-tier__head > .ext-lf-tier__preview {
    flex: 1 0 100%;
    order: 1;
  }
  .ext-lf-tier__head > .ext-lf-tier__check {
    margin-inline-end: auto;
  }
  .ext-lf-tier__head > .ext-lf-tier__rule {
    padding: 0;
  }
}
.ext-lf-tier__changed {
  flex: none;
  color: var(--ext-verdict-caution);
  border: 1px solid var(--ext-verdict-caution);
  border-radius: var(--ext-radius);
  padding: 0 var(--ext-space-1);
  font-size: 0.75em;
}
.ext-lf-tier__btn {
  flex: none;
  background: none;
  border: 1px solid transparent;
  border-radius: var(--ext-radius);
  color: var(--ext-muted);
  cursor: pointer;
  padding: var(--ext-space-1) var(--ext-space-2);
}
.ext-lf-tier__btn:hover,
.ext-lf-tier__btn--on {
  color: var(--ext-gold);
  border-color: var(--ext-line);
}
.ext-lf-tier__bases {
  list-style: none;
  margin: var(--ext-space-2) 0 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-1) var(--ext-space-2);
}
.ext-lf-tier__chip {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-2);
  padding: 0 var(--ext-space-2);
  background: var(--ext-panel-raised);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
}
.ext-lf-tier__icon {
  width: 1.5rem;
  height: 1.5rem;
  object-fit: contain;
  flex: none;
}
.ext-lf-tier__move {
  min-height: 1.5rem;
  max-width: 8rem;
  font-size: 0.85em;
}
</style>
