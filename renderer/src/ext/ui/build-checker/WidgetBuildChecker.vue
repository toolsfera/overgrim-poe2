<template>
  <Widget :config="config" move-handles="corners">
    <AppWindowFrame>
      <AppWidgetLayout class="ext-theme ext-bc">
        <template #header>
          <AppWindowBanner art="build-checker" :title="t('build_checker.name')">
            <!-- Com a build escolhida, o cabeçalho diz qual é; o formulário só abre para trocar. -->
            <p v-if="analysis" class="ext-bc__who">
              <strong>{{ t("build_checker.summary", who) }}</strong>
              <span v-if="analysis.planName">{{
                t("build_checker.guide_name", [analysis.planName])
              }}</span>
              <span v-if="liveNote">{{ liveNote }}</span>
            </p>
            <template #actions>
              <PobActions
                secondary
                :busy="busy"
                :no-open="!analysis || editing"
                @refresh="refreshLists"
              />
              <AppButton
                v-if="analysis"
                icon="tune"
                :aria-expanded="editing"
                :label="t('build_checker.change_build')"
                :data-pending="!hasGuide || undefined"
                :hint="hasGuide ? undefined : t('build_checker.start.no_guide')"
                @click="editing = !editing"
              />
            </template>
          </AppWindowBanner>
        </template>

        <AppLoader v-if="reading" :label="t('build_checker.loading')" />
        <p v-else-if="logOn && !liveChar && !analysis" class="ext-bc__live">
          {{
            liveError
              ? t(`build_checker.live.errors.${liveError}`)
              : t("build_checker.live.waiting")
          }}
        </p>
        <p v-else-if="liveChar && !analysis" class="ext-bc__live">
          {{ t("build_checker.live.character", liveChar) }}
        </p>

        <!-- Ele diz o que falta: só dá para saber depois de ler. -->
        <FollowedGuide v-if="!reading" />
        <BuildStart
          v-if="(!analysis && !reading) || editing"
          v-model="code"
          :busy="busy"
          :guide-site="guideSite"
          :code-error="codeError"
          :pob-files="pobFiles"
          :plan-files="planFiles"
          :pob-file="config.pobFile"
          :plan-file="config.planFile"
          :pob-folder="pobFolder"
          :has-build="!!analysis"
          :has-guide="hasGuide"
          @load="loadCode"
          @choose="choose"
        >
          <template v-if="pastedXml || pastedPlan" #pasted>
            <p class="ext-bc__pasted">
              <span>{{ t("build_checker.pasted_active") }}</span>
              <AppButton
                @click="clearPasted"
                :label="t('build_checker.remove')"
              />
            </p>
          </template>
          <template #extras>
            <AppInsetGroup :title="t('build_checker.worn.title')">
              <p>{{ t("build_checker.worn.how") }}</p>
              <AppHotkeyLink
                :hotkey="wornHotkey"
                widget-type="ext-build-checker"
              />
            </AppInsetGroup>
            <AppInsetGroup :title="t('build_checker.link.title')">
              <p>{{ t("build_checker.link.text") }}</p>
              <div class="ext-bc__actions">
                <AppButton
                  v-if="buildUrl"
                  :href="buildUrl"
                  class="ext-bc__link"
                  :label="t('build_checker.link.open')"
                />
                <AppButton
                  :aria-expanded="editingLink"
                  @click="toggleBuildLink"
                  :label="
                    t(
                      buildUrl
                        ? 'build_checker.link.edit'
                        : 'build_checker.link.add',
                    )
                  "
                />
              </div>
              <form
                v-if="editingLink"
                class="ext-bc__link-form"
                novalidate
                @submit.prevent="saveBuildLink"
              >
                <AppField
                  :label="t('build_checker.link.label')"
                  class="ext-bc__guide-field"
                >
                  <AppInput
                    v-model.trim="linkDraft"
                    type="url"
                    :aria-invalid="linkError || undefined"
                    @input="linkError = false"
                  />
                </AppField>
                <div class="ext-bc__actions">
                  <AppButton
                    type="submit"
                    :label="t('build_checker.link.save')"
                  />
                  <AppButton
                    v-if="buildUrl"
                    @click="removeBuildLink"
                    :label="t('build_checker.remove')"
                  />
                </div>
                <p v-if="linkError" role="alert" class="ext-bc__error">
                  {{ t("build_checker.link.invalid") }}
                </p>
              </form>
            </AppInsetGroup>
            <AppInsetGroup
              v-if="config.pobFile"
              :title="t('build_checker.trash.title')"
            >
              <p>
                {{ t("build_checker.trash.text", { file: config.pobFile }) }}
              </p>
              <AppButton
                v-if="trashAsk !== config.pobFile"
                :disabled="busy"
                icon="trash"
                :label="t('build_checker.trash.tooltip')"
                class="ext-bc__trash"
                @click="trashAsk = config.pobFile"
              />
              <p v-else class="ext-bc__pasted" role="alert">
                <span>{{
                  t("build_checker.trash.confirm", { file: trashAsk })
                }}</span>
                <span class="ext-bc__actions">
                  <AppButton
                    @click="trashPob"
                    :label="t('build_checker.trash.confirm_button')"
                  />
                  <AppButton
                    @click="trashAsk = null"
                    :label="t('build_checker.trash.cancel')"
                  />
                </span>
              </p>
            </AppInsetGroup>
          </template>
        </BuildStart>

        <LogOff gain="checker" @on="refreshLive" />

        <p v-if="slow && !reading" class="ext-bc__muted">
          {{ t("build_checker.loading") }}
        </p>
        <p v-for="(e, i) in errors" :key="i" class="ext-bc__error">{{ e }}</p>
        <!-- Quem é o personagem, antes do que melhorar nele: vale para as três abas. -->
        <div v-if="analysis" class="ext-bc__self">
          <h3 v-if="analysis.defences.length" class="ext-bc__title">
            {{ t("build_checker.defence.title") }}
          </h3>
          <DefenceTiles
            v-if="analysis.defences.length"
            :rows="analysis.defences"
            :level="analysis.character.level"
            :aria-label="t('build_checker.defence.title')"
          />
          <AppCallout
            v-if="mismatchText"
            callout
            tone="warn"
            role="status"
            :text="mismatchText"
          />
          <AppInsetGroup
            v-if="analysis.worn.length + analysis.swaps.length > 0"
            :title="t('build_checker.worn.title')"
          >
            <div class="ext-bc__worn">
              <ul>
                <li v-for="w in analysis.worn" :key="w.item.slot">
                  <span class="ext-bc__muted">{{
                    t(`build_checker.slot.${w.item.slot}`)
                  }}</span>
                  <span>{{ w.label }}</span>
                  <AppButton
                    icon-only
                    small
                    variant="ghost"
                    icon="undo"
                    :label="t('build_checker.worn.undo')"
                    @click="undoWorn(w.item.slot)"
                  />
                </li>
                <li v-for="swap in analysis.swaps" :key="swap.at">
                  <span class="ext-bc__muted">{{
                    t("build_checker.gems.swapped_name")
                  }}</span>
                  <span>{{ swapText(swap) }}</span>
                  <AppButton
                    icon-only
                    small
                    variant="ghost"
                    icon="undo"
                    :label="t('build_checker.gems.swapped_undo')"
                    @click="undoSwap(swap.at)"
                  />
                </li>
              </ul>
            </div>
          </AppInsetGroup>
        </div>
        <h3 v-if="analysis" class="ext-bc__title">
          {{ t("build_checker.improvements") }}
        </h3>
        <BuildCheckerReport v-if="analysis" ref="report" :analysis="analysis" />
        <BuildReportTips
          v-if="analysis"
          :notes="[
            ...(report?.tips ?? []),
            analysis.worn.length ? t('build_checker.worn.estimate') : '',
            analysis.swaps.length ? t('build_checker.gems.swapped_note') : '',
          ]"
        />

        <template v-if="analysis" #footer>
          <div class="ext-bc__tools">
            <AppButton
              v-if="openWidget"
              icon="craft"
              @click="openWidget('ext-upgrade')"
              :label="t('upgrade.name')"
            />
            <ContextualAi topic="build" :context="aiContext" />
          </div>
        </template>
      </AppWidgetLayout>
    </AppWindowFrame>
  </Widget>
