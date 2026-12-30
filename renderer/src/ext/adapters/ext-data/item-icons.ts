/**
 * Ícones que faltam nos dados do EE2. O arquivo é gerado por
 * `dev/game-data/build-item-icons.mjs` e só tem endereços: o do CDN do jogo quando outra
 * base usa a mesma arte, ou a arte publicada pelo RePoE.
 */
interface IconFile {
  host: string;
  /** Espaço de nomes do EE2 (`ITEM`, `UNIQUE`, `GEM`) → nome em inglês → endereço ou arte. */
  icons: Record<string, Record<string, string> | undefined>;
}

let file: IconFile | undefined;

/** Sem o arquivo o app segue como antes, com os mesmos ícones faltando. */
export async function loadItemIcons(baseUrl: string): Promise<void> {
  if (file) {
    return;
  }

  try {
    const res = await fetch(`${baseUrl}ext-data/reference/item-icons.json`);

    if (res.ok) {
      file = (await res.json()) as IconFile;
    }
  } catch (error) {
    console.warn("item icons", error);
  }
}

/** Ícone do arquivo, também para os nomes que o EE2 não conhece. */
export function extraIcon(namespace: string, name: string): string | undefined {
  const icon = file?.icons[namespace]?.[name];

  if (!icon) {
    return undefined;
  }

  return icon.startsWith("https://") ? icon : `${file!.host}${icon}.webp`;
}

/** Preenche o ícone de um item que veio sem ele; os outros passam intactos. */
export function withItemIcon<
  T extends { namespace: string; refName: string; icon: string },
>(item: T): T {
  if (item.icon?.startsWith("https://")) {
    return item;
  }

  const icon = extraIcon(item.namespace, item.refName);

  if (icon) {
    item.icon = icon;
  }

  return item;
}
