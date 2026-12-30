<template>
  <AppModal
    width="50rem"
    art="game-search"
    :title="t(code ? 'feedback.sent' : 'feedback.title')"
    :intro="code ? undefined : t('feedback.intro')"
    @close="emit('close')"
  >
    <div v-if="code" class="ext-feedback__done" role="status">
      <AppIcon name="check" />
      <p>{{ t("feedback.sent_code") }}</p>
      <strong>{{ code }}</strong>
      <AppButton
        :icon="copied ? 'check' : 'copy'"
        :label="t(copied ? 'support.copied' : 'support.copy')"
        @click="copyCode"
      />
    </div>

    <form
      v-else
      id="ext-feedback-form"
      class="ext-feedback"
      novalidate
      @submit.prevent="send"
    >
      <div
        class="ext-feedback__kinds"
        role="group"
        :aria-label="t('feedback.kind')"
      >
        <button
          v-for="kind in KINDS"
          :key="kind"
          type="button"
          class="ext-piece"
          :aria-pressed="draft.kind === kind"
          @click="draft.kind = kind"
        >
          <AppIcon :name="ICONS[kind]" />
          <b>{{ t(`feedback.kinds.${kind}`) }}</b>
          <span>{{ t(`feedback.kinds_hint.${kind}`) }}</span>
        </button>
      </div>
      <AppCallout
        v-if="newVersion && draft.kind === 'bug'"
        callout
        tone="warn"
        :text="t('feedback.outdated', [newVersion])"
      />

      <AppTopicBand
        :title="t(`feedback.message.${draft.kind}`)"
        :note="t(`feedback.message_hint.${draft.kind}`)"
      >
        <textarea
          ref="messageField"
          v-model="draft.message"
          class="ext-input"
          rows="6"
          :maxlength="FEEDBACK_LIMITS.message"
          :aria-label="t(`feedback.message.${draft.kind}`)"
          :aria-invalid="tooShort || undefined"
          @input="tooShort = false"
        />
        <div class="ext-feedback__under">
          <AppCallout
            v-if="tooShort"
            tone="bad"
            :text="t('feedback.too_short')"
          />
          <small
            >{{ draft.message.length }} / {{ FEEDBACK_LIMITS.message }}</small
          >
        </div>
      </AppTopicBand>

      <AppTopicBand
        v-if="draft.kind === 'bug'"
        :title="t('feedback.item')"
        :note="t('feedback.item_hint')"
      >
        <textarea
          v-model="draft.itemText"
          class="ext-input ext-feedback__code"
          rows="3"
          :maxlength="FEEDBACK_LIMITS.itemText"
          :placeholder="t('feedback.item_paste')"
          :aria-label="t('feedback.item')"
        />
      </AppTopicBand>

      <AppTopicBand
        :title="t('feedback.contact')"
        :note="t('feedback.contact_hint')"
      >
        <AppInput
          v-model.trim="draft.contact"
          :maxlength="FEEDBACK_LIMITS.contact"
          inputmode="email"
          :placeholder="t('feedback.contact_example')"
          :aria-label="t('feedback.contact')"
          :aria-invalid="badContact || undefined"
          @input="badContact = false"
        />
        <AppCallout
          v-if="badContact"
          tone="bad"
          :text="t('feedback.bad_contact')"
        />
        <AppCheckbox
          v-if="draft.kind === 'praise'"
          v-model="draft.canPublish"
          :label="t('feedback.can_publish')"
        />
      </AppTopicBand>

      <AppTopicBand :title="t('feedback.along')" :note="t('feedback.promise')">
        <AppCheckbox
          v-model="withLog"
          :disabled="!preview?.log"
          :label="
            t(preview && !preview.log ? 'feedback.no_log' : 'feedback.with_log')
          "
        />
        <AppCollapsible :label="t('feedback.see_all')">
          <pre class="ext-feedback__code">{{ everything }}</pre>
        </AppCollapsible>
      </AppTopicBand>
    </form>

    <template #footer>
      <template v-if="code">
        <AppButton :label="t('feedback.another')" @click="code = ''" />
        <AppButton
          variant="cta"
          :label="t('toast.close')"
          @click="emit('close')"
        />
      </template>
      <template v-else>
        <AppCallout
          v-if="problem"
          class="ext-feedback__problem"
          tone="bad"
          :text="problem"
        />
        <a
          v-else
          class="ext-link ext-feedback__github"
          :href="APP_ISSUES_URL"
          target="_blank"
          rel="noopener"
          >{{ t("feedback.github") }}</a
        >
        <AppButton
          type="submit"
          form="ext-feedback-form"
          variant="cta"
          icon="send"
          :loading="sending"
          :label="t(`feedback.send.${draft.kind}`)"
        />
      </template>
    </template>
  </AppModal>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import { Host } from "../../adapters/ee2/ipc";
