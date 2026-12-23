<template>
  <!-- [ext] sem tela própria: conta as rolagens e entrega ao painel do addon -->
  <slot :rolls="rollCount" :seen="seen" :last="lastMods" :error="errMessage" />
</template>

<script lang="ts">
import { computed, defineComponent, ref, shallowRef, watch } from "vue";
import { itemLines, modLabel } from "@/ext/adapters/ee2-item/rare-input"; // [ext]
import { ParsedModifier } from "@/parser/advanced-mod-desc";
import { parseClipboard, ParsedItem } from "@/parser";
import { buildCsvString, diffItem, LibraryWidget } from "./widget";
import { ok } from "neverthrow";
import { Host, MainProcess } from "@/web/background/IPC";
import { AppConfig } from "../Config";

export default defineComponent({
  name: "SingleItemSession",
  props: {
    libEnabled: {
      type: Boolean,
      required: true,
    },
    inSession: {
      type: Boolean,
      required: true,
    },
  },
  setup(props) {
    const item = ref<ParsedItem | null>(null);
    const itemModsDiff = ref<{
      added: ParsedModifier[];
      removed: ParsedModifier[];
    }>({ added: [], removed: [] });
    const rollCount = shallowRef<number>(0);
    const errMessage = ref<string | null>(null);
    // [ext] quantas vezes cada mod entrou na sessão, pelo texto que o jogo mostra
    const seen = shallowRef<Map<string, number>>(new Map());
    const lastMods = shallowRef<string[]>([]);
    function countMods(current: ParsedItem, added: ParsedModifier[]) {
      const lines = itemLines(current);
      lastMods.value = added.map((mod) =>
        // Sem os números, "+17 de vida" e "+20 de vida" são o mesmo mod.
        modLabel(mod, lines).replace(/\d+(?:[.,]\d+)?/g, "#"),
      );
      const next = new Map(seen.value);
      for (const text of lastMods.value) {
        next.set(text, (next.get(text) ?? 0) + 1);
      }
      seen.value = next;
    }
    const widget = computed(() => AppConfig<LibraryWidget>("library")!);

    watch(
      () => props.inSession,
      (curr) => {
        if (curr) {
          seen.value = new Map();
          lastMods.value = [];
          rollCount.value = 0;
        } else {
          item.value = null;
          errMessage.value = null;
        }
      },
    );

    watch(
      item,
      (curr, prev) => {
        if (!curr) return;

        itemModsDiff.value = diffItem(curr, prev);

        buildCsvString(
          curr,
          widget.value.selectedProfile,
          itemModsDiff.value.added,
          itemModsDiff.value.removed,
          {
            columnOpts: widget.value.profiles[widget.value.selectedProfile],
          },
        )
          .andThen((text) => {
            Host.sendEvent({
              name: "CLIENT->MAIN::write-data",
              payload: {
                action: "log-item",
                text,
              },
            });
            rollCount.value++;
            countMods(curr as ParsedItem, itemModsDiff.value.added);
            return ok(null);
          })
          .mapErr((err) => {
            errMessage.value = err;
            console.warn(err);
          });
      },
      { deep: true },
    );

    MainProcess.onEvent("MAIN->CLIENT::item-text", (e) => {
      if (e.target !== "log-item") return;
      if (!props.libEnabled) return;
      if (!props.inSession) return;

      performance.mark("log-item-event");
      const res = parseClipboard(e.clipboard);
      if (res.isErr()) {
        errMessage.value = res.error;
        item.value = null;
        return;
      }
      item.value = res.value;
      performance.mark("log-item-parsed");
    });

    return {
      rollCount,
      seen,
      lastMods,
      errMessage,
    };
  },
});
</script>
