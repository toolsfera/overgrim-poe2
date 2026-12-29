<template>
  <widget
    :config="config"
    edit-mode="inline"
    move-handles="corners"
    v-slot="{ isMoving, isEditing }"
  >
    <!-- [ext] no visual do addon -->
    <AppWindowFrame corners-only>
      <NotepadPanel
        :config="config"
        edit-mode="inline"
        :editing="isEditing"
        :moving="isMoving"
        @title="config.wmTitle = $event"
        @body="config.notepadBody = $event"
        @size="config.notepadSize = $event"
      />
    </AppWindowFrame>
  </widget>
</template>

<script lang="ts">
import { defineComponent, PropType, inject } from "vue";
import Widget from "@/web/overlay/Widget.vue";
import {
  WidgetManager,
  WidgetSpec,
  NotepadWidget,
} from "@/web/overlay/interfaces";
import AppWindowFrame from "@/ext/ui/layouts/AppWindowFrame.vue"; // [ext]
import NotepadPanel from "@/ext/ui/floating/NotepadPanel.vue"; // [ext]

enum WidgetWidth {
  Small = 0,
  Medium = 1,
  Large = 2,
}

export default defineComponent({
  widget: {
    type: "notepad",
    instances: "multi",
    trNameKey: "notepad.name",
  } satisfies WidgetSpec,
  components: { Widget, AppWindowFrame, NotepadPanel },
  props: {
    config: {
      type: Object as PropType<NotepadWidget>,
      required: true,
    },
  },
  setup(props) {
    const wm = inject<WidgetManager>("wm")!;

    if (props.config.wmFlags[0] === "uninitialized") {
      const config = props.config;
      config.anchor = {
        pos: "tl",
        x: Math.random() * (5 - 1) + 1,
        y: Math.random() * (12 - 8) + 16,
      };
      config.wmTitle = "Notepad";
      config.notepadBody = "";
      config.wmFlags = ["invisible-on-blur"];
      config.notepadSize = WidgetWidth.Medium;
      wm.show(config.wmId);
    }

    return {};
  },
});
</script>
