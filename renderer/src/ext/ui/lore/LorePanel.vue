<template>
  <ExtWidgetLayout class="ext-theme ext-lore">
    <template #header>
      <ExtBanner
        art="lore"
        :title="t('lore.name')"
        :intro="poe1 ? t('lore.poe1.hint') : limitHint"
      />
    </template>

    <template v-if="!error && lore && campaign && act" #toolbar>
      <div class="ext-lore__bar">
        <ExtTabs
          :model-value="poe1 ? POE1 : act.act"
          :tabs="actTabs"
          nav
          :label="t('lore.name')"
          @update:model-value="picked = $event"
        />
        <ExtTabs
          v-model="state.depth"
          class="ext-lore__depth"
          :tabs="depths"
          :label="t('lore.depth.label')"
        />
      </div>
    </template>

    <ExtNote v-if="error" tone="bad">
      {{ t("reference.load_error", [error]) }}
    </ExtNote>
    <ExtNote
      v-else-if="!lore || !campaign || !act"
      :text="t('reference.loading')"
    />
    <template v-else>
      <Poe1Overview v-if="poe1" :full="full" />
      <ExtEmptyState
        v-else-if="!act.open"
        scene="lore"
        :headline="t('empty_state.lore_locked_headline')"
        :title="t('empty_state.lore_locked_title')"
        :description="t('lore.act_locked')"
      >
        <ExtButton
          variant="primary"
          :label="t('lore.already_passed')"
          @click="state.openedThrough = act.act"
        />
      </ExtEmptyState>
      <template v-else>
        <p v-if="act.act === 1" class="ext-lore__intro">
          {{ text(lore.intro) }}
        </p>
        <h3 class="ext-lore__act-title">{{ text(act.title) }}</h3>
        <LoreText :text="text(act.summary)" />
        <LoreText v-if="full && act.details" :text="text(act.details)" />

        <div class="ext-lore__groups">
          <section v-for="group in act.groups" :key="group.kind">
            <h4 class="ext-lore__group">
              {{
                group.kind === "boss" ? t("lore.bosses") : t("lore.characters")
              }}
            </h4>
            <ul
              class="ext-lore__cards"
              :class="{ 'ext-lore__cards--full': full }"
            >
              <li
                v-for="c in group.list"
                :key="c.id"
                :ref="(el) => setCardRef(c.id, el)"
                class="ext-lore__card"
                :class="{ 'ext-lore__card--here': c.here }"
              >
                <LorePortrait
                  :id="c.id"
                  class="ext-lore__portrait"
                  :name="c.shown"
                  :act="c.act"
                  :image="c.image"
                />
                <div class="ext-lore__body">
                  <div class="ext-lore__name-row">
                    <span class="ext-lore__name">{{ c.shown }}</span>
                    <ExtBadge
                      v-if="c.here"
                      tone="gold"
                      icon="pin"
                      :label="t('lore.here')"
                    />
                    <ExtBadge
                      v-if="c.status === 'draft'"
                      tone="warn"
                      :label="t('lore.draft')"
                      :hint="t('lore.draft_note')"
                    />
                    <a
                      class="ext-lore__wiki"
                      :href="c.wiki"
                      target="_blank"
                      rel="noopener"
                      :title="t('lore.wiki')"
                      :aria-label="t('lore.wiki_of', [c.shown])"
                      ><ExtIcon name="external"
                    /></a>
                  </div>
                  <span v-if="c.english" class="ext-lore__english">{{
                    c.english
                  }}</span>
                  <span class="ext-lore__role">{{ text(c.role) }}</span>
                  <LoreText :text="text(c.summary)" />
                  <LoreText v-if="full && c.details" :text="text(c.details)" />
                  <span
                    v-if="c.areaName && !c.here"
                    class="ext-line ext-lore__area"
                  >
                    <ExtIcon name="pin" />
                    {{ c.areaName }}
                  </span>
                </div>
              </li>
            </ul>
          </section>

          <section v-if="act.places.length">
            <h4 class="ext-lore__group">{{ t("lore.places") }}</h4>
            <ul
              class="ext-lore__cards ext-lore__cards--places"
              :class="{ 'ext-lore__cards--full': full }"
            >
              <li
                v-for="place in act.places"
                :key="place.area"
                class="ext-lore__card ext-lore__place"
                :class="{ 'ext-lore__card--here': place.here }"
              >
                <div class="ext-lore__name-row">
                  <span class="ext-lore__name">{{ place.name }}</span>
                  <span v-if="place.english" class="ext-lore__english">{{
                    place.english
                  }}</span>
                  <ExtBadge
                    v-if="place.here"
                    tone="gold"
                    icon="pin"
                    :label="t('lore.you_are_here')"
                  />
                </div>
                <LoreText
                  :text="
                    full ? text(place.text) : text(place.summary ?? place.text)
                  "
                />
              </li>
            </ul>
          </section>
        </div>
        <!-- Quem falta vira uma linha só, sem cartão vazio. -->
        <p v-if="act.locked" class="ext-lore__left">
          <ExtIcon name="lock" />
          <span>{{
            act.nextArea
              ? t("lore.left_area", [act.locked, act.nextArea])
              : t("lore.left", [act.locked])
          }}</span>
          <button
            type="button"
            class="ext-link"
            @click="state.openedThrough = act.act"
          >
            {{ t("lore.already_passed") }}
          </button>
        </p>
      </template>

      <ExtNote class="ext-lore__credit" :text="t('lore.credit')" />
    </template>

    <template v-if="!error && lore && campaign && act" #footer>
      <ExtSwitch v-if="!poe1" v-model="state.spoilers">{{
        t("lore.spoilers")
      }}</ExtSwitch>
      <ContextualAi topic="lore" :context="aiContext" />
    </template>
  </ExtWidgetLayout>
