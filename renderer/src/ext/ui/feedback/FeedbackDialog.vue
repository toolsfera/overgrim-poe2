<template>
  <Teleport to="body">
    <div class="ext-theme ext-feedback" @mousedown.self="emit('close')">
      <section
        class="ext-feedback__box"
        role="dialog"
        aria-modal="true"
        :aria-label="t('feedback.title')"
      >
        <header>
          <h2>{{ t("feedback.title") }}</h2>
          <ExtButton
            icon-only
            variant="ghost"
            icon="close"
            :label="t('toast.close')"
            @click="emit('close')"
          />
        </header>

        <div v-if="code" class="ext-feedback__done" role="status">
          <ExtIcon name="check" />
          <h3>{{ t("feedback.sent") }}</h3>
          <p>{{ t("feedback.sent_code", [code]) }}</p>
          <div>
            <ExtButton :label="t('feedback.another')" @click="code = ''" />
            <ExtButton
              variant="primary"
              :label="t('toast.close')"
              @click="emit('close')"
            />
          </div>
        </div>

        <form v-else @submit.prevent="send">
          <ExtTabs
            v-model="draft.kind"
            :tabs="kinds"
            :label="t('feedback.title')"
          />
          <ExtNote
            v-if="newVersion && draft.kind === 'bug'"
            tone="warn"
            :text="t('feedback.outdated', [newVersion])"
          />
          <ExtField
            :label="t(`feedback.message.${draft.kind}`)"
            :hint="t(`feedback.message_hint.${draft.kind}`)"
          >
            <textarea
              ref="messageField"
              v-model="draft.message"
              class="ext-input"
              rows="5"
              :maxlength="FEEDBACK_LIMITS.message"
            />
          </ExtField>
          <ExtFold v-if="draft.kind === 'bug'" :label="t('feedback.item')">
            <textarea
              v-model="draft.itemText"
              class="ext-input ext-feedback__code"
              rows="4"
              :maxlength="FEEDBACK_LIMITS.itemText"
              :aria-label="t('feedback.item')"
            />
            <ExtNote :text="t('feedback.item_hint')" />
          </ExtFold>
          <ExtField :label="t('feedback.contact')">
            <ExtInput
              v-model.trim="draft.contact"
              :maxlength="FEEDBACK_LIMITS.contact"
              inputmode="email"
            />
          </ExtField>
          <ExtCheckbox
            v-if="draft.kind === 'praise'"
            v-model="draft.canPublish"
            :label="t('feedback.can_publish')"
          />

          <div class="ext-feedback__extra">
            <ExtCheckbox
              v-model="withLog"
              :disabled="!preview?.log"
              :label="
                t(
                  preview && !preview.log
                    ? 'feedback.no_log'
                    : 'feedback.with_log',
                )
              "
            />
            <ExtFold :label="t('feedback.see_all')">
              <pre class="ext-feedback__code">{{ everything }}</pre>
            </ExtFold>
          </div>

          <ExtNote v-if="problem" tone="bad" :text="problem" />
          <footer>
            <p>
              {{ t("feedback.promise") }}
              <a
                class="ext-link"
                :href="APP_ISSUES_URL"
                target="_blank"
                rel="noopener"
                >{{ t("feedback.github") }}</a
              >
            </p>
            <ExtButton
              type="submit"
              variant="primary"
              icon="send"
              :loading="sending"
              :label="t('feedback.send')"
            />
          </footer>
        </form>
      </section>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
  watch,
} from "vue";
import { Host } from "@/web/background/IPC";
import { AppConfig } from "@/web/Config";
import { APP_ISSUES_URL } from "@ipc/ext/brand";
import {
  FEEDBACK_LIMITS,
  isContactOk,
  type FeedbackKind,
  type FeedbackPreview,
} from "@ipc/ext/feedback";
import {
  fetchFeedbackPreview,
  postFeedback,
} from "../../adapters/host/feedback-client";
import {
  loadDraft,
  newDraft,
  saveDraft,
} from "../../adapters/storage/feedback-draft";
import {
  ExtButton,
  ExtCheckbox,
  ExtField,
  ExtFold,
  ExtIcon,
  ExtInput,
  ExtNote,
  ExtTabs,
} from "../components";
import { useDialog } from "../composables/use-dialog";
import { activeDockId } from "../dock/dock-store";
import { useExtI18n } from "../i18n";
import type { IconName } from "../icons/icons";
import { campaignLive } from "../reference/campaign-live";

/** Bug, sugestão ou elogio. Mostra tudo o que vai, e só envia no clique. */
const emit = defineEmits<{ (e: "close"): void }>();
const { t, locale } = useExtI18n();
const screen = () => ({
  character: campaignLive.charName,
  lang: locale.value,
});
useDialog(
  () => true,
  () => emit("close"),
);

