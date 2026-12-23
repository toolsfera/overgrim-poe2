import { formatNumber, useExtI18n } from "../i18n";

/** "+42%", "−3,5%": uma casa só abaixo de dez, onde ela ainda diz alguma coisa. */
export function useGainText(): (gain: number) => string {
  const { locale } = useExtI18n();
  return (gain) => {
    const size = Math.abs(gain);
    const shown = size < 10 ? Math.round(size * 10) / 10 : Math.round(size);
    return `${gain < 0 ? "−" : "+"}${formatNumber(shown, locale.value)}%`;
  };
}
