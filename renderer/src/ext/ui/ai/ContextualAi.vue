<template>
  <section v-if="enabled" class="ext-context-ai" :data-open="open">
    <ExtButton icon="chat" :aria-expanded="open" @click="open = !open">
      <span>{{ t("context_ai.title") }}</span>
      <ExtIcon
        :name="open ? 'chevron-up' : 'chevron-down'"
        class="ext-context-ai__chevron"
      />
    </ExtButton>

    <div v-if="open" class="ext-context-ai__panel">
      <p v-if="!contextText" class="ext-context-ai__hint">
        {{ t(`context_ai.${topic}.missing`) }}
      </p>
      <template v-else>
        <!-- Perguntas prontas: um clique já pergunta. -->
        <div class="ext-context-ai__chips" role="group">
          <button
            v-for="id in presets[topic]"
            :key="id"
            type="button"
            class="ext-context-ai__chip"
            :data-active="asked === t(`context_ai.${topic}.${id}`)"
            :disabled="busy"
            @click="ask(t(`context_ai.${topic}.${id}`))"
          >
            {{ t(`context_ai.${topic}.${id}`) }}
          </button>
        </div>
        <form
          class="ext-context-ai__custom"
          @submit.prevent="ask(customQuestion)"
        >
          <ExtInput
            v-model="customQuestion"
            :maxlength="AI_QUESTION_LIMIT"
            :placeholder="t('context_ai.question')"
            :aria-label="t('context_ai.question')"
            :disabled="busy"
          />
          <ExtButton
            class="ext-context-ai__send"
            :disabled="busy || !customQuestion.trim()"
            type="submit"
            icon="send"
            icon-only
            :label="t('context_ai.ask')"
          />
        </form>
      </template>

      <p v-if="busy" class="ext-context-ai__hint" role="status">
        <ExtIcon name="spinner" spin />
        {{ t("context_ai.asking") }}
      </p>
      <p v-else-if="error" class="ext-context-ai__error" role="status">
        {{ error }}
      </p>
      <AiAnswerCards v-else-if="answer" :answer="answer" />

      <!-- Conversas salvas: reabrem a resposta sem perguntar de novo. -->
      <div v-if="chats.length" class="ext-context-ai__history">
        <div class="ext-context-ai__history-head">
          <span>{{ t("context_ai.history") }}</span>
          <button
            type="button"
            class="ext-context-ai__clear"
            :title="t('context_ai.history_clear')"
            :aria-label="t('context_ai.history_clear')"
            @click="clear"
          >
            <ExtIcon name="trash" />
          </button>
        </div>
        <ul>
          <li v-for="chat in chats" :key="chat.at">
            <button
              type="button"
              :data-active="answer === chat.answer"
              :disabled="busy"
              @click="show(chat)"
            >
              <span class="ext-context-ai__history-question">{{
                chat.question
              }}</span>
              <small>
                <template v-if="chat.subject">{{ chat.subject }}, </template>
                {{ when(chat.at) }}
              </small>
            </button>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { toolStorageReady } from "../../adapters/host/tool-storage";
import { getSavedConfig } from "@/web/Config";
import { getAddonSettings } from "../../adapters/ee2-config/addon-settings";
import { runAi } from "../../adapters/host/ai-client";
import {
  AI_QUESTION_LIMIT,
  contextualPrompt,
  type AiTopic,
} from "../../core/ai/contextual-answer";
import {
  parseStructuredAnswer,
  type StructuredAnswer,
} from "../../core/ai/structured-answer";
import { useExtI18n } from "../i18n";
import AiAnswerCards from "./AiAnswerCards.vue";
import { aiErrorMessage } from "./ai-feedback";
import { useAiHistory, type AiChat } from "./ai-history";
import { ExtButton, ExtIcon, ExtInput } from "../components";

const presets: Record<AiTopic, string[]> = {
  build: ["priorities", "defenses", "guide"],
  campaign: ["next", "rewards"],
  lore: ["recap", "characters"],
  item: ["fit", "equip", "priorities"],
  workshop: ["plan", "buy", "risks"],
  bases: ["filter", "level"],
};
const props = defineProps<{
  topic: AiTopic;
  context: object | null;
  /** Abre já aberto (ex.: dentro da Oficina, onde a IA é parte do fluxo). */
  initiallyOpen?: boolean;
  /** Do que se fala (ex.: nome do item): marca a conversa salva e a reabre depois. */
  subject?: string;
}>();

