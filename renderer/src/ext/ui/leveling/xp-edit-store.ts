import { ref } from "vue";
import { defineExtStore } from "../stores/define-ext-store";

export const { xpEditing } = defineExtStore("xp-edit", {
  scope: "session",
  state: () => ({
    /**
     * A faixa de experiência aberta para edição pela tecla dela: o mouse responde só a ela e o
     * resto do overlay não aparece. Voltar ao jogo desliga.
     */
    xpEditing: ref(false),
  }),
});
