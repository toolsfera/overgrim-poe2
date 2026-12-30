import { shallowRef } from "vue";
import type { IpcEventPayload } from "@ipc/types";
import {
  itemPlace,
  type ItemPlace,
} from "../../core/build-checker/cursor-place";
import { defineExtStore } from "../stores/define-ext-store";

const { last } = defineExtStore("item-place", {
  scope: "character",
  state: () => ({
    last: shallowRef<{ text: string; place?: ItemPlace }>(),
  }),
});

/** Guarda onde estava o item copiado; um item vindo da busca do app não está em lugar nenhum. */
export function noteItemPlace(
  entry: IpcEventPayload<"MAIN->CLIENT::item-text">,
): void {
  last.value = {
    text: entry.clipboard,
    place: entry.item
      ? undefined
      : itemPlace(
          {
            x: entry.position.x - window.screenX,
            y: entry.position.y - window.screenY,
          },
          { width: window.innerWidth, height: window.innerHeight },
        ),
  };
}

export function placeOf(rawText: string): ItemPlace | undefined {
  return last.value?.text === rawText ? last.value.place : undefined;
}
