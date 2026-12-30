<template>
  <section v-if="sockets" class="ext-theme ext-sockets">
    <header>
      <h4 class="ext-sockets__title">{{ t("sockets.title") }}</h4>
      <AppCallout :text="t('sockets.intro')" />
    </header>

    <div class="ext-sockets__row">
      <AppItemSlot
        v-for="(augment, index) in sockets"
        :key="index"
        button
        size="2.75rem"
        :image="augment?.icon ?? '/images/augments/empty-socket.png'"
        :active="index === target"
        :disabled="augment?.socketBound"
        :label="socketLabel(augment, index)"
        @click="target = index"
      />
      <div class="ext-sockets__current">
        <span>{{ current?.name ?? t("sockets.empty") }}</span>
        <AppButton
          v-if="current && !current.socketBound"
          small
          variant="ghost"
          icon="close"
          :label="t('sockets.clear')"
          @click="place(null)"
        />
      </div>
      <span v-if="added.length" class="ext-sockets__cost">
        {{ t("sockets.cost") }}
        <ItemSumPrice :items="added" />
      </span>
    </div>

    <div class="ext-sockets__filters">
      <AppTabs v-model="kind" :tabs="kindTabs" :label="t('sockets.kind')" />
      <AppTabs
        v-if="kind === 'Rune'"
        v-model="tier"
        :tabs="tierTabs"
        :label="t('sockets.tier')"
      />
      <AppSort
        :sort="sort"
        :options="[
          ...(fitBuild
            ? [
                {
                  key: 'fit',
                  label: t('sockets.sort_fit'),
                  hint: t('sockets.sort_fit_hint'),
                },
              ]
            : []),
          { key: 'price', label: t('next_upgrade.sort.price') },
          { key: 'name', label: t('sockets.sort_name') },
        ]"
        @sort="sortBy"
      />
    </div>

    <AppCallout v-if="!fitBuild" :text="t('sockets.no_build')" />
    <AppCallout v-if="!sorted.length" :text="t('sockets.none')" />
    <ul class="ext-sockets__list">
      <li v-for="row in sorted" :key="row.augment.refName">
        <button
          type="button"
          class="ext-sockets__option"
          :aria-pressed="row.augment.refName === current?.refName"
          @click="place(row.augment)"
        >
          <AppItemSlot size="2.25rem" :image="row.augment.icon" />
          <span class="ext-sockets__text">
            <span class="ext-sockets__effect">{{ row.effect }}</span>
            <span class="ext-sockets__name">{{ row.augment.name }}</span>
            <AppBadge
              v-for="(reason, i) in row.reasons.slice(0, 1)"
              :key="i"
              class="ext-sockets__fit"
              tone="good"
              icon="check"
              :label="reasonText(reason)"
            />
          </span>
          <span class="ext-sockets__price">{{ row.price ?? "–" }}</span>
        </button>
      </li>
    </ul>

    <footer class="ext-sockets__foot">
      <span :title="t('sockets.always_hint')">{{ t("sockets.always") }}</span>
      <AppSelect v-model="scope" :options="scopes" />
      <AppButton
        small
        icon="save"
        :disabled="!added.length || saved"
        :label="t(saved ? 'sockets.saved' : 'sockets.save')"
        @click="save"
      />
      <AppButton
        v-if="hasSaved"
        small
        variant="ghost"
        :label="t('sockets.forget')"
        @click="forget"
      />
    </footer>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { GROUPED_AUGMENTS } from "@/assets/data";
import type { ParsedItem } from "@/parser";
import type { EditorItem } from "@/parser/ParsedItem";
import { ARMOUR, ItemCategory, MARTIAL_WEAPON } from "@/parser/meta";
import { AppConfig, saveConfig } from "../../adapters/ee2/config";
import { usePoeninja } from "../../adapters/ee2/prices";
import type { PriceCheckWidget } from "../../adapters/ee2/overlay";
import { getCategoryGroups, useAugment } from "../../adapters/ee2/augment";
import ItemSumPrice from "../../adapters/ee2/ItemSumPrice";
import { augmentLines } from "../../adapters/ee2-item/augment-lines";
import { dedupeReasons, fitWeight } from "../../core/build-checker/build-fit";
import { useFitBuild } from "../build-checker/use-fit-build";
import {
  AppBadge,
  AppButton,
  AppCallout,
  AppSelect,
  AppItemSlot,
  AppSort,
  AppTabs,
} from "../components";
import { useSort } from "../composables/sort";
import { useItemClassName } from "../crafting/item-classes";
import { useExtI18n } from "../i18n";
import { formatUniquePrice } from "../uniques/format";
import { useWorkshopSteps } from "../upgrade/workshop-steps";