</template>

<script lang="ts">
import {
  computed,
  defineComponent,
  inject,
  onBeforeUnmount,
  ref,
  watch,
  type PropType,
} from "vue";
import Widget from "../../adapters/ee2/WidgetFrame";
import type { WidgetManager, WidgetSpec } from "../../adapters/ee2/overlay";
import type { BuildFileEntry, BuildFileKind } from "@ipc/ext/build-files";
import {
  analyzeBuild,
  type AnalysisError,
  type BuildAnalysis,
} from "../../core/build-checker/analyze-build";
import { parseBuildPlan } from "../../core/build-plan/parse-build-plan";
import { POB_SLOT, pobItemText } from "../../core/pob/pob-item-text";
import type { EngineBuild } from "@ipc/ext/pob-engine";
import type { BuildPlan } from "../../core/build-plan/types";
import { decodePobCode } from "../../core/pob/decode-pob-code";
import { detectBuildSource } from "../../core/pob/build-source";
import { downloadBuildCode } from "../../adapters/host/build-link-client";
import { loadBuildCheckerRules } from "../../adapters/ext-data/load-build-checker-rules";
import {
  fetchCurrentCharacter,
  listBuildFiles,
  readBuildFile,
  trashBuildFile,
  type BuildFilesClientError,
} from "../../adapters/host/build-files-client";
import type {
  CurrentCharacter,
  CurrentCharacterResponse,
} from "@ipc/ext/current-character";
import { AppConfig, saveConfig } from "../../adapters/ee2/config";
import { Host } from "../../adapters/ee2/ipc";
import type { EquipmentSlot } from "../../core/build-checker/types";
import { getAddonSettings } from "../../adapters/ee2-config/addon-settings";
import { compareWithLive } from "../../core/build-checker/live-match";
import { campaignLive } from "../reference/campaign-live";
import ContextualAi from "../ai/ContextualAi.vue";
import { useSlowFlag } from "../composables/use-slow-flag";
import { useOpenWidget } from "../composables/use-open-widget";
import PobActions from "./PobActions.vue";
import { pobStatus, refreshPobStatus } from "./pob-app-store";
import { extKey, useExtI18n } from "../i18n";
import { logOn } from "../missing/game-log";
import LogOff from "../missing/LogOff.vue";
import BuildCheckerReport from "./BuildCheckerReport.vue";
import BuildReportTips from "./BuildReportTips.vue";
import BuildStart from "./BuildStart.vue";
import DefenceTiles from "./DefenceTiles.vue";
import FollowedGuide from "./FollowedGuide.vue";
import { buildLinkUrl, type BuildCheckerWidget } from "./widget";
import {
  awaitingBuildFile,
  buildBusy,
  buildPending,
  registerBuildRefresh,
  selectedBuild,
  selectedBuildKey,
  selectedBuildForEngine,
  selectedPlan,
} from "./selected-build";
import type { DoneSwap } from "../../core/build-checker/gem-swaps";
import { localGemName } from "../../adapters/ee2-data/gem-text";
import { doneSwapsOf, undoSwap } from "./gem-swaps-store";
import { undoWorn, wornGearOf } from "./worn-gear-store";
import { offerUndo } from "../toast/toast-store";
import { GEM_STEPS_TYPE } from "./use-pinned-gems";
import { activeDockId, isWidgetDocked } from "../dock/dock-store";
import {
  AppWindowBanner,
  AppButton,
  AppField,
  AppWindowFrame,
  AppHotkeyLink,
  AppInput,
  AppLoader,
  AppCallout,
  AppSelect,
  AppInsetGroup,
  AppWidgetLayout,
} from "../components";

