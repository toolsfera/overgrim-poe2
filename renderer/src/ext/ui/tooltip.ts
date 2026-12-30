import tippy, { type Instance, type Placement, type Props } from "tippy.js";
import "tippy.js/dist/tippy.css";
import "./theme/tooltip.css";

const HOVER_DELAY_MS = 220;
/** Com mais linhas que isto é lista ou conta, não frase. */
const LONG_LINES = 4;

function normalizeText(value: string | null | undefined): string {
  return (value ?? "").trim().replace(/\s+/g, " ");
}

function isRedundant(anchor: Element, description: string): boolean {
  const text = normalizeText(anchor.textContent);

  if (
    !text ||
    text.toLowerCase() !== normalizeText(description).toLowerCase()
  ) {
    return false;
  }

  return anchor.scrollWidth <= anchor.clientWidth + 2;
}

const HEADING_MAX = 48;

/** Com título à parte ou não: a primeira linha curta, seguida de outras, faz as vezes dele. */
function splitHeading(text: string, title?: string): [string, string] {
  if (title) {
    return [title, text];
  }

  const [first, ...rest] = text.split("\n");
  const named = rest.length > 0 && first.length <= HEADING_MAX;
  return named && !/[.!?]$/.test(first)
    ? [first, rest.join("\n").trim()]
    : ["", text];
}

function render(text: string, title?: string) {
  const content = document.createElement("div");
  const [name, description] = splitHeading(text, title);

  if (name) {
    const heading = document.createElement("div");
    heading.className = "ext-tooltip__heading";
    heading.textContent = name;
    content.append(heading);
  }

  const body = document.createElement("div");
  body.className = "ext-tooltip__description";

  if (description.split("\n").length > LONG_LINES) {
    body.dataset.long = "";
  }

  for (const part of description.split(/\n\s*\n/)) {
    const paragraph = document.createElement("p");
    paragraph.textContent = part;
    body.append(paragraph);
  }

  content.append(body);
  return content;
}

/** A aparência e o lugar são os mesmos em toda dica do app. */
const LOOK: Partial<Props> = {
  appendTo: () => document.body,
  popperOptions: {
    strategy: "fixed",
    modifiers: [
      {
        name: "flip",
        options: {
          fallbackPlacements: ["bottom", "right", "left"],
          padding: 8,
        },
      },
      {
        name: "preventOverflow",
        options: {
          boundary: "viewport",
          padding: 8,
          altAxis: true,
          tether: false,
        },
      },
    ],
  },
  theme: "ext-tooltip",
  trigger: "manual",
  ignoreAttributes: true,
  touch: false,
  animation: false,
  arrow: false,
  delay: 0,
  duration: 0,
  placement: "top",
  offset: [0, 8],
  zIndex: 10000,
  maxWidth: "min(22rem, calc(100vw - 1rem))",
};

/**
 * A dica durante o jogo. O mouse está numa janelinha à parte (hud/game-button.ts), onde só caberia a
 * dica do Windows; esta é desenhada na página do overlay, no lugar que a janelinha informa.
 */
export function createGameTooltip() {
  let popup: Instance | undefined;
  let timer = 0;

  function hide() {
    window.clearTimeout(timer);
    popup?.destroy();
    popup = undefined;
  }

  function show(text: string, rect: DOMRect, placement: Placement) {
    hide();
    timer = window.setTimeout(() => {
      popup = tippy(document.createElement("span"), {
        ...LOOK,
        content: render(text),
        placement,
        getReferenceClientRect: () => rect,
      });
      popup.show();
    }, HOVER_DELAY_MS);
  }

  return { show, hide };
}

export function installTooltips() {
  const events = new AbortController();
  const reference = document.createElement("span");
  let active:
    { anchor: Element; description: string; popup: Instance } | undefined;
  let hoverTimer: number | undefined;
  let pendingAnchor: Element | undefined;

  function cancelPending() {
    if (hoverTimer !== undefined) {
      window.clearTimeout(hoverTimer);
      hoverTimer = undefined;
    }

    pendingAnchor = undefined;
  }

  const contentOf = (anchor: Element, description: string) =>
    render(
      description,
      anchor.getAttribute("data-tooltip-title")?.trim() || undefined,
    );

  const observer = new MutationObserver(() => {
    if (!active) {
      return;
    }

    const description = active.anchor.getAttribute("title");

    if (description === "") {
      return;
    }

    if (!description?.trim()) {
      close();
      return;
    }

    active.description = description;
    active.anchor.setAttribute("title", "");
    active.popup.setContent(contentOf(active.anchor, description.trim()));
  });

  function close() {
    cancelPending();

    if (!active) {
      return;
    }

    observer.disconnect();
    const { anchor, description, popup } = active;
    active = undefined;
    popup.destroy();

    if (anchor.getAttribute("title") === "") {
      anchor.setAttribute("title", description);
    }
  }

  function showFor(anchor: Element) {
    const description = anchor.getAttribute("title");

    if (!description?.trim()) {
      return;
    }

    if (isRedundant(anchor, description)) {
      return;
    }

    anchor.setAttribute("title", "");
    // Keep the positioning reference separate from any popover on the control.
    const popup = tippy(reference, {
      ...LOOK,
      content: contentOf(anchor, description.trim()),
      triggerTarget: anchor,
      getReferenceClientRect: Object.assign(
        () => anchor.getBoundingClientRect(),
        {
          contextElement: anchor,
        },
      ),
    });
    active = { anchor, description, popup };
    observer.observe(anchor, { attributes: true, attributeFilter: ["title"] });
    popup.show();
  }

  function pointTo(target: EventTarget | null, immediate = false) {
    const anchor = target instanceof Element ? target.closest("[title]") : null;

    if (active?.anchor === anchor) {
      return;
    }

    if (!immediate && pendingAnchor === anchor) {
      return;
    }

    close();

    if (!anchor) {
      return;
    }

    const description = anchor.getAttribute("title");

    if (!description?.trim() || isRedundant(anchor, description)) {
      return;
    }

    if (immediate) {
      showFor(anchor);
      return;
    }

    pendingAnchor = anchor;
    hoverTimer = window.setTimeout(() => {
      hoverTimer = undefined;
      const targetAnchor = pendingAnchor;
      pendingAnchor = undefined;

      if (targetAnchor && document.contains(targetAnchor)) {
        showFor(targetAnchor);
      }
    }, HOVER_DELAY_MS);
  }

  const options = { capture: true, signal: events.signal };
  document.addEventListener(
    "pointerover",
    (event) => {
      if (event.pointerType !== "touch") {
        pointTo(event.target, false);
      }
    },
    options,
  );
  document.addEventListener(
    "pointerout",
    (event) => {
      if (event.pointerType !== "touch") {
        pointTo(event.relatedTarget, false);
      }
    },
    options,
  );
  document.addEventListener(
    "focusin",
    (event) => pointTo(event.target, true),
    options,
  );
  document.addEventListener("focusout", close, options);
  document.addEventListener(
    "keydown",
    (event) => {
      cancelPending();

      if (event.key === "Escape") {
        active?.popup.hide();
      }
    },
    options,
  );
  document.addEventListener(
    "pointerdown",
    () => {
      cancelPending();
      active?.popup.hide();
    },
    options,
  );
  document.addEventListener("scroll", close, options);
  window.addEventListener("blur", close, options);

  return () => {
    events.abort();
    close();
  };
}