/**
 * "E se eu puser esta runa?": simula o encaixe no item checado. Os números do item e a busca
 * de preço passam a contar com a runa; no jogo nada muda. Marca o que serve na build.
 */
const props = defineProps<{ item: ParsedItem }>();
const { t, locale } = useExtI18n();
const { reasonText } = useWorkshopSteps();
const className = useItemClassName();
const ninja = usePoeninja();
const { fitBuild, reasonsFor } = useFitBuild(() => props.item.category);

const sockets = computed(() => props.item.augmentSockets?.augments);

/** Encaixe que recebe a próxima runa: o primeiro vazio, ou o primeiro que dá para trocar. */
function firstFree(from = 0): number {
  const list = sockets.value ?? [];
  const order = list.map((_, i) => (from + i) % list.length);
  return (
    order.find((i) => !list[i]) ?? order.find((i) => !list[i]?.socketBound) ?? 0
  );
}

const target = ref(firstFree());
watch(
  () => props.item,
  () => (target.value = firstFree()),
);
const current = computed(() => sockets.value?.[target.value] ?? null);
/** Só as runas simuladas; as que já estavam na peça não custam nada. */
const added = computed(() =>
  (sockets.value ?? []).flatMap((socket) =>
    socket && !socket.existing ? [socket.baseItem] : [],
  ),
);

function socketLabel(augment: EditorItem | null, index: number): string {
  if (augment?.socketBound) {
    return t("sockets.bound", [augment.name]);
  }

  return t("sockets.socket", [index + 1, augment?.name ?? t("sockets.empty")]);
}

function place(augment: EditorItem | null) {
  const index = target.value;

  if (!sockets.value || sockets.value[index]?.socketBound) {
    return;
  }

  useAugment(props.item, augment, index);

  // Com outro encaixe vazio, a próxima escolha já vai para ele.
  if (augment && sockets.value.some((socket) => !socket)) {
    target.value = firstFree(index + 1);
  }
}

type Kind = "Rune" | "SoulCore" | "Idol" | "Other";
type Tier = "Lesser" | "Normal" | "Greater" | "Perfect" | "Other";
const TIERS: Tier[] = ["Lesser", "Normal", "Greater", "Perfect", "Other"];

const groups = computed(() =>
  getCategoryGroups(
    GROUPED_AUGMENTS,
    props.item.category ?? ItemCategory.Unknown,
  ),
);
const byKind = computed<Record<Kind, EditorItem[]>>(() => ({
  Rune: TIERS.flatMap((tier) => groups.value.Rune[tier]),
  SoulCore: [...groups.value.SoulCore.Normal, ...groups.value.SoulCore.Special],
  Idol: groups.value.Idol,
  Other: [...groups.value.Other, ...groups.value.Legacy],
}));
const kind = ref<Kind>("Rune");
const tier = ref<Tier>("Greater");
const kindTabs = computed(() =>
  (Object.keys(byKind.value) as Kind[])
    .filter((key) => byKind.value[key].length)
    .map((value) => ({ value, label: t(`sockets.kinds.${value}`) })),
);
const tierTabs = computed(() =>
  TIERS.filter((tier) => groups.value.Rune[tier].length).map((value) => ({
    value,
    label: t(`sockets.tiers.${value}`),
  })),
);