/**
 * Janela do build checker no overlay. O personagem em jogo vem do log do jogo; a build a
 * analisar só vem de um XML do PoB ou de um código colado quando o usuário escolhe (nunca
 * sozinha) e pode ser tirada. O guia, opcional, vem de um `.build.json` da pasta do jogo.
 * As escolhas ficam salvas na config do widget.
 */
export default defineComponent({
  widget: {
    type: "ext-build-checker",
    instances: "multi",
    trNameKey: extKey("build_checker.name"),
  } satisfies WidgetSpec,
  components: {
    LogOff,
    BuildCheckerReport,
    BuildReportTips,
    BuildStart,
    ContextualAi,
    DefenceTiles,
    AppWindowBanner,
    AppButton,
    AppField,
    AppWindowFrame,
    AppHotkeyLink,
    AppInput,
    AppLoader,
    AppCallout,
    AppSelect,
    AppInsetGroup,
    AppWidgetLayout,
    FollowedGuide,
    PobActions,
    Widget,
  },
  props: {
    config: {
      type: Object as PropType<BuildCheckerWidget>,
      required: true,
    },
  },
  setup(props) {
    const wm = inject<WidgetManager>("wm")!;
    const { t } = useExtI18n();
    const openWidget = useOpenWidget();
    const report = ref<InstanceType<typeof BuildCheckerReport> | null>(null);

    if (props.config.wmFlags[0] === "uninitialized") {
      props.config.anchor = { pos: "tl", x: 10, y: 15 };
      props.config.pobFile = null;
      props.config.planFile = null;
      props.config.wmFlags = ["invisible-on-blur"];
      wm.show(props.config.wmId);
    }

    /** Na abertura, antes de saber se há build: nem a tela de quem começa, nem a de quem já tem. */
    const reading = ref(
      Boolean(
        props.config.pobFile || props.config.planFile || props.config.pobLink,
      ),
    );
    let restoring = Boolean(props.config.pobLink);
    watch(reading, (value) => (buildPending.value = value), {
      immediate: true,
      flush: "sync",
    });
    onBeforeUnmount(() => (buildPending.value = false));
    function doneReading() {
      if (!restoring) reading.value = false;
    }

    const pobFiles = ref<BuildFileEntry[]>([]);
    const planFiles = ref<BuildFileEntry[]>([]);
    /** Pasta do PoB que o app leu; com a lista vazia, o aviso diz onde salvar. */
    const pobFolder = ref<string | null>(null);

    // Personagem em jogo: a subida de nível desta sessão, ou a última do log ao abrir.
    const liveFetched = ref<CurrentCharacterResponse | null>(null);
    async function refreshLive() {
      const res = await fetchCurrentCharacter();
      liveFetched.value = res.isOk()
        ? res.value
        : { ok: false, error: "read-failed" };
    }
    const liveChar = computed((): CurrentCharacter | null => {
      if (campaignLive.charLevel > 0)
        return {
          name: campaignLive.charName,
          className: campaignLive.charClass,
          level: campaignLive.charLevel,
        };
      const res = liveFetched.value;
      return res?.ok && res.enabled ? res.character : null;
    });
    const liveError = computed(() => {
      const res = liveFetched.value;
      return res && !res.ok ? res.error : null;
    });
    const mismatchText = computed(() => {
      if (!analysis.value) return "";
      const m = compareWithLive(analysis.value.character, liveChar.value);
      if (!m) return "";
      return m.kind === "other-class"
        ? t("build_checker.live.other_class", {
            buildClass: m.buildClass,
            buildLevel: m.buildLevel,
            ...m.live,
          })
        : t("build_checker.live.level_gap", {
            buildLevel: m.buildLevel,
            ...m.live,
          });
    });
    /** O formulário de escolher a build; fechado quando já há uma. */
    const editing = ref(false);
    const who = computed(() => {
      const character = analysis.value?.character;
      return {
        cls: character?.ascendancy ?? character?.className ?? "?",
        level: character?.level ?? 0,
      };
    });
    /** O nível no jogo, quando já passou do da build importada (o aviso grande só vem depois). */
    const liveNote = computed(() => {
      const level = liveChar.value?.level;
      return level && level !== who.value.level && !mismatchText.value
        ? t("build_checker.live.now_at", { level })
        : "";
    });
    const wornHotkey = computed(
      () => getAddonSettings(AppConfig()).wornItem.hotkey,
    );
    const analysis = ref<BuildAnalysis | null>(null);
    /** O XML de onde saiu a análise que está em `analysis`. */
    let analyzedXml: string | null = null;
    const engineBuildOf = ({
      worn,
      swaps,
    }: BuildAnalysis): EngineBuild | null =>
      analyzedXml === null
        ? null
        : {
            xml: analyzedXml,
            worn: worn.flatMap(({ item, clearsOffhand }) => {
              const text = pobItemText(item);
              return text
                ? [{ slot: POB_SLOT[item.slot], text, clearsOffhand }]
                : [];
            }),
            swaps: swaps.map(({ skill, put, take }) => ({
              skill,
              put: put?.name,
              take,
            })),
          };
    // A janela de qualidade do item usa a build escolhida aqui.
    watch(analysis, (value, previous) => {
      if (value || selectedBuild.value === previous) {
        selectedBuild.value = value;
        selectedBuildForEngine.value = value ? engineBuildOf(value) : null;
        selectedBuildKey.value = value ? buildKey.value : "";
      }
    });
    const errors = ref<string[]>([]);
    const busy = ref(false);
    const aiContext = computed(() => {
      const current = analysis.value;
      if (!current || busy.value) return null;
      return {
        build: current.character,
        guide: current.planName,
        findings: current.findings,
        campaignAreaId: mismatchText.value
          ? undefined
          : campaignLive.areaId || undefined,
      };
    });
    const slow = useSlowFlag(busy);
    const code = ref("");
    /** XML vindo de um código colado; tem precedência sobre o arquivo até trocar a seleção. */
    const pastedXml = ref<string | null>(null);
    /** `.build` do jogo colado como texto; vale no lugar do arquivo escolhido. */
    const pastedPlan = ref<string | null>(null);
    /** De onde veio a build, para guardar as peças trocadas de cada uma. */
    const buildKey = computed(() => {
      if (pastedXml.value)
        return props.config.pobLink ? `link:${props.config.pobLink}` : "code";
      return props.config.pobFile ? `pob:${props.config.pobFile}` : "";
    });
    // Trocar uma peça pelo atalho ou marcar uma gema como trocada (ou desfazer) refaz a análise.
    watch(
      () =>
        JSON.stringify([
          wornGearOf(buildKey.value),
          doneSwapsOf(buildKey.value),
        ]),
      () => {
        if (analysis.value) inBackground(analyze());
      },
    );
    watch(
      [() => props.config.pobFile, () => props.config.planFile, pastedXml],
      () => {
        if (selectedBuild.value === analysis.value) selectedBuild.value = null;
      },
      { flush: "sync" },
    );
    const linkKey = computed(() => {
      if (props.config.planFile) return `guide:${props.config.planFile}`;
      if (!pastedXml.value && props.config.pobFile)
        return `pob:${props.config.pobFile}`;
      return "manual";
    });
    const buildUrl = computed(() =>
      buildLinkUrl(props.config.buildLinks?.[linkKey.value] ?? ""),
    );
    const linkDraft = ref("");
    const editingLink = ref(false);
    const linkError = ref(false);
    watch(linkKey, () => (editingLink.value = false));

    function toggleBuildLink() {
      editingLink.value = !editingLink.value;
      linkDraft.value = buildUrl.value ?? "";
      linkError.value = false;
    }

    function saveBuildLink() {
      const url = buildLinkUrl(linkDraft.value);
      if (!url) {
        linkError.value = true;
        return;
      }
      props.config.buildLinks = {
        ...props.config.buildLinks,
        [linkKey.value]: url,
      };
      editingLink.value = false;
      saveConfig();
    }

    function removeBuildLink() {
      const before = props.config.buildLinks;
      const links = { ...before };
      Reflect.deleteProperty(links, linkKey.value);
      props.config.buildLinks = links;
      editingLink.value = false;
      saveConfig();
      offerUndo("link", () => {
        props.config.buildLinks = before;
        saveConfig();
      });
    }

    function fileError(error: BuildFilesClientError): string {
      return t(`build_checker.errors.${error.kind}`, error);
    }

    async function refreshLists() {
      busy.value = true;
      if (logOn.value) await refreshLive();
      const lists: Array<[BuildFileKind, typeof pobFiles]> = [
        ["pob", pobFiles],
        ["plan", planFiles],
      ];
      const failures: string[] = [];
      const { pobFile, planFile } = props.config;
      const chosen = { pob: pobFile, plan: planFile };
      for (const [kind, target] of lists) {
        const result = await listBuildFiles(kind);
        if (result.isOk()) {
          target.value = result.value.files;
          if (kind === "pob") pobFolder.value = result.value.folder;
        }
        // Quem não usa PoB não tem a pasta dele: só é erro com um arquivo de lá escolhido.
        else if (result.error.kind !== "folder-not-found" || chosen[kind])
          failures.push(fileError(result.error));
        else if (kind === "pob") pobFolder.value = result.error.folder;
      }
      busy.value = false;
      errors.value = failures;
      await analyze();
    }

    /** O guia vale sozinho para os avisos de nível: não precisa de build para comparar. */
    let ownPlan: BuildPlan | null = null;
    function publishPlan(json: string | undefined) {
      const plan = json ? parseBuildPlan(json).unwrapOr(null) : null;
      if (plan || selectedPlan.value === ownPlan) selectedPlan.value = plan;
      ownPlan = plan;
    }

    let analysisRequest = 0;
    async function analyze() {
      const request = ++analysisRequest;
      const { pobFile, planFile } = props.config;
      busy.value = true;
      const failures: string[] = [];

      let planJson = pastedPlan.value ?? undefined;
      if (planJson === undefined && planFile) {
        const read = await readBuildFile("plan", planFile);
        if (read.isErr()) failures.push(fileError(read.error));
        else planJson = read.value;
      }
      if (request !== analysisRequest) return;
      publishPlan(planJson);
      if (!pastedXml.value && !pobFile) {
        analysis.value = null;
        // Sem falha aqui, fica na tela a da lista de arquivos.
        if (failures.length) errors.value = failures;
        busy.value = false;
        doneReading();
        return;
      }

      let xml = pastedXml.value;
      if (xml === null && pobFile) {
        const read = await readBuildFile("pob", pobFile);
        if (read.isErr()) failures.push(fileError(read.error));
        else xml = read.value;
      }
      const rules = await loadBuildCheckerRules();
      if (request !== analysisRequest) return;
      if (rules.isErr()) failures.push(rules.error);

      analysis.value = null;
      if (xml !== null && rules.isOk()) {
        const worn = wornGearOf(buildKey.value);
        analyzedXml = xml;
        analyzeBuild(xml, planJson, rules.value, worn, {
          swaps: doneSwapsOf(buildKey.value),
          savedAt: pastedXml.value
            ? undefined
            : pobFiles.value.find((f) => f.file === pobFile)?.modifiedMs,
        }).match(
          (value) => (analysis.value = value),
          (e: AnalysisError) =>
            failures.push(
              t("build_checker.errors.parse", { detail: e.detail }),
            ),
        );
      }
      errors.value = failures;
      busy.value = false;
      doneReading();
    }

    /** Para chamadas sem await (eventos, watch): uma falha inesperada vira mensagem. */
    function inBackground(task: Promise<void>) {
      task.catch((e: unknown) => {
        busy.value = false;
        reading.value = false;
        errors.value = [String(e)];
      });
    }

    function choose(key: "pobFile" | "planFile", event: Event) {
      const { value } = event.target as HTMLSelectElement;
      props.config[key] = value || null;
      if (key === "pobFile") {
        pastedXml.value = null;
        props.config.pobLink = null;
      } else {
        pastedPlan.value = null;
      }
      inBackground(analyze());
    }

    // Apagar pede confirmação na própria janela e manda para a lixeira (dá para restaurar).
    const trashAsk = ref<string | null>(null);
    async function trashPob() {
      const file = trashAsk.value;
      trashAsk.value = null;
      if (!file) return;
      busy.value = true;
      const result = await trashBuildFile("pob", file);
      busy.value = false;
      if (result.isErr()) {
        errors.value = [fileError(result.error)];
        return;
      }
      if (props.config.pobFile === file) props.config.pobFile = null;
      await refreshLists();
    }

    function clearPasted() {
      const [xml, plan] = [pastedXml.value, pastedPlan.value];
      const { pobLink } = props.config;
      pastedXml.value = null;
      pastedPlan.value = null;
      props.config.pobLink = null;
      inBackground(analyze());
      offerUndo("build", () => {
        pastedXml.value = xml;
        pastedPlan.value = plan;
        props.config.pobLink = pobLink;
        inBackground(analyze());
      });
    }

    async function usePobCode(text: string): Promise<boolean> {
      const decoded = await decodePobCode(text);
      if (decoded.isErr()) {
        errors.value = [t("build_checker.source.bad_code")];
        return false;
      }
      pastedXml.value = decoded.value;
      return true;
    }

    async function loadLink(url: string): Promise<boolean> {
      busy.value = true;
      const downloaded = await downloadBuildCode(url);
      busy.value = false;
      if (downloaded.isErr()) {
        errors.value = [
          /^HTTP 4(?:00|04|10)$/.test(downloaded.error)
            ? t("build_checker.source.not_found")
            : t("build_checker.source.download_failed", {
                detail: downloaded.error,
              }),
        ];
        return false;
      }
      return await usePobCode(downloaded.value);
    }

    /** O motivo fica junto do campo e some quando a pessoa muda o texto. */
    const codeError = ref("");
    watch(code, () => {
      codeError.value = "";
    });

    /** Página de guia não traz a build: a ajuda aparece ao colar, sem esperar o clique. */
    const guideSite = computed(() => {
      const source = detectBuildSource(code.value);
      return source.kind === "guide-page" ? source.site : null;
    });

    /** Um campo só: link de build, código do PoB, XML ou o `.build` do jogo. */
    async function loadCode() {
      const source = detectBuildSource(code.value);
      errors.value = [];
      codeError.value = "";
      switch (source.kind) {
        case "guide-page":
          return;
        case "unknown":
          codeError.value = t("build_checker.source.unknown");
          return;
        case "plan":
          pastedPlan.value = source.json;
          break;
        case "xml":
          pastedXml.value = source.xml;
          props.config.pobLink = null;
          break;
        case "code":
          if (!(await usePobCode(source.code))) {
            [codeError.value, errors.value] = [errors.value.join(" "), []];
            return;
          }
          props.config.pobLink = null;
          break;
        case "link":
          if (!(await loadLink(source.url))) {
            [codeError.value, errors.value] = [errors.value.join(" "), []];
            return;
          }
          props.config.pobLink = source.url;
          break;
      }
      saveConfig();
      code.value = "";
      await analyze();
    }
    /** O link colado volta sozinho ao abrir o app, já com a versão mais nova da build. */
    async function restoreLink() {
      const link = props.config.pobLink;
      if (!link || pastedXml.value) return;
      const loaded = await loadLink(link);
      restoring = false;
      if (loaded) await analyze();
      else if (!busy.value) doneReading();
    }
    inBackground(restoreLink());

    // Com a janela aberta (inclusive como aba do dock), confere as pastas a cada poucos
    // segundos: salvar no PoB já põe o arquivo na lista e reanalisa a build escolhida.
    const POLL_MS = 4000;
    let pollTimer: ReturnType<typeof setInterval> | undefined;
    function filesKey(files: BuildFileEntry[]): string {
      return files.map((f) => `${f.file}@${f.modifiedMs}`).join("|");
    }
    async function pollFiles() {
      if (busy.value) return;
      const lists: Array<[BuildFileKind, typeof pobFiles, string | null]> = [
        ["pob", pobFiles, props.config.pobFile],
        ["plan", planFiles, props.config.planFile],
      ];
      let selectedChanged = false;
      for (const [kind, target, selected] of lists) {
        const result = await listBuildFiles(kind);
        if (!result.isOk()) continue;
        const files = result.value.files;
        if (filesKey(files) === filesKey(target.value)) continue;
        const stamp = (list: BuildFileEntry[]) =>
          list.find((f) => f.file === selected)?.modifiedMs;
        if (selected && stamp(files) !== stamp(target.value))
          selectedChanged = true;
        target.value = files;
        if (kind === "pob") pobFolder.value = result.value.folder;
      }
      if (selectedChanged && !busy.value) await analyze();
      await refreshPobStatus();
    }
    function startPolling() {
      stopPolling();
      pollTimer = setInterval(() => inBackground(pollFiles()), POLL_MS);
    }
    function stopPolling() {
      clearInterval(pollTimer);
      pollTimer = undefined;
    }
    onBeforeUnmount(stopPolling);

    // Com o PoB aberto ou as gemas fixas na tela, a build salva entra sozinha, mesmo com
    // esta janela fechada.
    const watching = computed(
      () =>
        awaitingBuildFile.value ||
        pobStatus.value?.running === true ||
        wm.widgets.value.some(
          (w) => w.wmType === GEM_STEPS_TYPE && w.wmWants === "show",
        ),
    );
    // Pedido de outra tela para ler a build de novo; a de um link é baixada outra vez.
    onBeforeUnmount(
      registerBuildRefresh(async () => {
        try {
          const link = props.config.pobLink;
          if (link && pastedXml.value) await loadLink(link);
          await refreshLists();
          await refreshPobStatus();
        } catch (e) {
          busy.value = false;
          doneReading();
          errors.value = [String(e)];
          throw e;
        }
      }),
    );
    // De volta ao jogo vindo de outro programa: confere os arquivos na hora, e só refaz a conta
    // se a build ou o guia mudou.
    let away = false;
    const focusSub = Host.onEvent(
      "MAIN->OVERLAY::focus-change",
      ({ game, overlay }) => {
        const back = away && (game || overlay);
        away = !game && !overlay;
        if (!back) return;
        inBackground(pollFiles());
        if (logOn.value) inBackground(refreshLive());
      },
    );
    onBeforeUnmount(() => focusSub.abort());
    watch(busy, (value) => (buildBusy.value = value), { immediate: true });

    // Só roda polling quando a aba está realmente visível (não quando inativa no dock) ou observando PoB/gemas.
    const isEffectivelyVisible = computed(() => {
      if (props.config.wmWants !== "show") return false;
      if (!isWidgetDocked(props.config)) return true;
      return activeDockId.value === props.config.wmId;
    });
    watch(
      [isEffectivelyVisible, watching],
      ([vis, watchOn], prev) => {
        if (vis && !prev?.[0]) {
          inBackground(refreshLists());
          inBackground(refreshPobStatus());
        }
        if (vis || watchOn) startPolling();
        else stopPolling();
        // Fora de vista, a build ainda serve às outras janelas: lê uma vez.
        const { pobFile, planFile } = props.config;
        if (!vis && !analysis.value && !busy.value && (pobFile || planFile))
          inBackground(analyze());
      },
      { immediate: true },
    );

    /** Do arquivo ou colado: com ele e o personagem, não falta nada. */
    const hasGuide = computed(() => !!selectedPlan.value);

    return {
      report,
      hasGuide,
      t,
      openWidget,
      pobFiles,
      planFiles,
      pobFolder,
      buildUrl,
      linkDraft,
      editingLink,
      linkError,
      toggleBuildLink,
      saveBuildLink,
      removeBuildLink,
      logOn,
      refreshLive,
      liveChar,
      liveError,
      mismatchText,
      editing,
      who,
      liveNote,
      wornHotkey,
      undoWorn: (slot: EquipmentSlot) => undoWorn(buildKey.value, slot),
      undoSwap: (at: number) => undoSwap(buildKey.value, at),
      swapText: ({ take, put }: DoneSwap) =>
        [take, put?.name]
          .filter((name): name is string => !!name)
          .map((name) => localGemName(name))
          .join(" → "),
      pastedXml,
      pastedPlan,
      clearPasted,
      analysis,
      aiContext,
      errors,
      guideSite,
      codeError,
      busy,
      reading,
      slow,
      code,
      choose,
      loadCode,
      refreshLists,
      trashAsk,
      trashPob,
    };
  },
});
</script>