</template>

<script lang="ts">
import {
  computed,
  defineComponent,
  nextTick,
  ref,
  watch,
  type ComponentPublicInstance,
} from "vue";
import { AppConfig } from "@/web/Config";
import type { CampaignData } from "../../core/reference/areas";
import type { SightsByArea } from "../../core/reference/area-sights";
import type { LoreData } from "../../core/lore/lore";
import type { LocalizedText } from "../../core/waystone/types";
import {
  ALL_PROGRESS,
  furtherProgress,
  isActOpen,
  isCharacterOpen,
  NO_PROGRESS,
  progressAt,
  progressForLevel,
  progressThroughAct,
  type LoreProgress,
} from "../../core/lore/unlock";
import {
  loadAreaSights,
  loadCampaign,
  loadLore,
} from "../../adapters/ext-data/load-crafting-data";
import { selectedBuild } from "../build-checker/selected-build";
import { gameLocale } from "../game-names";
import { localize, useExtI18n } from "../i18n";
import {
  campaignLive as live,
  loadCampaignHistory,
} from "../reference/campaign-live";
import LorePortrait from "./LorePortrait.vue";
import LoreText from "./LoreText.vue";
import Poe1Overview from "./Poe1Overview.vue";
import ContextualAi from "../ai/ContextualAi.vue";
import {
  ExtBadge,
  ExtBanner,
  ExtButton,
  ExtEmptyState,
  ExtIcon,
  ExtNote,
  ExtSwitch,
  ExtTabs,
  ExtWidgetLayout,
} from "../components";
import { loreState as state } from "./lore-store";

/** Valor da aba do primeiro jogo; os atos usam o próprio número. */
const POE1 = 0;