const ICONS: Record<FeedbackKind, IconName> = {
  bug: "warning",
  idea: "tip",
  praise: "star",
};
const kinds = computed(() =>
  (Object.keys(ICONS) as FeedbackKind[]).map((value) => ({
    value,
    label: t(`feedback.kinds.${value}`),
    icon: ICONS[value],
  })),
);

const draft = reactive(loadDraft());
watch(draft, () => saveDraft(draft));

const problem = ref("");
/** Vai marcado no bug, onde quase sempre é a resposta; nos outros, só se a pessoa quiser. */
const withLog = ref(draft.kind === "bug");
watch(
  () => draft.kind,
  (kind) => {
    withLog.value = kind === "bug";
    problem.value = "";
  },
);

const area =
  AppConfig().widgets.find((w) => w.wmId === activeDockId.value)?.wmType ?? "";
const preview = ref<FeedbackPreview | null>(null);
const log = computed(() => (withLog.value ? (preview.value?.log ?? "") : ""));
const everything = computed(() =>
  [
    ...Object.entries({ ...preview.value?.app, area }).map(
      ([name, value]) => `${name}: ${value}`,
    ),
    ...(log.value ? ["", log.value] : []),
  ].join("\n"),
);

const newVersion = computed(() => {
  const info = Host.updateInfo.value;
  return info.state === "update-available" || info.state === "update-downloaded"
    ? info.version
    : "";
});

const sending = ref(false);
const code = ref("");
async function send() {
  if (sending.value) return;
  problem.value = "";
  if (draft.message.trim().length < FEEDBACK_LIMITS.messageMin) {
    problem.value = t("feedback.too_short");
    messageField.value?.focus();
    return;
  }
  if (!isContactOk(draft.contact)) {
    problem.value = t("feedback.bad_contact");
    return;
  }
  sending.value = true;
  const result = await postFeedback(
    { ...draft, area, log: log.value },
    screen(),
  );
  sending.value = false;
  if (!result.ok) {
    problem.value = t(`feedback.errors.${result.error}`, [
      result.retryMinutes ?? "",
    ]);
    return;
  }
  code.value = result.code;
  Object.assign(draft, newDraft(draft.contact), { kind: draft.kind });
}

const messageField = ref<HTMLTextAreaElement | null>(null);
function onKey(event: KeyboardEvent) {
  if (event.key === "Escape") emit("close");
}
onMounted(async () => {
  window.addEventListener("keydown", onKey);
  messageField.value?.focus();
  preview.value = await fetchFeedbackPreview(screen());
});
onBeforeUnmount(() => window.removeEventListener("keydown", onKey));
</script>

<style scoped>
.ext-feedback {
  position: fixed;
  inset: 0;
  z-index: 1500;
  display: grid;
  place-items: center;
  background: rgb(0 0 0 / 70%);
}
.ext-feedback__box {
  box-sizing: border-box;
  width: 36rem;
  max-width: calc(100vw - 2rem);
  max-height: calc(100vh - 2rem);
  padding: var(--ext-space-4);
  overflow-y: auto;
  border: 1px solid var(--ext-bronze);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-surface);
  color: var(--ext-ink);
  font-family: var(--ext-font-body);
}
.ext-feedback header,
.ext-feedback footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-4);
}
.ext-feedback header {
  margin-bottom: var(--ext-space-3);
}
.ext-feedback h2,
.ext-feedback h3 {
  margin: 0;
  color: var(--ext-gold);
  font: 1.25rem var(--ext-font-display);
}
.ext-feedback form {
  display: grid;
  gap: var(--ext-space-3);
}
.ext-feedback footer p,
.ext-feedback__done p {
  margin: 0;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-feedback .ext-field {
  max-width: none;
}
.ext-feedback textarea {
  width: 100%;
  resize: vertical;
}
.ext-feedback__code {
  font-family: ui-monospace, Consolas, monospace;
  font-size: 0.75rem;
}
.ext-feedback pre {
  max-height: 14rem;
  margin: 0;
  overflow: auto;
  color: var(--ext-muted);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.ext-feedback__extra {
  display: grid;
  gap: var(--ext-space-2);
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-feedback__done {
  display: grid;
  justify-items: center;
  gap: var(--ext-space-3);
  padding: var(--ext-space-4);
  text-align: center;
}
.ext-feedback__done > .ext-icon {
  color: var(--ext-verdict-run);
  font-size: 2.5rem;
}
.ext-feedback__done > div {
  display: flex;
  gap: var(--ext-space-2);
}
</style>
