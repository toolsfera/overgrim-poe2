const amount = 1024 * 1024;

/** Conta como o Windows (1 MB = 1024 KB), para bater com o que o Explorer mostra. */
export function fileSize(bytes: number, locale: string): string {
  const [value, unit, digits] =
    bytes >= 1024 * amount
      ? [bytes / (1024 * amount), "GB", 1]
      : bytes >= 10 * amount
        ? [bytes / amount, "MB", 0]
        : bytes >= amount
          ? [bytes / amount, "MB", 1]
          : [Math.ceil(bytes / 1024), "KB", 0];
  const text = value.toLocaleString(locale === "pt" ? "pt-BR" : "en-US", {
    maximumFractionDigits: digits,
  });
  return `${text} ${unit}`;
}
