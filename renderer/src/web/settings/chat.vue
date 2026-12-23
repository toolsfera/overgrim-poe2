<template>
  <div class="max-w-md p-2">
    <div class="mb-4 flex flex-col gap-y-4">
      <div
        class="flex flex-col gap-y-1"
        v-for="(command, idx) in commands"
        :key="idx"
      >
        <div class="flex items-center">
          <input
            v-model.trim="command.text"
            class="font-poe block w-full rounded bg-gray-900 px-1"
          />
          <unsaved-dot :obj="command" k="text" />
        </div>
        <div class="flex items-center gap-x-2">
          <ui-toggle v-model="command.send" class="ml-1"
            >{{ t("settings.chat_cmd_send")
            }}<unsaved-dot :obj="command" k="send"
          /></ui-toggle>
          <button @click="removeCommand(idx)" class="ml-auto text-gray-500">
            {{ t("Remove") }}
          </button>
          <hotkey-input v-model="command.hotkey" class="w-48" />
          <unsaved-dot :obj="command" k="hotkey" class="!ml-0" />
        </div>
      </div>
    </div>
    <div class="flex items-center">
      <button
        @click="addComand"
        class="flex items-baseline rounded bg-gray-900 px-2 py-1 leading-none"
      >
        <i class="fas fa-plus mr-1"></i> {{ t("settings.chat_cmd_add") }}
      </button>
      <!-- [ext] comando removido também é alteração -->
      <unsaved-dot :dirty="commandsChanged" />
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, computed } from "vue";
import { useI18n } from "vue-i18n";
import UiToggle from "@/web/ui/UiToggle.vue";
import { configProp } from "./utils";
import { isListChanged } from "@/ext/ui/settings/unsaved/unsaved-store"; // [ext]
import HotkeyInput from "./HotkeyInput.vue";

export default defineComponent({
  name: "settings.chat",
  components: { HotkeyInput, UiToggle },
  props: configProp(),
  setup(props) {
    const { t } = useI18n();

    return {
      t,
      commands: computed(() => props.config.commands),
      commandsChanged: computed(() => isListChanged(props.config.commands)), // [ext]
      addComand() {
        props.config.commands.push({
          text: "",
          hotkey: null,
          send: true,
        });
      },
      removeCommand(idx: number) {
        props.config.commands.splice(idx, 1);
      },
    };
  },
});
</script>
