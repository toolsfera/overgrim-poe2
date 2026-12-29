import tippy, { type Instance } from "tippy.js";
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

  function render(anchor: Element, description: string) {
    const content = document.createElement("div");
    const customTitle = anchor.getAttribute("data-tooltip-title")?.trim();
    if (customTitle) {
      const heading = document.createElement("div");
      heading.className = "ext-tooltip__heading";
      heading.textContent = customTitle;
      content.append(heading);
    }

    const body = document.createElement("div");
    body.className = "ext-tooltip__description";
    if (description.split("\n").length > LONG_LINES) body.dataset.long = "";
    for (const text of description.split(/\n\s*\n/)) {
      const paragraph = document.createElement("p");
      paragraph.textContent = text;
      body.append(paragraph);
    }
    content.append(body);
    return content;
  }

  const observer = new MutationObserver(() => {
    if (!active) return;
    const description = active.anchor.getAttribute("title");
    if (description === "") return;
    if (!description?.trim()) {
      close();
      return;
    }
    active.description = description;
    active.anchor.setAttribute("title", "");
    active.popup.setContent(render(active.anchor, description.trim()));
  });

  function close() {
    cancelPending();
    if (!active) return;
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
    if (!description?.trim()) return;
    if (isRedundant(anchor, description)) return;

    anchor.setAttribute("title", "");
    // Keep the positioning reference separate from any popover on the control.
    const popup = tippy(reference, {
      content: render(anchor, description.trim()),
      appendTo: () => document.body,
      triggerTarget: anchor,
      getReferenceClientRect: Object.assign(
        () => anchor.getBoundingClientRect(),
        {
          contextElement: anchor,
        },
      ),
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
    });
    active = { anchor, description, popup };
    observer.observe(anchor, { attributes: true, attributeFilter: ["title"] });
    popup.show();
  }

  function pointTo(target: EventTarget | null, immediate = false) {
    const anchor = target instanceof Element ? target.closest("[title]") : null;
    if (active?.anchor === anchor) return;
    if (!immediate && pendingAnchor === anchor) return;
    close();

    if (!anchor) return;
    const description = anchor.getAttribute("title");
    if (!description?.trim() || isRedundant(anchor, description)) return;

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
      if (event.pointerType !== "touch") pointTo(event.target, false);
    },
    options,
  );
  document.addEventListener(
    "pointerout",
    (event) => {
      if (event.pointerType !== "touch") pointTo(event.relatedTarget, false);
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
      if (event.key === "Escape") active?.popup.hide();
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
