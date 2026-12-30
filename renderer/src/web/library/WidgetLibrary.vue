<template>
  <Widget
    :config="config"
    :removable="false"
    edit-mode="settings"
    move-handles="corners"
  >
    <!-- [ext] painel do addon; quem lê o item e grava continua sendo o SingleItemSession -->
    <AppWindowFrame corners-only>
      <single-item-session
        v-slot="{ rolls, seen, last, error }"
        :in-session="inSession"
        :lib-enabled="libEnabled"
      >
        <roll-log-panel
          v-model:name="sessionName"
          :enabled="libEnabled"
          :in-session="inSession"
          :hotkey="config.logItemKey"
          :rolls="rolls"
          :seen="seen"
          :last="last"
          :error="error || errMessage"
          @enable="enableLibrary"
          @start="startSession"
          @stop="endSession"
        />
      </single-item-session>
    </AppWindowFrame>
  </Widget>
</template>

<script lang="ts">
import {
  computed,
  defineComponent,
  PropType,
  ref,
  shallowRef,
  watch,
} from "vue";

import Widget from "@/web/overlay/Widget.vue";
import { WidgetSpec } from "@/web/overlay/interfaces";
import { ColumnOpts, getHeader, LibraryWidget } from "./widget";
import { Host } from "@/web/background/IPC";
import { AppConfig, pushHostConfig, saveConfig } from "@/web/Config";
import AppWindowFrame from "@/ext/ui/layouts/AppWindowFrame.vue"; // [ext]
import RollLogPanel from "@/ext/ui/floating/RollLogPanel.vue"; // [ext]
import SingleItemSession from "./SingleItemSession.vue";

function startSessionHost(name: string, header: string) {
  Host.sendEvent({
    name: "CLIENT->MAIN::write-data",
    payload: {
      action: "session",
      start: true,
      name,
      header,
    },
  });
}
function endSessionHost() {
  Host.sendEvent({
    name: "CLIENT->MAIN::write-data",
    payload: {
      action: "session",
      start: false,
    },
  });
}

export default defineComponent({
  widget: {
    type: "library",
    trNameKey: "ext.tooltips.library_widget", // [ext] nome no tooltip do menu
    instances: "single",
    initInstance: (): LibraryWidget => {
      return {
        wmId: 0,
        wmType: "library",
        wmTitle: "{icon=fa-book}",
        wmWants: "hide",
        wmZorder: null,
        wmFlags: ["invisible-on-blur", "menu::skip"],
        anchor: {
          pos: "tl",
          x: 20,
          y: 20,
        },
        logItemKey: null,
        libraryOutputPath: null,
        selectedProfile: "chaos",
        profiles: {
          chaos: {
            refName: true,
            itemLevel: true,
            rarity: true,
            sockets: true,
            mods: true,
            addedMods: true,
            removedMods: true,
            keep: {
              explicit: true,
              implicit: false,
              enchant: false,
              augment: false,
            },
            modOpts: {
              name: true,
              tier: true,
              roll: true,
              ref: true,
              type: true,
              generation: true,
            },
          },
        },
      };
    },
  } satisfies WidgetSpec,
  components: { AppWindowFrame, RollLogPanel, Widget, SingleItemSession },
  props: {
    config: {
      type: Object as PropType<LibraryWidget>,
      required: true,
    },
  },
  setup(props) {
    const libEnabled = computed(
      () => AppConfig().enableAlphas && AppConfig().alphas.includes("library"),
    );

    const inSession = shallowRef<boolean>(false);

    const sessionName = shallowRef<string>(
      AppConfig().language === "pt" ? "craft" : "rolls",
    );
    const sessionType = shallowRef<string>(props.config.selectedProfile);
    const currentOpts = ref<ColumnOpts>(props.config.profiles.chaos);
    const errMessage = shallowRef<string | null>();

    watch(libEnabled, (curr) => {
      if (!curr) {
        endSessionHost();
        inSession.value = false;
      }
    });

    // update selected options when user changes settings for profiles or switches profiles
    watch(
      props.config.profiles,
      () => {
        currentOpts.value = props.config.profiles[sessionType.value];
      },
      { deep: true },
    );
    watch(sessionType, () => {
      currentOpts.value = props.config.profiles[sessionType.value];
    });

    function startSession() {
      const header = getHeader(sessionType.value);

      if (header.isErr()) {
        errMessage.value = header.error;
        return;
      }
      startSessionHost(sessionName.value, header.value);
      inSession.value = true;
      props.config.wmFlags = props.config.wmFlags.filter(
        (f) => f !== "invisible-on-blur",
      );
    }
    function endSession() {
      endSessionHost();
      inSession.value = false;
      if (!props.config.wmFlags.includes("invisible-on-blur")) {
        props.config.wmFlags.push("invisible-on-blur");
      }
    }

    // [ext] liga o recurso daqui, sem procurar nas configurações gerais
    function enableLibrary() {
      const config = AppConfig();
      config.enableAlphas = true;
      if (!config.alphas.includes("library")) config.alphas.push("library");
      saveConfig();
      pushHostConfig();
    }

    return {
      enableLibrary,
      startSession,
      endSession,
      libEnabled,
      inSession,
      sessionName,
      sessionType,
      currentOpts,
      errMessage,
    };
  },
  beforeUnmount() {
    endSessionHost();
  },
});
</script>
