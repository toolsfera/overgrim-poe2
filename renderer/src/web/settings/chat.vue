<template>
  <div class="ext-theme ext-settings">
    <ExtSection :title="t('ext.settings.page.commands')">
      <div
        v-for="(command, idx) in commands"
        :key="idx"
        class="ext-settings__command"
      >
        <span class="ext-settings__unit"
          ><ExtInput v-model.trim="command.text" /><unsaved-dot
            :obj="command"
            k="text"
        /></span>
        <hotkey-input v-model="command.hotkey" /><unsaved-dot
          :obj="command"
          k="hotkey"
          class="!ml-0"
        />
        <ExtSwitch v-model="command.send"
          >{{ t("settings.chat_cmd_send")
          }}<unsaved-dot :obj="command" k="send"
        /></ExtSwitch>
        <ExtButton
          small
          icon-only
          variant="ghost"
          icon="trash"
          :label="t('Remove')"
          @click="removeCommand(idx)"
        />
      </div>
      <div class="ext-settings__unit">
        <ExtButton
          icon="plus"
          :label="t('settings.chat_cmd_add')"
          @click="addComand"
        />
        <!-- [ext] comando removido também é alteração -->
        <unsaved-dot :dirty="commandsChanged" />
      </div>
    </ExtSection>
  </div>
</template>

<script lang="ts">
import { defineComponent, computed } from "vue";
import { useI18n } from "vue-i18n";
import {
  ExtButton,
  ExtInput,
  ExtSection,
  ExtSwitch,
} from "@/ext/ui/components"; // [ext]
import { configProp } from "./utils";
import { isListChanged } from "@/ext/ui/settings/unsaved/unsaved-store"; // [ext]
import HotkeyInput from "./HotkeyInput.vue";

export default defineComponent({
  name: "settings.chat",
  components: { HotkeyInput, ExtButton, ExtInput, ExtSection, ExtSwitch },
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
