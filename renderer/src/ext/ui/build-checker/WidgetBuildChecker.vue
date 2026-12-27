<template>
  <Widget :config="config" move-handles="corners">
    <ExtFrame>
      <div class="ext-theme ext-bc">
        <header
          class="ext-banner ext-bc__head"
          style="--ext-banner: var(--ext-banner-build-checker)"
        >
          <h2 class="ext-bc__title">{{ t("build_checker.name") }}</h2>
          <PobActions :busy="busy" @refresh="refreshLists" />
        </header>

        <!-- Com a build escolhida, uma linha diz qual é; o formulário só abre para trocar. -->
        <section v-if="analysis" class="ext-bc__chosen">
          <div>
            <p class="ext-bc__who">
              {{ t("build_checker.summary", who) }}
              <small v-if="liveNote" class="ext-bc__muted">{{
                liveNote
              }}</small>
            </p>
            <p v-if="analysis.planName" class="ext-bc__muted">
              {{ t("build_checker.guide_name", [analysis.planName]) }}
            </p>
          </div>
          <ExtButton
            small
            icon="tune"
            :aria-expanded="editing"
            :label="t('build_checker.change_build')"
            @click="editing = !editing"
          />
        </section>

        <p v-if="!logOn" class="ext-bc__live">
          <span>{{ t("build_checker.live.log_off") }}</span>
          <ExtButton
            small
            :label="t('reference.campaign.now.turn_on')"
            @click="turnLogOn"
          />
        </p>
        <p v-else-if="!liveChar && !analysis" class="ext-bc__live">
          {{
            liveError
              ? t(`build_checker.live.errors.${liveError}`)
              : t("build_checker.live.waiting")
          }}
        </p>
        <p v-else-if="liveChar && !analysis" class="ext-bc__live">
          {{ t("build_checker.live.character", liveChar) }}
        </p>

        <!-- Sem build: um caminho principal, e o formulário inteiro em "Todas as opções". -->
        <BuildStart
          v-if="!analysis && !editing"
          v-model="code"
          :busy="busy"
          :pob-files="pobFiles"
          :guide-site="guideSite"
          :code-error="codeError"
          :plan-files="planFiles"
          :pob-file="config.pobFile"
          :plan-file="config.planFile"
          :pob-folder="pobFolder"
          @load="loadCode"
          @choose="choose"
          @more="editing = true"
        />
        <div v-else-if="editing" class="ext-bc__sources">
          <ExtField :label="t('build_checker.character')" :hint="pobHint">
            <span class="ext-bc__file">
              <ExtSelect
                :model-value="config.pobFile ?? ''"
                @change="choose('pobFile', $event)"
              >
                <option value="">{{ t("build_checker.pob_none") }}</option>
                <option v-for="f in pobFiles" :key="f.file" :value="f.file">
                  {{ f.file }}
                </option>
              </ExtSelect>
              <ExtButton
                v-if="config.pobFile"
                :disabled="busy"
                @click.prevent="trashAsk = config.pobFile"
                icon="trash"
                icon-only
                :label="t('build_checker.trash.tooltip')"
              />
            </span>
          </ExtField>
          <p
            v-if="trashAsk && trashAsk === config.pobFile"
            class="ext-bc__pasted"
            role="alert"
          >
            <span>{{
              t("build_checker.trash.confirm", { file: trashAsk })
            }}</span>
            <span class="ext-bc__actions">
              <ExtButton
                @click="trashPob"
                :label="t('build_checker.trash.confirm_button')"
              />
              <ExtButton
                @click="trashAsk = null"
                :label="t('build_checker.trash.cancel')"
              />
            </span>
          </p>
          <form class="ext-bc__code" @submit.prevent="loadCode">
            <ExtInput
              v-model.trim="code"
              :placeholder="t('build_checker.paste_code')"
            />
            <ExtButton
              :disabled="!code || !!guideSite || busy"
              type="submit"
              :label="t('build_checker.load_code')"
            />
          </form>
          <GuidePageHelp v-if="guideSite" :site="guideSite" />
          <p v-else-if="codeError" class="ext-bc__error" role="alert">
            {{ codeError }}
          </p>
          <p v-if="pastedXml || pastedPlan" class="ext-bc__pasted">
            <span>{{ t("build_checker.pasted_active") }}</span>
            <ExtButton
              @click="clearPasted"
              :label="t('build_checker.remove')"
            />
          </p>
          <div class="ext-bc__guide">
            <ExtField
              :label="t('build_checker.guide')"
              class="ext-bc__guide-field"
            >
              <ExtSelect
                :model-value="config.planFile ?? ''"
                @change="choose('planFile', $event)"
              >
                <option value="">{{ t("build_checker.none") }}</option>
                <option v-for="f in planFiles" :key="f.file" :value="f.file">
                  {{ f.file }}
                </option>
              </ExtSelect>
            </ExtField>
            <div class="ext-bc__actions">
              <ExtButton
                v-if="buildUrl"
                :href="buildUrl"
                class="ext-bc__link"
                :label="t('build_checker.link.open')"
              />
              <ExtButton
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
          </div>
          <form
            v-if="editingLink"
            class="ext-bc__link-form"
            novalidate
            @submit.prevent="saveBuildLink"
          >
            <ExtField
              :label="t('build_checker.link.label')"
              class="ext-bc__guide-field"
            >
              <ExtInput
                v-model.trim="linkDraft"
                type="url"
                :aria-invalid="linkError || undefined"
                @input="linkError = false"
              />
            </ExtField>
            <div class="ext-bc__actions">
              <ExtButton type="submit" :label="t('build_checker.link.save')" />
              <ExtButton
                v-if="buildUrl"
                @click="removeBuildLink"
                :label="t('build_checker.remove')"
              />
            </div>
            <p v-if="linkError" role="alert" class="ext-bc__error">
              {{ t("build_checker.link.invalid") }}
            </p>
          </form>
          <ExtButton
            v-if="!analysis"
            class="ext-bc__less"
            icon="chevron-up"
            :label="t('build_checker.start.less')"
            @click="editing = false"
          />
          <div class="ext-bc__swap">
            <ExtNote :text="t('build_checker.worn.how')" />
            <ExtHotkeyLink
              :hotkey="wornHotkey"
              widget-type="ext-build-checker"
            />
          </div>
        </div>

        <p v-if="slow" class="ext-bc__muted">
          {{ t("build_checker.loading") }}
        </p>
        <p v-for="(e, i) in errors" :key="i" class="ext-bc__error">{{ e }}</p>
        <p v-if="mismatchText" class="ext-bc__warn" role="status">
          {{ mismatchText }}
        </p>
        <ExtWell
          v-if="analysis && analysis.worn.length + analysis.swaps.length > 0"
          class="ext-bc__worn-box"
          :title="t('build_checker.worn.title')"
        >
          <div class="ext-bc__worn">
            <ul>
              <li v-for="w in analysis.worn" :key="w.item.slot">
                <span class="ext-bc__muted">{{
                  t(`build_checker.slot.${w.item.slot}`)
                }}</span>
                <span>{{ w.label }}</span>
                <ExtButton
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
                <ExtButton
                  icon-only
                  small
                  variant="ghost"
                  icon="undo"
                  :label="t('build_checker.gems.swapped_undo')"
                  @click="undoSwap(swap.at)"
                />
              </li>
            </ul>
            <ExtNote
              v-if="analysis.worn.length"
              :text="t('build_checker.worn.estimate')"
            />
            <ExtNote
              v-if="analysis.swaps.length"
              :text="t('build_checker.gems.swapped_note')"
            />
          </div>
        </ExtWell>
        <BuildCheckerReport
          v-if="analysis"
          :analysis="analysis"
          class="ext-bc__report"
        />
        <div v-if="analysis" class="ext-bc__tools">
          <ExtButton
            v-if="openWidget"
            @click="openWidget('ext-upgrade')"
            :label="t('upgrade.name')"
          />
          <ContextualAi topic="build" :context="aiContext" />
        </div>
      </div>
    </ExtFrame>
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
import Widget from "@/web/overlay/Widget.vue";
import type { WidgetManager, WidgetSpec } from "@/web/overlay/interfaces";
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
import { AppConfig, pushHostConfig, saveConfig } from "@/web/Config";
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
import BuildCheckerReport from "./BuildCheckerReport.vue";
import BuildStart from "./BuildStart.vue";
import GuidePageHelp from "./GuidePageHelp.vue";
import { buildLinkUrl, type BuildCheckerWidget } from "./widget";
import {
  awaitingBuildFile,
  buildBusy,
  buildRefreshTick,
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
import {
  ExtButton,
  ExtField,
  ExtFrame,
  ExtHotkeyLink,
  ExtInput,
  ExtNote,
  ExtSelect,
  ExtWell,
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
    BuildCheckerReport,
    BuildStart,
    GuidePageHelp,
    ContextualAi,
    ExtButton,
    ExtField,
    ExtFrame,
    ExtHotkeyLink,
    ExtInput,
    ExtNote,
    ExtSelect,
    ExtWell,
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

    if (props.config.wmFlags[0] === "uninitialized") {
      props.config.anchor = { pos: "tl", x: 10, y: 15 };
      props.config.pobFile = null;
      props.config.planFile = null;
      props.config.wmFlags = ["invisible-on-blur"];
      wm.show(props.config.wmId);
    }

    const pobFiles = ref<BuildFileEntry[]>([]);
    const planFiles = ref<BuildFileEntry[]>([]);
    /** Pasta do PoB que o app leu; com a lista vazia, o aviso diz onde salvar. */
    const pobFolder = ref<string | null>(null);
    const pobHint = computed(() => {
      if (pobFolder.value && pobFiles.value.length === 0)
        return t("build_checker.no_pob_builds", { folder: pobFolder.value });
      return props.config.pobFile ? undefined : t("build_checker.pob_optional");
    });

    // Personagem em jogo: a subida de nível desta sessão, ou a última do log ao abrir.
    const logOn = computed(() => AppConfig().readClientLog);
    function turnLogOn() {
      AppConfig().readClientLog = true;
      saveConfig();
      pushHostConfig();
      inBackground(refreshLive());
    }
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
    }

    /** Para chamadas sem await (eventos, watch): uma falha inesperada vira mensagem. */
    function inBackground(task: Promise<void>) {
      task.catch((e: unknown) => {
        busy.value = false;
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
      if (link && !pastedXml.value && (await loadLink(link))) await analyze();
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
    // Pedido de outra tela para ler a build de novo.
    watch(buildRefreshTick, () => inBackground(refreshLists()));
    watch(busy, (value) => (buildBusy.value = value), { immediate: true });

    // Atualiza ao abrir a janela: o usuário pode ter salvo a build no PoB nesse meio tempo.
    // Fechada, analisa uma vez a build salva para a janela de qualidade do item usar.
    watch(
      () => props.config.wmWants,
      (wants) => {
        if (wants === "show") {
          inBackground(refreshLists());
          inBackground(refreshPobStatus());
          startPolling();
        } else {
          if (!watching.value) stopPolling();
          const { pobFile, planFile } = props.config;
          if (!analysis.value && (pobFile || planFile)) inBackground(analyze());
        }
      },
      { immediate: true },
    );
    watch(watching, (on) => {
      if (on) startPolling();
      else if (props.config.wmWants !== "show") stopPolling();
    });

    return {
      t,
      openWidget,
      pobFiles,
      planFiles,
      pobFolder,
      pobHint,
      buildUrl,
      linkDraft,
      editingLink,
      linkError,
      toggleBuildLink,
      saveBuildLink,
      removeBuildLink,
      logOn,
      turnLogOn,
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
.ext-bc {
  width: 30rem;
  max-height: 75vh;
  overflow-y: auto;
  padding: var(--ext-space-3);
  background: var(--ext-panel-surface);
  color: var(--ext-ink);
  border: var(--ext-frame);
  border-radius: var(--ext-radius);
}
.ext-bc__head {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
}
.ext-bc__title {
  margin: 0;
  color: var(--ext-gold);
  font: normal var(--ext-text-title) var(--ext-font-display);
}
.ext-bc__sources {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-2);
  margin: var(--ext-space-3) 0;
}
.ext-bc__less {
  align-self: start;
}
.ext-bc__code {
  display: flex;
  gap: var(--ext-space-2);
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
.ext-bc__worn-box {
  margin-block: var(--ext-space-3);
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
  grid-template-columns: 8rem minmax(0, 1fr) auto;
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
/* A build escolhida, numa linha, com o botão que abre o formulário. */
.ext-bc__chosen {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-3);
}
.ext-bc__chosen p {
  margin: 0;
}
.ext-bc__who {
  color: var(--ext-gold);
  font-family: var(--ext-font-display);
}
.ext-bc__who small {
  margin-left: var(--ext-space-2);
  font-family: var(--ext-font-body);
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
  flex-wrap: wrap;
  align-items: flex-start;
  gap: var(--ext-space-2);
  margin-top: var(--ext-space-4);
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
.ext-bc__warn {
  margin: var(--ext-space-2) 0;
  padding: var(--ext-pad-row);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
  color: var(--ext-ink);
  font-size: 0.875rem;
}
.ext-bc__report {
  margin-top: var(--ext-space-4);
}
.ext-bc__file .ext-select {
  flex: 1;
  min-width: 0;
}
.ext-bc__code .ext-inputbox {
  flex: 1;
}
</style>