const rows = computed(() => {
  const rate = ninja.xchgRate.value;
  const rates: Record<string, number> =
    rate && ninja.xchgRateCurrency.value?.id !== "chaos"
      ? { exalted: rate }
      : {};
  const list =
    kind.value === "Rune"
      ? groups.value.Rune[tier.value]
      : byKind.value[kind.value];
  return list.map((augment) => {
    const lines = augmentLines(augment);
    // Linha a linha: numa runa com perda e ganho, só o ganho conta para a build.
    const reasons = dedupeReasons(
      lines.flatMap((line) => reasonsFor(line.text, line.refs)),
    );
    const divines = ninja.findPriceByQuery({
      ns: "ITEM",
      name: augment.refName,
    })?.primaryValue;
    return {
      augment,
      effect: lines.map((line) => line.text).join("\n"),
      reasons,
      fit: fitWeight(reasons),
      divines,
      price: divines
        ? formatUniquePrice(divines, rates, t, locale.value)
        : undefined,
    };
  });
});
const { sort, sorted, sortBy } = useSort(
  rows,
  {
    fit: { value: (row) => row.fit, first: "desc" },
    price: { value: (row) => row.divines },
    name: { value: (row) => row.augment.name },
  },
  // Sem build todos empatam e vale a ordem original.
  { key: "fit", direction: "desc" },
);

/**
 * Runas usadas sempre: o EE2 as põe sozinho nos itens checados com todos os
 * encaixes vazios.
 */
const config = computed(() => AppConfig<PriceCheckWidget>("price-check")!);
const scopes = computed(() => {
  const category = props.item.category ?? ItemCategory.Unknown;
  const out = [{ value: category as string, label: className(category) }];

  if (category === ItemCategory.Wand || category === ItemCategory.Staff) {
    out.push({ value: "casterWeapon", label: t("sockets.scope.caster") });
  }

  if (MARTIAL_WEAPON.has(category)) {
    out.push({ value: "martialWeapon", label: t("sockets.scope.martial") });
  }

  if (ARMOUR.has(category)) {
    out.push({ value: "armour", label: t("sockets.scope.armour") });
  }

  out.push({ value: "all", label: t("sockets.scope.all") });
  return out;
});
const scope = ref<string>(props.item.category ?? ItemCategory.Unknown);
watch(
  () => props.item.category,
  (category) => (scope.value = category ?? ItemCategory.Unknown),
);
const names = computed(() =>
  (sockets.value ?? []).map((socket) => socket?.refName ?? null),
);
const stored = computed(() => config.value.savedAugments[scope.value] ?? []);
const hasSaved = computed(() => stored.value.length > 0);
const saved = computed(
  () =>
    hasSaved.value &&
    JSON.stringify(stored.value) === JSON.stringify(names.value),
);

function save() {
  config.value.savedAugments[scope.value] = names.value;
  saveConfig();
}

function forget() {
  config.value.savedAugments[scope.value] = [];
  saveConfig();
}
</script>

<style scoped>
.ext-sockets {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-3);
  width: 30rem;
  padding: var(--ext-space-3);
  font-size: var(--ext-text-md);
}
.ext-sockets__title {
  margin: 0 0 var(--ext-space-1);
  color: var(--ext-gold);
  font-family: var(--ext-font-display);
  font-size: var(--ext-text-lg);
  font-weight: normal;
}
.ext-sockets__row,
.ext-sockets__foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2);
}
.ext-sockets__current {
  display: flex;
  flex: 1;
  align-items: center;
  gap: var(--ext-space-1);
  min-width: 0;
}
.ext-sockets__cost {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-1);
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-sockets__filters {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-2);
}
.ext-sockets__list {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-1);
  max-height: 20rem;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
}
.ext-sockets__option {
  display: flex;
  align-items: flex-start;
  gap: var(--ext-space-2);
  width: 100%;
  padding: var(--ext-space-2) var(--ext-space-2);
  border-radius: var(--ext-radius);
  text-align: left;
}
.ext-sockets__option:hover {
  background: var(--ext-hover);
}
.ext-sockets__option[aria-pressed="true"] {
  background: var(--ext-selected);
}
.ext-sockets__text {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  line-height: 1.25;
}
.ext-sockets__effect {
  color: var(--ext-rarity-magic);
  white-space: pre-line;
}
.ext-sockets__name {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-sockets__fit {
  align-self: flex-start;
  margin-top: var(--ext-space-1);
  white-space: normal;
}
.ext-sockets__price {
  min-width: 3.5rem;
  color: var(--ext-gold);
  font-size: var(--ext-text-sm);
  text-align: right;
  white-space: nowrap;
}
.ext-sockets__foot {
  margin-top: var(--ext-space-3);
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
</style>