/** A história da campanha, um ato por vez, aberta até onde o personagem chegou. */
export default defineComponent({
  name: "ExtLorePanel",
  components: {
    ExtWidgetLayout,
    ExtIcon,
    ContextualAi,
    ExtBadge,
    ExtBanner,
    ExtButton,
    ExtEmptyState,
    ExtNote,
    ExtSwitch,
    ExtTabs,
    LorePortrait,
    LoreText,
    Poe1Overview,
  },
  setup() {
    const { t, locale } = useExtI18n();
    const lore = ref<LoreData | null>(null);
    const campaign = ref<CampaignData | null>(null);
    const areaNames = ref<SightsByArea>(new Map());
    const error = ref<string | null>(null);

    if (!live.seen && !live.areaId) loadCampaignHistory();
    Promise.all([loadLore(), loadCampaign()])
      .then(([l, c]) => {
        if (l.isErr()) error.value = l.error;
        else if (c.isErr()) error.value = c.error;
        else {
          lore.value = l.value;
          campaign.value = c.value;
        }
      })
      .catch((e: unknown) => (error.value = String(e)));
    // Só os nomes traduzidos das áreas: sem eles fica o nome em inglês.
    loadAreaSights()
      .then((r) => {
        if (r.isOk()) areaNames.value = r.value;
      })
      .catch(() => undefined);

    const text = (v: LocalizedText) => localize(v, locale.value);
    const areas = computed(() => campaign.value?.areas ?? []);

    /** Nome da área no idioma da tela; o inglês vem junto quando muda. */
    function areaName(id: string, fallback: string) {
      const names = areaNames.value.get(id)?.name;
      const name = names ? text(names) : fallback;
      return { name, english: name === fallback ? "" : fallback };
    }
    function areaLabel(id: string, fallback: string): string {
      const { name, english } = areaName(id, fallback);
      return english ? `${name} (${english})` : name;
    }

    /** A área mais adiantada que o log viu para este personagem (ou a atual, se for mais longe). */
    const logProgress = computed((): LoreProgress =>
      furtherProgress(
        progressAt(
          areas.value,
          live.furthest[live.charName] ?? live.furthest[""],
        ),
        progressAt(areas.value, live.areaId),
      ),
    );
    const fallbackLevel = computed(
      () => live.charLevel || selectedBuild.value?.character.level || 0,
    );
    const levelProgress = computed((): LoreProgress =>
      logProgress.value.index >= 0
        ? NO_PROGRESS
        : progressForLevel(areas.value, fallbackLevel.value),
    );
    const effectiveProgress = computed((): LoreProgress =>
      furtherProgress(logProgress.value, levelProgress.value),
    );
    const progress = computed((): LoreProgress => {
      if (state.spoilers) return ALL_PROGRESS;
      return state.openedThrough
        ? furtherProgress(
            effectiveProgress.value,
            progressThroughAct(areas.value, state.openedThrough),
          )
        : effectiveProgress.value;
    });

    const limitHint = computed(() => {
      if (state.spoilers) return t("lore.hint_spoilers");
      if (logProgress.value.index >= 0 || state.openedThrough) {
        const reached = areas.value[progress.value.index];
        if (reached)
          return t("lore.hint_reached", [areaLabel(reached.id, reached.name)]);
      }
      if (levelProgress.value.index >= 0) {
        return t("lore.hint_by_level", {
          level: fallbackLevel.value,
          act: levelProgress.value.act,
        });
      }
      return AppConfig().readClientLog
        ? t("lore.hint_waiting")
        : t("lore.hint_log_off");
    });

    const hereIndex = computed(() =>
      live.areaId ? progressAt(areas.value, live.areaId).index : -1,
    );

    const acts = computed(() => {
      if (!lore.value || !campaign.value) return [];
      const p = progress.value;
      const portuguese = gameLocale() === "pt";
      return lore.value.acts.map((act) => {
        const characters = lore
          .value!.characters.filter((c) => c.act === act.act)
          .map((c) => {
            const index = c.area
              ? areas.value.findIndex((a) => a.id === c.area)
              : -1;
            const area = areas.value[index];
            return {
              ...c,
              shown: (portuguese && c.namePt) || c.name,
              english: portuguese && c.namePt ? c.name : "",
              open: isCharacterOpen(areas.value, c, p),
              index,
              areaName: area ? areaLabel(area.id, area.name) : "",
              here: index >= 0 && index === hereIndex.value,
            };
          });
        const met = characters.filter((c) => c.open);
        const unmet = characters
          .filter((c) => !c.open)
          .sort((a, b) => a.index - b.index);
        const places = lore
          .value!.places.filter(
            (place) =>
              place.act === act.act && isCharacterOpen(areas.value, place, p),
          )
          .flatMap((place) => {
            const index = areas.value.findIndex((a) => a.id === place.area);
            const area = areas.value[index];
            if (!area) return [];
            return {
              ...place,
              ...areaName(area.id, area.name),
              here: index === hereIndex.value,
            };
          });
        return {
          ...act,
          open: isActOpen(act.act, p),
          places,
          met,
          groups: (["npc", "boss"] as const)
            .map((kind) => ({
              kind,
              list: met.filter((c) => c.kind === kind),
            }))
            .filter((group) => group.list.length),
          locked: unmet.length,
          nextArea: unmet.find((c) => c.areaName)?.areaName ?? "",
        };
      });
    });

    /** Sem escolha, abre no ato em que o personagem está. */
    const picked = ref<number | null>(null);
    const act = computed(() => {
      const wanted = picked.value ?? Math.max(1, effectiveProgress.value.act);
      return acts.value.find((a) => a.act === wanted) ?? acts.value[0];
    });
    const poe1 = computed(() => picked.value === POE1);
    const full = computed(() => state.depth === "full");
    const actTabs = computed(() => [
      {
        value: POE1,
        label: t("lore.poe1.tab"),
        icon: "undo" as const,
        hint: t("lore.poe1.tab_hint"),
      },
      ...acts.value.map((a) => ({
        value: a.act,
        label: t("lore.limit_act", [a.act]),
        icon: a.open ? undefined : ("lock" as const),
        hint: a.open ? text(a.title) : t("lore.act_locked"),
      })),
    ]);
    const depths = computed(() =>
      (["quick", "full"] as const).map((value) => ({
        value,
        label: t(`lore.depth.${value}`),
        icon: value === "quick" ? ("lightning" as const) : ("book" as const),
        hint: t(`lore.depth.${value}_hint`),
      })),
    );

    const aiContext = computed(() => {
      const visible = acts.value.filter((a) => a.open);
      if (!visible.length) return null;
      return {
        unlockedActs: visible.map((a) => ({
          act: a.act,
          title: text(a.title),
          summary: text(a.summary),
          details: a.details && text(a.details),
          places: a.places.map((place) => ({
            name: place.name,
            about: text(place.text),
          })),
          characters: a.met.map((c) => ({
            name: c.shown,
            role: text(c.role),
            summary: text(c.summary),
            details: c.details && text(c.details),
            presentInCurrentArea: c.here,
          })),
        })),
      };
    });

    const cards = new Map<string, Element>();
    function setCardRef(
      id: string,
      el: Element | ComponentPublicInstance | null,
    ) {
      if (el instanceof Element) cards.set(id, el);
      else cards.delete(id);
    }

    /** A campanha agora pede para abrir num personagem: vai ao ato dele e rola até ele. */
    watch(
      () => [state.focus, acts.value.length] as const,
      ([focus]) => {
        const wanted = lore.value?.characters.find((c) => c.id === focus);
        if (!wanted || !acts.value.length) return;
        picked.value = wanted.act;
        nextTick(() => {
          cards.get(focus)?.scrollIntoView({ block: "center" });
          state.focus = "";
        }).catch(() => undefined);
      },
      { immediate: true },
    );

    return {
      t,
      state,
      lore,
      campaign,
      error,
      text,
      limitHint,
      act,
      actTabs,
      POE1,
      poe1,
      full,
      depths,
      picked,
      aiContext,
      setCardRef,
    };
  },
});
</script>

