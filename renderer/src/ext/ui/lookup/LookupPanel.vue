<template>
  <AppView
    class="ext-look"
    @keydown="onKey"
    art="lookup"
    :title="t('lookup.name')"
    :intro="t('lookup.intro')"
  >
    <template #badge>
      <AppHotkeyLink :hotkey="hotkey" widget-type="ext-lookup" />
    </template>

    <template #toolbar>
      <AppInput
        ref="input"
        v-model="state.query"
        class="ext-look__input"
        type="search"
        :placeholder="t('lookup.placeholder')"
        :aria-label="t('lookup.placeholder')"
        role="combobox"
        aria-autocomplete="list"
        :aria-expanded="results.length > 0"
        aria-controls="ext-look-results"
        :aria-activedescendant="
          results.length ? `ext-look-${active}` : undefined
        "
        autocomplete="off"
      />
    </template>

    <p v-if="!ready" class="ext-look__muted">{{ t("reference.loading") }}</p>

    <!-- Nada digitado: de onde partir, em vez de uma caixa vazia. -->
    <LookupHome
      v-else-if="!state.query.trim()"
      :recent="recent"
      :from-build="fromBuild"
      :guides="guides"
      @search="search"
    />

    <template v-else>
      <AppTabs v-if="kindTabs.length > 2" v-model="kind" :tabs="kindTabs" />
      <AppEmptyState
        v-if="!results.length"
        scene="search"
        :headline="t('empty_state.search_headline')"
        :title="t('guides.no_results', [state.query.trim()])"
        :description="t('empty_state.search_description')"
      >
        <AppButton
          small
          variant="ghost"
          icon="close"
          :label="t('empty_state.clear_search')"
          @click="state.query = ''"
        />
      </AppEmptyState>
      <LookupResults
        v-else
        v-model:sheet-open="sheetOpen"
        :results="results"
        :active="active"
        :current="current"
        :lines="lines"
        @choose="choose"
        @open="open"
      />
    </template>
  </AppView>
</template>

<script lang="ts">
import {
  computed,
  defineComponent,
  nextTick,
  onMounted,
  ref,
  watch,
} from "vue";
import { AppConfig } from "../../adapters/ee2/config";
import { usePoeninja } from "../../adapters/ee2/prices";
import {
  LOOKUP_KINDS,
  searchLookup,
  type LookupKind,
} from "../../core/lookup/lookup";
import { getAddonSettings } from "../../adapters/ee2-config/addon-settings";
import { useExtI18n } from "../i18n";
import { useItemClassName } from "../crafting/item-classes";
import { useGemTagName } from "../reference/gem-tags";
import { useOpenWidget } from "../composables/use-open-widget";
import { useLookupIndex, type LookupRow } from "./use-lookup-index";
import { prepareGuide } from "./open-in-guide";
import { lookupState as state } from "./lookup-store";
import {
  AppHotkeyLink,
  AppInput,
  AppEmptyState,
  AppButton,
  AppTabs,
  AppView,
} from "../components";
import LookupHome from "./LookupHome.vue";
import LookupResults from "./LookupResults.vue";
import { useLookupHome } from "./use-lookup-home";

const MAX_RESULTS = 30;
/** Todos os que casam, para contar por tipo; na tela entram só os primeiros. */
const COUNT_LIMIT = 2000;

/**
 * Procurar tudo: acha qualquer coisa do jogo pelo nome ou pelo que ela faz e responde ali mesmo o
 * que é, quanto custa e onde ver mais.
 */
export default defineComponent({
  name: "ExtLookupPanel",
  components: {
    AppView,
    AppButton,
    AppEmptyState,
    AppHotkeyLink,
    AppInput,
    AppTabs,
    LookupHome,
    LookupResults,
  },
  setup() {
    const { t } = useExtI18n();
    const className = useItemClassName();
    const { rows, ready } = useLookupIndex({
      className,
      tagName: useGemTagName(),
      actLabel: (act) => t("reference.campaign.act", [act]),
      slotName: (slot) =>
        t(`crafting.augments.slot.${slot.replace(/ /g, "_")}`),
    });
    const openWidget = useOpenWidget();
    const input = ref<HTMLInputElement | null>(null);
    const active = ref(0);
    const kind = ref<LookupKind | null>(null);
    usePoeninja().queuePricesFetch();

    const found = computed(() =>
      searchLookup(rows.value, state.query, COUNT_LIMIT),
    );
    const kindTabs = computed(() => [
      { value: null, label: t("lookup.all"), count: found.value.length },
      ...LOOKUP_KINDS.map((id) => ({
        value: id,
        label: t(`lookup.kinds_plural.${id}`),
        count: found.value.filter((row) => row.kind === id).length,
      })).filter((tab) => tab.count),
    ]);
    const results = computed(() =>
      found.value
        .filter((row) => !kind.value || row.kind === kind.value)
        .slice(0, MAX_RESULTS),
    );
    watch(
      () => state.query,
      () => (kind.value = null),
    );
    watch(results, () => (active.value = 0));
    const current = computed(() => results.value[active.value]);
    const lines = computed(() => current.value?.lines() ?? []);
    const sheetOpen = ref(false);

    function choose(i: number) {
      active.value = i;
      sheetOpen.value = true;
    }

    function focusInput() {
      nextTick(() => {
        input.value?.focus();
        input.value?.select();
      }).catch(() => undefined);
    }

    onMounted(focusInput);
    watch(() => state.focusTick, focusInput);

    function search(query: string) {
      state.query = query;
      focusInput();
    }

    const { recent, fromBuild, guides, remember } = useLookupHome(rows);

    function open(row: LookupRow) {
      remember(row);
      openWidget?.(prepareGuide(row));
    }

    function onKey(event: KeyboardEvent) {
      const length = results.value.length;

      if (event.key === "ArrowDown" && length) {
        active.value = (active.value + 1) % length;
        event.preventDefault();
      } else if (event.key === "ArrowUp" && length) {
        active.value = (active.value - 1 + length) % length;
        event.preventDefault();
      } else if (
        event.key === "Enter" &&
        length &&
        event.target instanceof HTMLInputElement
      ) {
        open(results.value[active.value]);
        event.preventDefault();
      } else if (event.key === "Escape" && state.query) {
        state.query = "";
        event.preventDefault();
      }
    }

    const hotkey = computed(() => getAddonSettings(AppConfig()).lookup.hotkey);
    return {
      t,
      state,
      input,
      ready,
      results,
      active,
      kind,
      kindTabs,
      lines,
      current,
      sheetOpen,
      choose,
      recent,
      fromBuild,
      guides,
      search,
      open,
      onKey,
      hotkey,
    };
  },
});
</script>

<style scoped src="./lookup-shared.css"></style>

<style scoped>
.ext-look__input {
  width: 100%;
  font-size: 1.125rem;
}
</style>