const { t, locale } = useExtI18n();
const enabled = computed(() => getAddonSettings(getSavedConfig()).ai.enabled);
const open = ref(Boolean(props.initiallyOpen));
const customQuestion = ref("");
const contextText = computed(() =>
  props.context ? JSON.stringify(props.context) : "",
);
const busy = ref(false);
const asked = ref("");
const answer = ref<StructuredAnswer | null>(null);
const error = ref("");
const { chats, save, clear } = useAiHistory(() => props.topic);

function show(chat: AiChat) {
  asked.value = chat.question;
  answer.value = chat.answer;
  error.value = "";
}
/** Volta à última conversa sobre o mesmo assunto (ex.: o mesmo item). */
function restore() {
  answer.value = null;
  error.value = "";
  asked.value = "";
  const last = props.subject
    ? chats.value.find((chat) => chat.subject === props.subject)
    : undefined;
  if (last) show(last);
}
watch([contextText, enabled, () => props.subject], restore);
toolStorageReady("ai-history")
  .then(() => {
    if (!busy.value && !answer.value) restore();
  })
  .catch(() => undefined);

const when = (at: number) =>
  new Intl.DateTimeFormat(locale.value, {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(at);

async function ask(question: string) {
  if (busy.value || !enabled.value || !contextText.value || !question.trim())
    return;
  const prompt = contextualPrompt(
    question,
    contextText.value,
    locale.value,
    props.topic,
    true,
  );
  const contextAtRequest = contextText.value;
  asked.value = question;
  answer.value = null;
  error.value = "";
  busy.value = true;
  const result = await runAi(prompt);
  busy.value = false;
  if (!enabled.value || contextAtRequest !== contextText.value) return;
  result.match(
    (output) => {
      const parsed = parseStructuredAnswer(output);
      if (parsed.summary || parsed.cards.length) {
        answer.value = parsed;
        save({
          question,
          answer: parsed,
          subject: props.subject,
          at: Date.now(),
        });
      } else error.value = t("context_ai.empty");
    },
    (failure) => (error.value = aiErrorMessage(failure, t)),
  );
}
</script>

<style scoped>
/* Sem margem própria: quem põe o botão na tela é que dá o espaço em volta. */
.ext-context-ai__chevron {
  font-size: 0.75em;
  color: var(--ext-muted);
}
.ext-context-ai__panel {
  display: grid;
  gap: var(--ext-space-2);
  margin-top: var(--ext-space-2);
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-context-ai__chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-1);
}
.ext-context-ai__chip {
  padding: var(--ext-pad-chip);
  border: 1px solid var(--ext-line);
  border-radius: 999px;
  background: transparent;
  color: var(--ext-ink);
  font-size: 0.8125rem;
  text-align: start;
  cursor: pointer;
}
.ext-context-ai__chip:hover:not(:disabled),
.ext-context-ai__chip[data-active="true"] {
  border-color: var(--ext-gold);
  color: var(--ext-gold);
}
.ext-context-ai__chip:disabled {
  cursor: default;
  opacity: var(--ext-dim);
}
.ext-context-ai__custom {
  display: flex;
  gap: var(--ext-space-1);
}
.ext-context-ai__hint {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  margin: 0;
  color: var(--ext-muted);
}
.ext-context-ai__history {
  display: grid;
  gap: var(--ext-space-1);
  padding-top: var(--ext-space-2);
  border-top: 1px solid var(--ext-line);
}
.ext-context-ai__history-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-context-ai__clear {
  padding: var(--ext-space-1);
  background: transparent;
  color: var(--ext-muted);
  cursor: pointer;
}
.ext-context-ai__clear:hover {
  color: var(--ext-verdict-skip);
}
.ext-context-ai__history ul {
  display: grid;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-context-ai__history li button {
  display: flex;
  width: 100%;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--ext-space-3);
  padding: var(--ext-space-1) var(--ext-space-2);
  border-radius: var(--ext-radius);
  background: transparent;
  color: var(--ext-ink);
  text-align: start;
  cursor: pointer;
}
.ext-context-ai__history li button:hover:not(:disabled),
.ext-context-ai__history li button[data-active="true"] {
  background: rgb(255 255 255 / 0.04);
  color: var(--ext-gold);
}
.ext-context-ai__history-question {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ext-context-ai__history small {
  flex: none;
  color: var(--ext-muted);
  font-size: 0.75rem;
}
.ext-context-ai__error {
  margin: 0;
  color: var(--ext-verdict-skip);
  overflow-wrap: anywhere;
}
.ext-context-ai__custom .ext-inputbox {
  flex: 1;
  min-width: 0;
}
</style>
