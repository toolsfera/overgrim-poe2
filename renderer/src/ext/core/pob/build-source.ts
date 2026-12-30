import { BUILD_SITES, type BuildSite } from "@ipc/ext/build-links";

/** Sites cuja página, de guia ou de personagem, não traz a build no endereço: ela sai de um botão de lá. */
const GUIDE_SITES: Array<{ label: string; link: RegExp }> = [
  { label: "Maxroll", link: /^https?:\/\/(?:www\.)?maxroll\.gg\//i },
  { label: "Mobalytics", link: /^https?:\/\/(?:www\.)?mobalytics\.gg\//i },
  { label: "poe.ninja", link: /^https?:\/\/(?:www\.)?poe2?\.ninja\//i },
];

export type BuildSource =
  /** Link de um site que guarda o código: `url` é host + caminho do código puro. */
  | { kind: "link"; site: BuildSite["label"]; url: string }
  /** Página de guia ou de personagem: falta o código que o próprio site exporta. */
  | { kind: "guide-page"; site: string }
  | { kind: "xml"; xml: string }
  | { kind: "code"; code: string }
  /** Texto do `.build` que o build planner do jogo lê. */
  | { kind: "plan"; json: string }
  | { kind: "unknown" };

const HOSTS = [
  ...BUILD_SITES.map((site) => site.link),
  ...GUIDE_SITES.map((text) => text.link),
];

/** O navegador esconde o `https://`, e há quem copie com `www.`: os dois viram o endereço completo. */
function fullLink(text: string): string {
  const link = text.replace(/^(?:https?:\/\/)?(?:www\.)?/i, "https://");
  return HOSTS.some((host) => host.test(link)) ? link : text;
}

/** Descobre o que foi colado no campo de build, para o jogador não ter de escolher. */
export function detectBuildSource(input: string): BuildSource {
  const text = fullLink(input.trim());

  if (/^https?:\/\//i.test(text)) {
    for (const site of BUILD_SITES) {
      const id = site.link.exec(text)?.[1];

      if (id) {
        return {
          kind: "link",
          site: site.label,
          url: `${site.host}${site.path(id)}`,
        };
      }
    }

    const guide = GUIDE_SITES.find((site) => site.link.test(text));
    return guide
      ? { kind: "guide-page", site: guide.label }
      : { kind: "unknown" };
  }

  if (/^(?:<\?xml[^>]*>\s*)?<PathOfBuilding2?\b/.test(text)) {
    return { kind: "xml", xml: text };
  }

  if (text.startsWith("{")) {
    return { kind: "plan", json: text };
  }

  if (/^[\w+/-]{40,}=*$/.test(text.replace(/\s+/g, ""))) {
    return { kind: "code", code: text };
  }

  return { kind: "unknown" };
}