import { AppConfig } from "../../adapters/ee2/config";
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
  AppTopicBand,
  AppButton,
  AppCheckbox,
  AppCollapsible,
  AppIcon,
  AppInput,
  AppModal,
  AppCallout,
} from "../components";
import { activeDockId } from "../dock/dock-store";
import { useExtI18n } from "../i18n";
import type { IconName } from "../icons/icons";
import { campaignLive } from "../reference/campaign-live";
import { showToast } from "../toast/toast-store";

/** Bug, sugestão ou elogio. Mostra tudo o que vai, e só envia no clique. */
const emit = defineEmits<{ (event: "close"): void }>();
const { t, locale } = useExtI18n();
const screen = () => ({
  character: campaignLive.charName,
  lang: locale.value,
});

const ICONS: Record<FeedbackKind, IconName> = {
  bug: "warning",
  idea: "tip",
  praise: "star",
};
const KINDS = Object.keys(ICONS) as FeedbackKind[];

const draft = reactive(loadDraft());
watch(draft, () => saveDraft(draft));

const problem = ref("");
const tooShort = ref(false);
const badContact = ref(false);
/** Vai marcado no bug, onde quase sempre é a resposta; nos outros, só se a pessoa quiser. */
const withLog = ref(draft.kind === "bug");
watch(
  () => draft.kind,
  (kind) => {
    withLog.value = kind === "bug";
    problem.value = "";
    tooShort.value = false;
  },
);

const area =
  AppConfig().widgets.find((widget) => widget.wmId === activeDockId.value)
    ?.wmType ?? "";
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
  if (sending.value) {
    return;
  }

  problem.value = "";

  if (draft.message.trim().length < FEEDBACK_LIMITS.messageMin) {
    tooShort.value = true;
    messageField.value?.focus();
    return;
  }

  if (!isContactOk(draft.contact)) {
    badContact.value = true;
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
  copied.value = false;
  Object.assign(draft, newDraft(draft.contact), { kind: draft.kind });
}

const copied = ref(false);

async function copyCode() {
  try {
    await navigator.clipboard.writeText(code.value);
    copied.value = true;
  } catch {
    showToast({ severity: "error", summary: t("feedback.copy_failed") });
  }
}

const messageField = ref<HTMLTextAreaElement | null>(null);
onMounted(async () => {
  messageField.value?.focus();
  preview.value = await fetchFeedbackPreview(screen());
});
</script>

<style scoped>
.ext-feedback {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--ext-space-3);
}
.ext-feedback__kinds {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
  gap: var(--ext-space-3);
}
.ext-feedback__kinds > .ext-piece {
  grid-template-columns: auto minmax(0, 1fr);
  justify-items: start;
  gap: var(--ext-space-1) var(--ext-space-3);
  padding: var(--ext-pad-part);
  font-size: var(--ext-text-sm);
  text-align: start;
}
.ext-feedback__kinds .ext-icon {
  grid-row: span 2;
  align-self: center;
  font-size: 1.5rem;
}
.ext-feedback__kinds b {
  color: var(--ext-ink);
  font: normal var(--ext-text-box) / 1.3 var(--ext-font-display);
}
.ext-feedback__kinds [aria-pressed="true"] b {
  color: var(--ext-gold);
}
.ext-feedback__kinds span {
  color: var(--ext-muted);
  line-height: 1.4;
}
.ext-feedback textarea {
  width: 100%;
  resize: vertical;
}
.ext-feedback__under {
  display: flex;
  gap: var(--ext-space-3);
}
.ext-feedback__under > small {
  margin-left: auto;
  color: var(--ext-muted);
  font-size: var(--ext-text-xs);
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
.ext-feedback__github,
.ext-feedback__problem {
  flex: 1;
  margin: 0;
  font-size: var(--ext-text-sm);
}
.ext-feedback__done {
  display: grid;
  justify-items: center;
  gap: var(--ext-space-4);
  padding: var(--ext-space-5);
  text-align: center;
}
.ext-feedback__done > .ext-icon {
  color: var(--ext-verdict-run);
  font-size: 2.5rem;
}
.ext-feedback__done p {
  margin: 0;
  color: var(--ext-muted);
}
.ext-feedback__done strong {
  color: var(--ext-gold);
  font: normal 2rem / 1.2 var(--ext-font-display);
  user-select: all;
}
</style>
