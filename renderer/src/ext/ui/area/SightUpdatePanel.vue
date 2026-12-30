<template>
  <div class="ext-update">
    <AppButton
      small
      icon="globe"
      :label="t('sight_update.ask')"
      :hint="t(enabled ? 'sight_update.ask_hint' : 'sight_update.ai_off')"
      :loading="busy"
      :disabled="!enabled"
      @click="ask"
    />
    <p v-if="busy" role="status">{{ t("sight_update.asking") }}</p>
    <p v-else-if="error" class="ext-update__error" role="status">{{ error }}</p>

    <template v-else-if="found">
      <p v-if="!found.changes.length" role="status">
        {{ t("sight_update.none", [found.patch || "?"]) }}
      </p>
      <template v-else>
        <p>{{ t("sight_update.found", [found.patch || "?"]) }}</p>
        <ul>
          <li v-for="(change, i) in found.changes" :key="i">
            <template v-if="change.op === 'add'">
              <img
                :src="sightIcon(change.sight.kind)"
                alt=""
                width="24"
                height="24"
              />
              {{
                t("sight_update.add", [
                  gameName(change.sight.name),
                  areaName(change.area),
                ])
              }}
            </template>
            <template v-else>
              <AppIcon name="minus" />
              {{
                t("sight_update.remove", [
                  gameName(change.name),
                  areaName(change.area),
                ])
              }}
            </template>
          </li>
        </ul>
        <div class="ext-update__row">
          <AppButton
            small
            icon="check"
            :label="t('sight_update.apply')"
            @click="apply"
          />
          <AppButton
            small
            variant="ghost"
            :label="t('sight_update.discard')"
            @click="found = undefined"
          />
        </div>
      </template>
      <p class="ext-update__sources">
        {{ t("sight_update.sources") }}
        <a
          v-for="url in found.sources"
          :key="url"
          :href="url"
          target="_blank"
          rel="noopener noreferrer"
          >{{ hostOf(url) }}</a
        >
      </p>
    </template>

    <p v-else-if="saved" class="ext-update__row">
      {{ t("sight_update.saved", [when(saved.at), saved.patch || "?"]) }}
      <AppButton
        small
        variant="ghost"
        icon="undo"
        :label="t('sight_update.undo')"
        @click="saveSightUpdate(act)"
      />
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { getSavedConfig } from "../../adapters/ee2/config";
import { getAddonSettings } from "../../adapters/ee2-config/addon-settings";
import { runAi } from "../../adapters/host/ai-client";
import {
  readSightUpdate,
  sightUpdatePrompt,
  type SightUpdate,
  type UpdateArea,
} from "../../core/reference/sight-updates";
import { aiErrorMessage } from "../ai/ai-feedback";
import { AppButton, AppIcon } from "../components";
import { gameName } from "../game-names";
import { intlLocale, useExtI18n } from "../i18n";
import { sightIcon } from "./sight-chips";
import { areaSights, saveSightUpdate, sightUpdates } from "./sights-store";

/** Pede à IA para conferir na web o que mudou num ato; só entra na lista o que o jogador aceitar. */
const props = defineProps<{ act: number; areas: UpdateArea[] }>();
const { t, locale } = useExtI18n();

const enabled = computed(() => getAddonSettings(getSavedConfig()).ai.enabled);
const busy = ref(false);
const error = ref("");
const found = ref<SightUpdate>();
const saved = computed(() => sightUpdates.value[String(props.act)]);

async function ask() {
  if (busy.value) {
    return;
  }

  busy.value = true;
  error.value = "";
  found.value = undefined;

  try {
    const areas = props.areas;
    const response = await runAi(sightUpdatePrompt(props.act, areas), {
      research: true,
    });

    if (response.isErr()) {
      error.value = aiErrorMessage(response.error, t);
      return;
    }

    const update = readSightUpdate(
      response.value,
      areas,
      new Date().toISOString(),
    );

    if (typeof update === "string") {
      error.value = t(`sight_update.${update}`);
    } else {
      found.value = update;
    }
  } finally {
    busy.value = false;
  }
}

function apply() {
  if (!found.value) {
    return;
  }

  // O que já tinha sido aceito continua: a IA conferiu a lista com ele dentro.
  const before = saved.value?.changes ?? [];
  saveSightUpdate(props.act, {
    ...found.value,
    changes: [...before, ...found.value.changes],
  });
  found.value = undefined;
}

function areaName(id: string): string {
  const name = areaSights.value.get(id)?.name;
  return name ? gameName(name) : id;
}

const hostOf = (url: string) => new URL(url).hostname.replace(/^www\./, "");
const when = (date: string) =>
  new Intl.DateTimeFormat(intlLocale(locale.value), {
    dateStyle: "short",
  }).format(new Date(date));
</script>

<style scoped>
.ext-update {
  display: grid;
  justify-items: start;
  gap: var(--ext-space-1);
  margin: var(--ext-space-2) 0;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-update ul {
  display: grid;
  gap: var(--ext-space-1);
  color: var(--ext-ink);
}
.ext-update li,
.ext-update__row {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
}
.ext-update li i {
  width: 1.5rem;
  text-align: center;
}
.ext-update__error {
  color: var(--ext-verdict-caution);
}
.ext-update__sources a {
  margin-left: var(--ext-space-2);
  color: var(--ext-gold);
  text-decoration: underline;
}
</style>
