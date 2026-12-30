<template>
  <section class="ext-theme ext-float">
    <header>
      <h2>{{ t("floating.rolls.title") }}</h2>
      <strong v-if="inSession" class="ext-rolls__on">
        <AppIcon name="dot" />
        {{ t("floating.rolls.recording") }}
      </strong>
    </header>

    <!-- Recurso experimental do EE2: desligado, a janela não grava nada. -->
    <template v-if="!enabled">
      <p class="ext-float__muted">{{ t("floating.rolls.intro") }}</p>
      <AppButton
        icon="power"
        :label="t('floating.rolls.enable')"
        @click="emit('enable')"
      />
    </template>
    <template v-else>
      <p v-if="!inSession" class="ext-float__muted">
        {{ t("floating.rolls.intro") }}
      </p>
      <AppHotkeyLink :hotkey="hotkey" widget-type="library" />
      <AppCallout
        v-if="!hotkey"
        tone="warn"
        :text="t('floating.rolls.no_key')"
      />

      <AppField v-if="!inSession" :label="t('floating.rolls.name')">
        <AppInput
          :model-value="name"
          @update:model-value="emit('update:name', $event)"
        />
      </AppField>
      <p v-else>
        {{ t("floating.rolls.how", { key: hotkey ?? "?", name }) }}
      </p>
      <AppButton
        :icon="inSession ? 'stop' : 'play'"
        :variant="inSession ? 'danger' : 'default'"
        :disabled="!inSession && (!hotkey || !name.trim())"
        :label="t(inSession ? 'floating.rolls.stop' : 'floating.rolls.start')"
        @click="emit(inSession ? 'stop' : 'start')"
      />

      <template v-if="rolls">
        <p class="ext-rolls__count">
          <strong>{{ rolls }}</strong>
          {{ t("floating.rolls.count", rolls) }}
        </p>
        <!-- Quantas vezes cada mod saiu: é para isso que se conta rolagem. -->
        <ul v-if="tally.length" class="ext-float__list">
          <li v-for="row in tally" :key="row.text" :data-new="row.fresh">
            <span class="ext-float__row">
              <span class="ext-float__name">{{ row.text }}</span>
              <span>{{ row.times }}×</span>
              <small>{{ row.share }}</small>
            </span>
          </li>
        </ul>
        <p v-else class="ext-float__muted">{{ t("floating.rolls.no_mods") }}</p>
      </template>
    </template>
    <AppCallout v-if="error" tone="warn" :text="error" />
  </section>
</template>

<script lang="ts">
export default { name: "ExtRollLogPanel" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import {
  AppButton,
  AppField,
  AppHotkeyLink,
  AppIcon,
  AppInput,
  AppCallout,
} from "../components";
import { intlLocale, useExtI18n } from "../i18n";

/**
 * Contador de rolagens: a cada orbe usada num item, a tecla grava o resultado num arquivo e a
 * janela mostra quantas vezes cada mod apareceu.
 */
const props = defineProps<{
  enabled: boolean;
  inSession: boolean;
  name: string;
  hotkey: string | null;
  rolls: number;
  /** Mod → quantas vezes entrou, do começo da sessão até agora. */
  seen: ReadonlyMap<string, number>;
  /** Os que entraram na última rolagem. */
  last: readonly string[];
  error?: string | null;
}>();
const emit = defineEmits<{
  (event: "enable" | "start" | "stop"): void;
  (event: "update:name", name: string): void;
}>();
const { t, locale } = useExtI18n();
const MAX_ROWS = 12;

const tally = computed(() => {
  const percent = new Intl.NumberFormat(intlLocale(locale.value), {
    style: "percent",
    maximumFractionDigits: 0,
  });
  return [...props.seen]
    .map(([text, times]) => ({
      text,
      times,
      share: percent.format(times / Math.max(1, props.rolls)),
      fresh: props.last.includes(text),
    }))
    .sort(
      (left, right) =>
        Number(right.fresh) - Number(left.fresh) || right.times - left.times,
    )
    .slice(0, MAX_ROWS);
});
</script>

<style src="./floating.css"></style>
<style scoped>
.ext-rolls__on {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-1);
  color: var(--ext-verdict-skip);
  font-size: 0.8125rem;
}
.ext-rolls__on i {
  font-size: 0.5rem;
}
.ext-rolls__count strong {
  color: var(--ext-gold);
  font-size: 1.5rem;
}
.ext-float__list [data-new="true"] .ext-float__name {
  color: var(--ext-gold);
}
</style>
