<template>
  <div class="ext-theme ext-dev">
    <AppSection
      title="Avisos"
      intro="Só aparece com o dev.cmd rodando. No app instalado esta aba não existe."
    >
      <AppCallout v-if="error" tone="bad"
        >Não deu para ler a situação: {{ error }}</AppCallout
      >
      <ul v-if="notices.length" class="ext-dev__notices">
        <li
          v-for="notice in notices"
          :key="notice.id"
          :data-level="notice.level"
        >
          <AppIcon :name="notice.level === 'info' ? 'info' : 'warning'" />
          <div>
            <strong>{{ notice.title }}</strong>
            <span>{{ notice.text }}</span>
          </div>
          <AppButton
            v-if="notice.ask"
            icon="copy"
            label="Copiar pedido"
            :hint="notice.ask"
            @click="copy(notice.ask)"
          />
        </li>
      </ul>
      <AppCallout v-else-if="status" text="Nada pede ação agora." />
      <div class="ext-dev__foot">
        <AppButton
          icon="refresh"
          label="Conferir agora"
          :loading="loading"
          @click="load(true)"
        />
        <span v-if="status">Conferido {{ ago(status.checkedAt) }}</span>
      </div>
    </AppSection>

    <AppSection v-if="status" title="Versões">
      <table class="ext-table ext-dev__versions">
        <thead>
          <tr>
            <th>O quê</th>
            <th>Aqui</th>
            <th>Mais nova</th>
            <th>Situação</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="version in versions" :key="version.id">
            <td>{{ version.label }}</td>
            <td>{{ version.ours ?? "não sei" }}</td>
            <td>{{ version.latest ?? "não sei" }}</td>
            <td>
              <AppBadge
                v-if="version.state === 'behind'"
                tone="warn"
                :label="version.note ?? 'Atrás'"
              />
              <span v-else class="ext-dev__quiet">{{
                version.state === "current" ? "Em dia" : "Sem resposta"
              }}</span>
            </td>
          </tr>
        </tbody>
      </table>
    </AppSection>

    <AppSection v-if="commands.length" title="Comandos">
      <ul class="ext-list">
        <li v-for="command in commands" :key="command.id" class="ext-dev__row">
          <div>
            <strong>{{ command.label }}</strong>
            <span>{{ command.hint }}</span>
          </div>
          <AppButton
            v-if="running && job?.id === command.id"
            icon="stop"
            label="Parar"
            @click="act(stopCommand)"
          />
          <AppButton
            v-else
            icon="play"
            label="Rodar"
            :disabled="running"
            @click="act(() => runCommand(command.id))"
          />
        </li>
        <li class="ext-dev__row">
          <div>
            <strong>/atualizar-patch</strong>
            <span
              >O roteiro inteiro do patch, com a revisão dos textos. Cole no
              Claude Code.</span
            >
          </div>
          <AppButton icon="copy" label="Copiar" @click="copy(PATCH_SKILL)" />
        </li>
      </ul>
      <div v-if="job" class="ext-dev__job">
        <div class="ext-dev__foot" role="status">
          <AppIcon v-if="running" name="spinner" spin />
          <strong :data-state="job.state"
            >{{ job.label }}: {{ outcome }}</strong
          >
          <span>{{ duration }}</span>
          <AppButton
            v-if="!running && job.output"
            class="ext-dev__end"
            icon="copy"
            label="Copiar saída"
            @click="copy(job!.output)"
          />
        </div>
        <pre v-if="job.output" ref="output">{{ job.output }}</pre>
      </div>
    </AppSection>

    <AppSection v-if="status" title="Pendências">
      <table class="ext-table ext-dev__specs">
        <thead>
          <tr>
            <th>Spec</th>
            <th>Pasta</th>
            <th>Situação</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="spec in status.specs" :key="spec.id">
            <td>{{ spec.title }}</td>
            <td class="ext-dev__quiet">{{ spec.id }}</td>
            <td>
              {{ spec.stage === "doing" ? "Em andamento" : "Na fila" }}
            </td>
          </tr>
        </tbody>
      </table>
      <AppCollapsible
        v-if="report"
        icon="note"
        :label="`Último relatório de patch (${ago(report.updatedAt)})`"
      >
        <pre>{{ report.text }}</pre>
      </AppCollapsible>
    </AppSection>

    <AppSection
      title="Estado das telas"
      intro="Uma linha por store. Personagem, liga e build zeram sozinhos na troca; o que está no perfil fica."
    >
      <StoreList />
    </AppSection>
  </div>
</template>

<script lang="ts">
export default { name: "ExtSettingsDev" };
</script>

<script setup lang="ts">
import {
  computed,
  nextTick,
  onMounted,
  onUnmounted,
  ref,
  shallowRef,
} from "vue";
import { DateTime } from "luxon";
import {
  AppBadge,
  AppButton,
  AppCollapsible,
  AppIcon,
  AppCallout,
  AppSection,
} from "@/ext/ui/components";
import { gameData, refreshGameData } from "@/ext/ui/game-data/game-data-store";
import { showToast } from "@/ext/ui/toast/toast-store";
import {
  fetchJob,
  fetchStatus,
  runCommand,
  stopCommand,
  type JobAnswer,
} from "./dev-client";
import type { CommandInfo, JobStatus } from "./job";
import StoreList from "./StoreList.vue";
import { byUrgency, type Status, type Version } from "./status-view.mjs";

/** A situação do projeto e os comandos de quem desenvolve. Nada daqui vai no app instalado. */
const PATCH_SKILL = "/atualizar-patch";
const POLL_MS = 1000;

