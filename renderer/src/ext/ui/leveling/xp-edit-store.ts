import { ref } from "vue";

/**
 * A faixa de experiência aberta para edição pela tecla dela: o mouse responde só a ela e o resto
 * do overlay não aparece. Voltar ao jogo desliga.
 */
export const xpEditing = ref(false);
