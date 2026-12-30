import { defineComponent, h } from "vue";
import { splitModValues } from "../../core/crafting/mod-values";

/** Texto de mod com os valores em destaque (`.ext-mod-val`), como no jogo. */
export default defineComponent({
  name: "ExtModValueText",
  props: { text: { type: String, required: true } },
  setup(props) {
    return () =>
      splitModValues(props.text).map((value) =>
        value.value
          ? h("span", { class: "ext-mod-val" }, value.text)
          : value.text,
      );
  },
});