const status = shallowRef<Status | null>(null);
const error = ref("");
const loading = ref(false);
const commands = shallowRef<CommandInfo[]>([]);
const job = shallowRef<JobStatus | null>(null);
const now = ref(Date.now());
const output = ref<HTMLElement | null>(null);

const running = computed(() => job.value?.state === "running");
const report = computed(() => status.value?.local?.report ?? null);
const notices = computed(() =>
  status.value
    ? byUrgency([
        ...status.value.notices,
        ...(status.value.local?.notices ?? []),
      ])
    : [],
);
/** O jogo instalado só o app sabe, pelo log; a mais nova é a mesma dos dados. */
const versions = computed<Version[]>(() => {
  const list = status.value?.versions ?? [];
  const latest = list.find((value) => value.id === "data")?.latest ?? null;
  const ours = gameData.value?.installed ?? null;
  const state =
    !ours || !latest ? "unknown" : ours === latest ? "current" : "behind";
  return [{ id: "game", label: "Seu jogo", ours, latest, state }, ...list];
});
const outcome = computed(() => {
  const { state, step, failed } = job.value!;

  if (state === "running") {
    return step ?? "rodando";
  }

  if (state === "failed") {
    return `falhou em ${failed.join(", ")}`;
  }

  return state === "passed" ? "terminou sem erro" : "parado";
});
const duration = computed(() => {
  const { startedAt, endedAt } = job.value!;
  const seconds = Math.max(
    0,
    Math.round(((endedAt ?? now.value) - startedAt) / 1000),
  );
  return seconds < 60
    ? `${seconds} s`
    : `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
});

const ago = (iso: string) =>
  DateTime.fromISO(iso).toRelative({ locale: "pt-BR" }) ?? "";

async function load(fresh = false): Promise<void> {
  loading.value = true;

  try {
    status.value = await fetchStatus(fresh);
    error.value = "";
  } catch (failure) {
    error.value = (failure as Error).message;
  } finally {
    loading.value = false;
  }
}

let timer: ReturnType<typeof setTimeout> | undefined;
let gone = false;

function show(answer: JobAnswer): void {
  if (gone) {
    return;
  }

  const ended = running.value && answer.job?.state !== "running";
  commands.value = answer.commands;
  job.value = answer.job;
  now.value = Date.now();
  // Quem subiu para ler o meio da saída continua onde está.
  const box = output.value;

  if (!box || box.scrollHeight - box.scrollTop - box.clientHeight < 40) {
    nextTick(() => {
      output.value?.scrollTo({ top: output.value.scrollHeight });
    });
  }

  clearTimeout(timer);

  if (running.value) {
    timer = setTimeout(() => act(fetchJob), POLL_MS);
  }
  // O comando pode ter mudado os dados ou o relatório.
  else if (ended) {
    load();
  }
}

async function act(request: () => Promise<JobAnswer>): Promise<void> {
  try {
    show(await request());
  } catch (error) {
    showToast({
      severity: "error",
      summary: "O servidor de desenvolvimento não respondeu.",
      detail: (error as Error).message,
    });
  }
}

async function copy(text: string): Promise<void> {
  await navigator.clipboard.writeText(text);
  showToast({ summary: "Copiado" });
}

onMounted(() => {
  load();
  act(fetchJob);
  refreshGameData();
});
onUnmounted(() => {
  gone = true;
  clearTimeout(timer);
});
</script>

<style scoped>
/* Largura zero na conta da janela: uma linha comprida não aperta o menu ao lado. */
.ext-dev {
  width: 0;
  min-width: 100%;
  padding: var(--ext-space-2) var(--ext-space-4);
}
.ext-dev__notices {
  display: grid;
  gap: var(--ext-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-dev__notices > li {
  --tone: var(--ext-muted);
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
  padding: var(--ext-pad-row);
  border-radius: var(--ext-radius);
  background: color-mix(in srgb, var(--tone) 12%, var(--ext-panel));
}
.ext-dev__notices > [data-level="urgent"] {
  --tone: var(--ext-verdict-skip);
  background: color-mix(in srgb, var(--tone) 24%, var(--ext-panel));
}
.ext-dev__notices > [data-level="attention"] {
  --tone: var(--ext-verdict-caution);
}
.ext-dev__notices > li > .ext-icon {
  flex: none;
  color: var(--tone);
  font-size: 1.25rem;
}
.ext-dev__notices > li > div,
.ext-dev__row > div {
  display: grid;
  flex: 1;
  min-width: 0;
  line-height: 1.45;
}
.ext-dev strong {
  font-weight: 600;
}
.ext-dev__notices span,
.ext-dev__row span,
.ext-dev__foot > span,
.ext-dev__quiet {
  color: var(--ext-muted);
}
.ext-dev .ext-button {
  flex: none;
}
.ext-dev__foot {
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
}
.ext-dev__foot [data-state="failed"] {
  color: var(--ext-verdict-skip);
}
.ext-dev__end {
  margin-left: auto;
}
.ext-dev__row {
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
  padding: var(--ext-pad-row);
}
.ext-dev__versions,
.ext-dev__specs {
  margin-top: 0;
}
.ext-dev__job {
  display: grid;
  gap: var(--ext-space-2);
}
.ext-dev pre {
  margin: 0;
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
  font-size: 0.8125rem;
  line-height: 1.5;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
/* Baixa o bastante para não ganhar o botão de voltar ao topo. */
.ext-dev__job pre {
  max-height: 13rem;
  overflow: auto;
}
</style>