<style scoped>
.ext-lore {
  padding: var(--ext-space-3);
  background: var(--ext-panel-surface);
  font-size: 0.875rem;
  color: var(--ext-ink);
}
.ext-lore__bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2) var(--ext-space-4);
}
.ext-lore__depth {
  margin-left: auto;
}
.ext-lore__closed {
  display: grid;
  justify-items: center;
  gap: var(--ext-space-2);
  padding: var(--ext-space-4) var(--ext-space-3);
  color: var(--ext-muted);
  text-align: center;
}
.ext-lore__closed > i {
  font-size: 1.5rem;
}
.ext-lore__closed p {
  margin: 0;
}
.ext-lore__intro {
  max-width: 66ch;
  line-height: 1.6;
  margin: var(--ext-space-3) 0 0;
  color: var(--ext-muted);
  font-style: italic;
}
.ext-lore :deep(.ext-lore-text) {
  max-width: 66ch;
}
.ext-lore__act-title {
  margin: 0;
  color: var(--ext-gold);
  font: normal var(--ext-text-hero) var(--ext-font-display);
}
.ext-lore__group {
  margin: var(--ext-space-3) 0 var(--ext-space-2);
  color: var(--ext-gold);
  font: normal var(--ext-text-box) var(--ext-font-display);
}
/* Personagens, chefes e lugares em faixas horizontais de largura inteira. */
.ext-lore__groups {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-2);
}
.ext-lore__cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
  gap: var(--ext-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-lore__cards--full {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 28rem), 1fr));
}
.ext-lore__cards--places {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 19rem), 1fr));
}
.ext-lore__cards--places.ext-lore__cards--full {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 24rem), 1fr));
}
.ext-lore__card {
  position: relative;
  display: flex;
  gap: var(--ext-space-3);
  padding: var(--ext-pad-row);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-lore__place {
  flex-direction: column;
  gap: var(--ext-space-1);
}
.ext-lore__place .ext-lore__name-row {
  padding-right: 0;
}
.ext-lore__place :deep(.ext-lore-text) {
  margin-top: 0;
}
.ext-lore__card--here {
  border-color: var(--ext-gold);
  background: var(--ext-hover);
}
.ext-lore__portrait {
  flex: none;
  width: 6rem;
}
.ext-lore__body {
  flex: 1;
  min-width: 0;
}
.ext-lore__name-row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 var(--ext-space-2);
  padding-right: 1.5rem;
}
.ext-lore__name {
  font-family: var(--ext-font-display);
  font-size: 1.125rem;
}
.ext-lore__wiki {
  position: absolute;
  top: var(--ext-space-1);
  right: var(--ext-space-1);
  padding: var(--ext-space-1);
  color: var(--ext-muted);
  font-size: 0.75rem;
}
.ext-lore__wiki:hover {
  color: var(--ext-gold);
}
.ext-lore__english {
  display: block;
  color: var(--ext-muted);
  font-size: 0.75rem;
}
.ext-lore__role {
  display: block;
  color: var(--ext-gold);
  font-size: 0.8125rem;
}
.ext-lore__area {
  margin-top: var(--ext-space-1);
  color: var(--ext-muted);
  font-size: 0.75rem;
}
.ext-lore__area i {
  margin-right: var(--ext-space-1);
}
.ext-lore__left {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--ext-space-1) var(--ext-space-2);
  margin: var(--ext-space-3) 0 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-lore__credit {
  margin-top: var(--ext-space-3);
}
</style>
