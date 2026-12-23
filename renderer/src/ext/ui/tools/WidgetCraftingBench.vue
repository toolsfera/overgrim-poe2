<script lang="ts">
import { defineComponent, inject, onMounted, type PropType } from "vue";
import type { WidgetManager, WidgetSpec } from "@/web/overlay/interfaces";
import type { Widget as WidgetConfig } from "@/web/overlay/widgets";
import { useOpenWidget } from "../composables/use-open-widget";
import { extKey } from "../i18n";

/**
 * A Bancada Guiada virou parte da Oficina do Item (ext-upgrade). Este tipo fica
 * registrado só para configs salvas com ele: a janela abre a Oficina e se remove.
 * `instances: "single"` a tira do catálogo do menu.
 */
export default defineComponent({
  widget: {
    type: "ext-crafting-bench",
    instances: "single",
    trNameKey: extKey("upgrade.name"),
  } satisfies WidgetSpec,
  props: {
    config: { type: Object as PropType<WidgetConfig>, required: true },
  },
  setup(props) {
    const wm = inject<WidgetManager>("wm")!;
    const open = useOpenWidget();
    onMounted(() => {
      wm.remove(props.config.wmId);
      open?.("ext-upgrade");
    });
    return () => null;
  },
});
</script>
