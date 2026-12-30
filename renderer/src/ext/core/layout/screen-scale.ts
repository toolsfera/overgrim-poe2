/** Daqui para cima (notebook de 1920 px com o Windows em 125%) tudo cabe no tamanho normal. */
const ROOMY_HEIGHT = 850;
/** Menor que isto, o texto miúdo fica difícil de ler. */
const MIN_SCALE = 0.85;

/** Quanto encolher letras e ícones para o menu e o painel caberem numa tela baixa. */
export function scaleFor(height: number): number {
  if (!height) {
    return 1;
  }

  return Math.min(1, Math.max(MIN_SCALE, height / ROOMY_HEIGHT));
}