<style scoped>
.ext-bc__trash {
  align-self: flex-start;
  justify-self: start;
}
.ext-bc {
  width: 30rem;
  max-height: 75vh;
  overflow-y: auto;
  padding: var(--ext-window-pad);
  background: var(--ext-panel-surface);
  color: var(--ext-ink);
  border: var(--ext-frame);
  border-radius: var(--ext-radius);
}
.ext-bc__file {
  display: flex;
  gap: var(--ext-space-2);
}
.ext-bc__guide,
.ext-bc__link-form {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: var(--ext-space-2);
}
.ext-bc__guide-field {
  flex: 1 1 13rem;
  min-width: 0;
}
.ext-bc__link {
  text-decoration: none;
}
.ext-bc__link-form .ext-bc__error {
  flex-basis: 100%;
}
.ext-bc__actions {
  display: flex;
  flex-shrink: 0;
  gap: var(--ext-space-2);
}
.ext-bc__pob {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-2);
}
.ext-bc__worn {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--ext-space-2);
}
.ext-bc__worn ul {
  display: grid;
  gap: var(--ext-space-1);
  width: 100%;
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-bc__worn li {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--ext-space-2);
}
.ext-bc__muted {
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-bc__error {
  margin: var(--ext-space-1) 0;
  color: var(--ext-verdict-skip);
  font-size: 0.875rem;
}
.ext-bc__who {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 var(--ext-space-3);
  margin: 0;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-bc__who strong {
  color: var(--ext-ink);
  font: normal var(--ext-text-lg) var(--ext-font-display);
}
.ext-bc__self {
  /* Respiro do título e das abas: as defesas são um bloco à parte. */
  margin-block: var(--ext-space-3);
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--ext-space-3);
}
.ext-bc__title {
  margin: 0;
  color: var(--ext-gold);
  font: normal var(--ext-text-box) / 1.3 var(--ext-font-display);
}
.ext-bc__live {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2);
  margin: var(--ext-space-2) 0 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-bc__swap {
  display: grid;
  justify-items: start;
  gap: var(--ext-space-1);
}
.ext-bc__tools {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: var(--ext-space-2);
  min-width: 0;
}
/* Aberta, a resposta usa o resto da linha e os dois botões continuam lado a lado. */
.ext-bc__tools > .ext-context-ai[data-open="true"] {
  flex: 1;
  min-width: 0;
}
.ext-bc__pasted {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-2);
  margin: 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-bc__file .ext-select {
  flex: 1;
  min-width: 0;
}
.ext-bc__code .ext-inputbox {
  flex: 1;
}
</style>
