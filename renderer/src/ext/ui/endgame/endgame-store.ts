import { reactive } from "vue";
import { isEndgameArea, type EndgameMarks } from "../../core/endgame/progress";
import {
  loadEndgameProgress,
  saveEndgameProgress,
} from "../../adapters/storage/endgame-progress";
import { defineExtStore } from "../stores/define-ext-store";

export const ENDGAME_TABS = [
  "start",
  "objectives",
  "bosses",
  "atlas",
  "ascendancy",
  "tips",
] as const;
export type EndgameTab = (typeof ENDGAME_TABS)[number];

/** O que estava aberto, mantido entre aberturas da janela; outra tela pode escolher o chefe. */
export const { endgameState } = defineExtStore("endgame", {
  scope: "session",
  state: () => ({
    endgameState: reactive({
      tab: "start" as EndgameTab,
      boss: "arbiter-ash",
      mechanic: "conquerors",
    }),
  }),
});

const saved = reactive({ marks: loadEndgameProgress() });
const NONE: EndgameMarks = { done: [], visited: [] };

/** O que foi marcado antes de o log dizer o nome do personagem (`""`) conta para o de agora. */
export function endgameMarks(char: string): EndgameMarks {
  const mine = saved.marks[char] ?? NONE;
  const unnamed = saved.marks[""] ?? NONE;
  return {
    done: [...new Set([...mine.done, ...unnamed.done])],
    visited: [...new Set([...mine.visited, ...unnamed.visited])],
  };
}

function save(char: string, marks: EndgameMarks) {
  saved.marks = { ...saved.marks, [char]: marks };
  saveEndgameProgress(saved.marks);
}

export function setEndgameDone(
  char: string,
  id: string,
  enabled: boolean,
): void {
  // Desmarcar tira também do que ficou sem nome; senão voltaria sozinho.
  for (const owner of enabled ? [char] : new Set([char, ""])) {
    const marks = saved.marks[owner] ?? NONE;
    const rest = marks.done.filter((text) => text !== id);

    if (enabled || rest.length !== marks.done.length) {
      save(owner, { ...marks, done: enabled ? [...rest, id] : rest });
    }
  }
}

/** O personagem entrou numa área (log do jogo, ao vivo ou lido de volta). */
export function visitEndgameZone(char: string, zone: string): void {
  const area = zone.toLowerCase();

  if (!isEndgameArea(area)) {
    return;
  }

  const marks = saved.marks[char] ?? NONE;

  if (marks.visited.includes(area)) {
    return;
  }

  save(char, { ...marks, visited: [...marks.visited, area] });
}
