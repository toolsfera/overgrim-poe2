import { defineComponent, h, inject, type Component, type PropType } from "vue";
import Widget from "../../adapters/ee2/WidgetFrame";
import type {
  WidgetManager,
  WidgetSpec,
  Anchor,
  Widget as WidgetConfig,
} from "../../adapters/ee2/overlay";
import AppWindowFrame from "../layouts/AppWindowFrame.vue";
import { extKey } from "../i18n";

export function createToolWidget(type: string, name: string, panel: Component) {
  return defineComponent({
    widget: {
      type,
      instances: "multi",
      trNameKey: extKey(name),
    } satisfies WidgetSpec,
    props: {
      config: {
        type: Object as PropType<WidgetConfig & { anchor: Anchor }>,
        required: true,
      },
    },
    setup(props) {
      const wm = inject<WidgetManager>("wm")!;

      if (props.config.wmFlags[0] === "uninitialized") {
        props.config.anchor = { pos: "tc", x: 50, y: 10 };
        props.config.wmFlags = ["invisible-on-blur"];
        wm.show(props.config.wmId);
      }

      return () =>
        h(
          Widget,
          { config: props.config, moveHandles: "corners" },
          {
            default: () => h(AppWindowFrame, null, { default: () => h(panel) }),
          },
        );
    },
  });
}
