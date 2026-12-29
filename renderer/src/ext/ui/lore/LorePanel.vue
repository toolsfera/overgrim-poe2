<template>
  <ExtWidgetLayout class="ext-theme ext-lore">
    <template #header>
      <ExtBanner
        art="lore"
        :title="t('lore.name')"
        :intro="poe1 ? t('lore.poe1.hint') : limitHint"
      >
        <template #actions>
          <ExtTabs
            v-model="state.depth"
            :tabs="depths"
            :label="t('lore.depth.label')"
          />
        </template>
      </ExtBanner>
    </template>

    <template v-if="!error && lore && campaign && act" #toolbar>
      <ExtStages
        :model-value="poe1 ? POE1 : act.act"
        :stages="stages"
        :label="t('lore.name')"
        @update:model-value="pickAct"
      />
    </template>

    <ExtNote v-if="error" tone="bad">
      {{ t("reference.load_error", [error]) }}
    </ExtNote>
    <ExtNote
      v-else-if="!lore || !campaign || !act"
      :text="t('reference.loading')"
    />
    <template v-else>
      <LogOff v-if="!poe1 && !state.spoilers" gain="lore" />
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
          @click="gate.ask(act.act)"
        />
      </ExtEmptyState>
      <template v-else>
        <ExtNow
          :eyebrow="t(hereNow ? 'lore.you_are_here' : 'lore.in_short')"
          :title="text(act.title)"
        >
          <p v-if="act.act === 1" class="ext-lore__intro">
            {{ text(lore.intro) }}
          </p>
          <!-- Lado a lado quando cabe: o resumo de um lado, a história inteira do outro. -->
          <div class="ext-lore__summary">
            <LoreText class="ext-lore__lead" :text="text(act.summary)" />
            <LoreText v-if="full && act.details" :text="text(act.details)" />
          </div>
          <template v-if="hereNow" #side>
            <div class="ext-lore__here">
              <LorePortrait
                :id="hereNow.id"
                class="ext-lore__portrait"
                :name="hereNow.shown"
                :image="hereNow.image"
              />
              <div>
                <small>{{ t("lore.here") }}</small>
                <strong>{{ hereNow.shown }}</strong>
                <span>{{ text(hereNow.role) }}</span>
              </div>
            </div>
          </template>
        </ExtNow>

        <section
          v-for="group in act.groups"
          :key="group.kind"
          class="ext-lore__group"
        >
          <h3>
            {{
              group.kind === "boss" ? t("lore.bosses") : t("lore.characters")
            }}
            <small>{{ t("lore.in_act", [group.list.length]) }}</small>
          </h3>
          <ul class="ext-lore__cards" :data-full="full || undefined">
            <li
              v-for="c in group.list"
              :key="c.id"
              :ref="(el) => setCardRef(c.id, el)"
              class="ext-lore__card"
              :data-here="c.here || undefined"
            >
              <LorePortrait
                :id="c.id"
                class="ext-lore__portrait"
                :name="c.shown"
                :image="c.image"
              />
              <div class="ext-lore__body">
                <h4>
                  {{ c.shown }}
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
                </h4>
                <p class="ext-lore__role">
                  {{ text(c.role) }}
                  <small v-if="c.english">{{ c.english }}</small>
                </p>
                <LoreText :text="text(c.summary)" />
                <LoreText v-if="full && c.details" :text="text(c.details)" />
                <footer>
                  <small v-if="c.areaName">
                    <ExtIcon name="pin" /> {{ c.areaName }}
                  </small>
                  <a
                    :href="c.wiki"
                    target="_blank"
                    rel="noopener"
                    :title="t('lore.wiki')"
                    :aria-label="t('lore.wiki_of', [c.shown])"
                    >Wiki <ExtIcon name="external"
                  /></a>
                </footer>
              </div>
            </li>
          </ul>
        </section>

        <section v-if="act.places.length" class="ext-lore__group">
          <h3>
            {{ t("lore.places") }}
            <small>{{ t("lore.in_act", [act.places.length]) }}</small>
          </h3>
          <ul class="ext-lore__cards" :data-full="full || undefined">
            <li
              v-for="place in act.places"
              :key="place.area"
              class="ext-lore__card ext-lore__body"
              :data-here="place.here || undefined"
            >
              <h4>
                {{ place.name }}
                <ExtBadge
                  v-if="place.here"
                  tone="gold"
                  icon="pin"
                  :label="t('lore.you_are_here')"
                />
              </h4>
              <small v-if="place.english">{{ place.english }}</small>
              <LoreText
                :text="
                  full ? text(place.text) : text(place.summary ?? place.text)
                "
              />
            </li>
          </ul>
        </section>
        <!-- Quem falta vira uma linha só, sem cartão vazio. -->
        <p v-if="act.locked" class="ext-lore__left">
          <ExtIcon name="lock" />
          <span>{{
            act.nextArea
              ? t("lore.left_area", [act.locked, act.nextArea])
              : t("lore.left", [act.locked])
          }}</span>
          <button type="button" class="ext-link" @click="gate.ask(act.act)">
            {{ t("lore.already_passed") }}
          </button>
        </p>
      </template>

      <ExtNote :text="t('lore.credit')" />
    </template>

    <template v-if="!error && lore && campaign && act" #footer>
      <ExtSwitch
        v-if="!poe1"
        :model-value="state.spoilers"
        @update:model-value="showAll($event)"
        >{{ t("lore.spoilers") }}</ExtSwitch
      >
      <ContextualAi topic="lore" :context="aiContext" />
    </template>
    <SpoilerDialog
      v-if="asking"
      :scope="asking.scope"
      @close="gate.cancel()"
      @confirm="gate.confirm()"
    />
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
import { intlLocale, localize, useExtI18n } from "../i18n";
import { logOn } from "../missing/game-log";
import LogOff from "../missing/LogOff.vue";
import {
  campaignLive as live,
  loadCampaignHistory,
} from "../reference/campaign-live";
import LorePortrait from "./LorePortrait.vue";
import LoreText from "./LoreText.vue";
import Poe1Overview from "./Poe1Overview.vue";
import SpoilerDialog from "./SpoilerDialog.vue";
import ContextualAi from "../ai/ContextualAi.vue";
import {
  ExtBadge,
  ExtBanner,
  ExtButton,
  ExtEmptyState,
  ExtIcon,
  ExtNote,
  ExtNow,
  ExtStages,
  ExtSwitch,
  ExtTabs,
  ExtWidgetLayout,
} from "../components";
import { loreState as state } from "./lore-store";
import { useSpoilerGate } from "./spoiler-gate";

