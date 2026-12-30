import { offerUndo } from "../toast/toast-store";
import { readonly, shallowRef, watch } from "vue";
import type { ClientLogEvent, LoadZoneEvent } from "@ipc/types";
import { fetchCurrentCharacter } from "../../adapters/host/build-files-client";
import { useToolStorage } from "../../adapters/host/tool-storage";
import {
  normalizeMapSessions,
  SESSION_HISTORY_LIMIT,
  type MapSessionStorage,
} from "../../adapters/storage/map-sessions";
import {
  enterManualMap,
  newMapSession,
  resumeSession,
  setMapOutcome,
  settleSession,
  trackMapEvent,
  type MapOutcome,
  type MapSession,
  type SessionCurrency,
} from "../../core/reference/map-session";
import { defineExtStore } from "../stores/define-ext-store";

const saved = useToolStorage<MapSessionStorage>("map-session", {
  active: null,
  history: [],
});
let currentArea: LoadZoneEvent | null = null;
let character = "";
let lastLog: ClientLogEvent | null = null;
let saving = false;
const { data } = defineExtStore("map-session", {
  scope: "session",
  state: () => ({ data: shallowRef(normalizeMapSessions(saved.value)) }),
  onReset: () => {
    currentArea = null;
    character = "";
    lastLog = null;
  },
  stored: ["map-session"],
});
export const mapSessions = readonly(data);
watch(
  saved,
  (value) => {
    if (!saving && !data.value.active?.segment) {
      data.value = normalizeMapSessions(value);
    }
  },
  { flush: "sync" },
);

function persist(time = Date.now()) {
  const active = data.value.active;
  saving = true;
  saved.value = {
    ...data.value,
    active: active ? settleSession(active, time) : null,
  };
  saving = false;
}

function updateActive(active: MapSession | null) {
  data.value = { ...data.value, active };
  persist();
}

function usingCurrentArea(session: MapSession, time: number) {
  return currentArea
    ? trackMapEvent(session, { ...currentArea, ts: time })
    : session;
}

/**
 * Quem está jogando, para contar só as mortes dele. O log só diz o nome ao subir de
 * nível, o que é raro no endgame: sem nome ainda, busca a última subida no fim do log.
 */
async function identifyCharacter() {
  if (character) {
    return;
  }

  const result = await fetchCurrentCharacter();

  if (character || result.isErr()) {
    return;
  }

  const live = result.value;

  if (!live.ok || !live.enabled || !live.character) {
    return;
  }

  character = live.character.name;
  const active = data.value.active;

  if (active && !active.character) {
    updateActive({ ...active, character });
  }
}

export function startMapSession(currency: SessionCurrency) {
  if (data.value.active) {
    return;
  }

  const now = Date.now();
  updateActive(usingCurrentArea(newMapSession(now, currency, character), now));
  identifyCharacter().catch(() => undefined);
}

export function pauseMapSession() {
  const session = data.value.active;

  if (session?.segment) {
    updateActive(settleSession(session, Date.now()));
  }
}

export function resumeMapSession() {
  const session = data.value.active;

  if (!session || session.segment) {
    return;
  }

  const now = Date.now();
  updateActive(
    usingCurrentArea(
      resumeSession(
        { ...session, character: character || session.character },
        now,
      ),
      now,
    ),
  );
  identifyCharacter().catch(() => undefined);
}

export function finishMapSession() {
  const before = data.value;
  const session = before.active;

  if (!session) {
    return;
  }

  const endedAt = Date.now();
  data.value = {
    active: null,
    history: [
      { session: settleSession(session, endedAt), endedAt },
      ...data.value.history,
    ].slice(0, SESSION_HISTORY_LIMIT),
  };
  persist(endedAt);
  offerUndo("session", () => {
    data.value = before;
    persist();
  });
}

export function recordManualMap(label: string) {
  const session = data.value.active;
  const area = label.trim().slice(0, 100);

  if (session?.segment && area) {
    updateActive(enterManualMap(session, Date.now(), area));
  }
}

export function markMapOutcome(id: number, outcome: MapOutcome) {
  const session = data.value.active;

  if (session) {
    updateActive(setMapOutcome(session, id, outcome, Date.now()));
  }
}

export function recordSessionValue(field: "loot" | "cost", amount: number) {
  const session = data.value.active;

  if (!session || !Number.isFinite(amount) || amount <= 0) {
    return;
  }

  const total = session[field] + amount;

  if (Number.isFinite(total)) {
    updateActive({ ...session, [field]: total });
  }
}

export function trackSessionLog(event: ClientLogEvent) {
  if (
    event.type !== "load-zone" &&
    event.type !== "level-up" &&
    event.type !== "player-death" &&
    event.type !== "game-start" &&
    event.type !== "login"
  ) {
    return;
  }

  if (!Number.isFinite(event.ts)) {
    return;
  }

  // O botão de reler o Client.txt do EE2 pode reenviar eventos antigos.
  if (
    lastLog &&
    (event.ts < lastLog.ts ||
      (event.ts === lastLog.ts && event.ms < lastLog.ms))
  ) {
    return;
  }

  if (
    lastLog &&
    event.ts === lastLog.ts &&
    event.ms === lastLog.ms &&
    event.type === lastLog.type
  ) {
    return;
  }

  lastLog = event;

  if (event.type === "load-zone") {
    currentArea = event;
  }

  if (event.type === "level-up") {
    character = event.charName;
  }

  if (event.type === "game-start" || event.type === "login") {
    currentArea = null;
  }

  const session = data.value.active;

  if (!session || !session.segment) {
    return;
  }

  const next = trackMapEvent(session, event);

  if (next !== session) {
    updateActive(next);
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => {
    if (data.value.active?.segment) {
      persist();
    }
  });
}
