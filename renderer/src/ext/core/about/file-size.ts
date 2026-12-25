const MB = 1024 * 1024;

/** Conta como o Windows (1 MB = 1024 KB), para bater com o que o Explorer mostra. */
export function fileSize(bytes: number, locale: string): string {
  const [value, unit, digits] =
    bytes >= 1024 * MB
      ? [bytes / (1024 * MB), "GB", 1]
      : bytes >= 10 * MB
        ? [bytes / MB, "MB", 0]
        : bytes >= MB
          ? [bytes / MB, "MB", 1]
          : [Math.ceil(bytes / 1024), "KB", 0];
  const text = value.toLocaleString(locale === "pt" ? "pt-BR" : "en-US", {
    maximumFractionDigits: digits,
  });
  return `${text} ${unit}`;
}