/** Valor da aba do primeiro jogo; os atos usam o próprio número. */
const POE1 = 0;

/** A história da campanha, um ato por vez, aberta até onde o personagem chegou. */
export default defineComponent({
  name: "ExtLorePanel",
  components: {
    LogOff,
    ExtWidgetLayout,
    ExtIcon,
    ContextualAi,
    ExtBadge,
    ExtBanner,
    ExtButton,
    ExtEmptyState,
    ExtNote,
    ExtNow,
    ExtStages,
    ExtSwitch,
    ExtTabs,
    LorePortrait,
    LoreText,
    Poe1Overview,
    SpoilerDialog,
  },
  setup() {
    const { t, locale } = useExtI18n();
    const gate = useSpoilerGate();
    const { openedThrough } = gate;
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
      return openedThrough.value
        ? furtherProgress(
            effectiveProgress.value,
            progressThroughAct(areas.value, openedThrough.value),
          )
        : effectiveProgress.value;
    });

    const when = (at: string) =>
      new Intl.DateTimeFormat(intlLocale(locale.value), {
        dateStyle: "short",
        timeStyle: "short",
      }).format(new Date(at));
    const limitHint = computed(() => {
      if (state.spoilers) {
        const consent = gate.consentOf("all");
        return [
          t("lore.hint_spoilers"),
          consent && t("lore.spoiler.confirmed", [when(consent.at)]),
        ]
          .filter(Boolean)
          .join(" ");
      }
      if (logProgress.value.index >= 0 || openedThrough.value) {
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
      return logOn.value ? t("lore.hint_waiting") : t("lore.hint_log_off");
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
    /** O primeiro jogo é contado até o final: também é spoiler. */
    function pickAct(wanted: number) {
      if (wanted === POE1) gate.ask("poe1", () => (picked.value = POE1));
      else picked.value = wanted;
    }
    function showAll(on: boolean) {
      if (on) gate.ask("all", () => (state.spoilers = true));
      else state.spoilers = false;
    }
    /** Quem se enfrenta ou encontra na área em que o personagem está. */
    const hereNow = computed(() => act.value?.met.find((c) => c.here));
    const poe1 = computed(() => picked.value === POE1);
    const full = computed(() => state.depth === "full");
    /** Os capítulos. O nome de um ato que ainda não se alcançou também é spoiler. */
    const stages = computed(() => [
      {
        value: POE1,
        label: t("lore.poe1.tab"),
        note: t("lore.poe1.chapter"),
        hint: t("lore.poe1.tab_hint"),
      },
      ...acts.value.map((a) => ({
        value: a.act,
        label: t("lore.limit_act", [a.act]),
        note: a.open ? text(a.title) : t("lore.chapter_locked"),
        icon: a.open ? undefined : ("lock" as const),
        off: !a.open,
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
      hereNow,
      stages,
      POE1,
      poe1,
      full,
      depths,
      gate,
      asking: gate.asking,
      pickAct,
      showAll,
      aiContext,
      setCardRef,
    };
  },
});
</script>

<style scoped>
.ext-lore {
  padding: var(--ext-window-pad);
  background: var(--ext-panel-surface);
  font-size: 0.875rem;
  color: var(--ext-ink);
}
.ext-lore__intro {
  color: var(--ext-muted);
  font-style: italic;
}
.ext-lore :deep(.ext-lore-text) {
  max-width: 80rem;
}
.ext-lore__summary {
  display: grid;
  gap: var(--ext-space-2) calc(2 * var(--ext-space-5));
  width: 100%;
}
@container (min-width: 64rem) {
  .ext-lore__summary:has(> :nth-child(2)) {
    grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
  }
}
.ext-lore small {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-lore__lead {
  font-size: var(--ext-text-box);
}
.ext-lore__here {
  display: flex;
  gap: var(--ext-space-4);
  max-width: 26rem;
}
.ext-lore__here > div {
  display: grid;
  align-content: center;
  gap: var(--ext-space-1);
}
.ext-lore__here strong {
  color: var(--ext-ink);
  font: normal var(--ext-text-title) / 1.3 var(--ext-font-display);
}
.ext-lore__here small::first-letter {
  text-transform: uppercase;
}
.ext-lore__here .ext-lore__portrait {
  width: 7rem;
}
.ext-lore__group {
  display: grid;
  gap: var(--ext-space-3);
  margin-top: var(--ext-space-3);
}
.ext-lore__group > h3 {
  display: flex;
  align-items: baseline;
  gap: var(--ext-space-3);
  margin: 0;
  color: var(--ext-gold);
  font: normal var(--ext-text-hero) / 1.2 var(--ext-font-display);
}
.ext-lore__group > h3 small {
  font-family: var(--ext-font-body);
}
.ext-lore__cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 28rem), 1fr));
  gap: var(--ext-space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}
/* Texto comprido pede linha comprida: menos cartões por fileira. */
.ext-lore__cards[data-full] {
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 38rem), 1fr));
}
.ext-lore__card {
  display: flex;
  gap: var(--ext-space-4);
  padding: var(--ext-space-4);
  border: 1px solid transparent;
  border-radius: var(--ext-radius);
  background: var(--ext-surface);
}
.ext-lore__card[data-here] {
  border-color: var(--ext-gold);
}
.ext-lore__portrait {
  flex: none;
  align-self: start;
  width: 8rem;
}
.ext-lore__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--ext-space-1);
  min-width: 0;
}
.ext-lore__body h4 {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-1) var(--ext-space-3);
  margin: 0;
  color: var(--ext-ink);
  font: normal var(--ext-text-title) / 1.25 var(--ext-font-display);
}
.ext-lore__role {
  margin: 0;
  color: var(--ext-gold);
  font-size: var(--ext-text-md);
}
.ext-lore__role small {
  margin-inline-start: var(--ext-space-2);
}
/* Onde se encontra e a wiki ficam no pé, na mesma altura em todos da fileira. */
.ext-lore__body > footer {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--ext-space-3);
  margin-top: auto;
  padding-top: var(--ext-space-2);
}
.ext-lore__body > footer a {
  margin-inline-start: auto;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
  white-space: nowrap;
}
.ext-lore__body > footer a:hover {
  color: var(--ext-gold);
}
@container (max-width: 34rem) {
  .ext-lore__portrait {
    width: 5.5rem;
  }
}
.ext-lore__left {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--ext-space-1) var(--ext-space-2);
  margin: 0;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
</style>
