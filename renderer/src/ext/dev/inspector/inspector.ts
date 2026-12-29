import { Host } from "@/web/background/IPC";
import { changesAsCss, nudge, type StyleChange } from "./css-text";
import css from "./inspector.css?inline";

/**
 * Inspetor da tela, só no `npm run dev`: passa o mouse para ver as classes e as medidas, clica para
 * prender e muda valores ali mesmo. Nada é gravado no código: "Copiar mudanças" leva o CSS embora.
 */
const PROPS = [
  "display",
  "gap",
  "padding",
  "margin",
  "width",
  "height",
  "font-size",
  "line-height",
  "color",
  "background-color",
  "border",
  "border-radius",
  "opacity",
  "grid-template-columns",
  "align-items",
  "justify-content",
];
const TIP_PROPS = ["display", "gap", "padding", "margin", "font-size", "color"];
const MOUSE_EVENTS = [
  "pointerdown",
  "pointerup",
  "mousedown",
  "mouseup",
  "click",
  "dblclick",
  "contextmenu",
];
const SPACE_LEVELS = [1, 2, 3, 4, 5];
const PATH_LEVELS = 6;

type VueElement = Element & {
  __vueParentComponent?: { type: { __file?: string } };
};

const make = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Record<string, unknown> = {},
  ...children: Array<Node | string>
) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

const classesOf = (el: Element) => [...el.classList];
const nameOf = (el: Element) =>
  [
    `<${el.tagName.toLowerCase()}>`,
    el.id && `#${el.id}`,
    ...classesOf(el).map((name) => `.${name}`),
  ]
    .filter(Boolean)
    .join("");
const selectorOf = (el: Element) => nameOf(el).replace(/^<([\w-]+)>/, "$1");
function fileOf(el: Element): string {
  for (let node: Element | null = el; node; node = node.parentElement) {
    const file = (node as VueElement).__vueParentComponent?.type.__file;
    if (file) return file.replace(/\\/g, "/").replace(/^.*\/src\//, "src/");
  }
  return "";
}

export function installInspector(): void {
  const host = make("div");
  const root = host.attachShadow({ mode: "open" });
  const toggle = make("button", {
    className: "toggle",
    textContent: "Inspecionar",
    title: "Ctrl+Shift+X",
  });
  const margin = make("div", { className: "margin", hidden: true });
  const padding = make("div", { className: "padding", hidden: true });
  const tip = make("div", { className: "tip", hidden: true });
  const panel = make("div", { className: "panel", hidden: true });
  root.append(
    make("style", { textContent: css }),
    margin,
    padding,
    tip,
    panel,
    toggle,
  );
  document.body.append(host);
  /** As mudanças que valem para todos os elementos de uma classe. */
  const sheet = make("style");
  document.head.append(sheet);

  let on = false;
  let picked: Element | null = null;
  let everyone = "";
  const changes = new Map<string, StyleChange>();
  /** Dois elementos com as mesmas classes não dividem a mesma mudança. */
  const ids = new WeakMap<Element, number>();
  let nextId = 0;
  const undo = new Map<string, () => void>();

  const isMine = (event: Event) => event.composedPath().includes(host);

  function outline(el: Element | null) {
    margin.hidden = padding.hidden = !el;
    if (!el) return;
    const box = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    const sides = ["Top", "Right", "Bottom", "Left"] as const;
    const px = (kind: "margin" | "padding") =>
      sides.map((side) =>
        Math.max(0, parseFloat(style[`${kind}${side}`]) || 0),
      );
    const [mt, mr, mb, ml] = px("margin");
    const place = (
      node: HTMLElement,
      [x, y, w, h]: number[],
      widths: number[],
    ) =>
      Object.assign(node.style, {
        left: `${x}px`,
        top: `${y}px`,
        width: `${w}px`,
        height: `${h}px`,
        borderWidth: widths.map((n) => `${n}px`).join(" "),
      });
    place(padding, [box.x, box.y, box.width, box.height], px("padding"));
    place(
      margin,
      [box.x - ml, box.y - mt, box.width + ml + mr, box.height + mt + mb],
      [mt, mr, mb, ml],
    );
  }

  /** "16px (space-4)": diz qual nível de espaço do tema aquele valor é. */
  function withLevel(el: Element, value: string): string {
    const probe = make("div");
    probe.style.cssText = "position:absolute;visibility:hidden";
    el.append(probe);
    const levels = new Map(
      SPACE_LEVELS.map((n) => {
        probe.style.width = `var(--ext-space-${n})`;
        return [getComputedStyle(probe).width, n];
      }),
    );
    probe.remove();
    return value.replace(/[\d.]+px/g, (size) =>
      levels.has(size) ? `${size} (space-${levels.get(size)})` : size,
    );
  }

  function showTip(el: Element, x: number, y: number) {
    const style = getComputedStyle(el);
    const box = el.getBoundingClientRect();
    tip.replaceChildren(
      make("div", { className: "name", textContent: nameOf(el) }),
      make("div", {
        className: "size",
        textContent: `${Math.round(box.width)} × ${Math.round(box.height)} px`,
      }),
      ...TIP_PROPS.map((prop) =>
        make("div", {
          textContent: `${prop}: ${withLevel(el, style.getPropertyValue(prop))}`,
        }),
      ),
      make("div", { className: "file", textContent: fileOf(el) }),
    );
    tip.hidden = false;
    const { width, height } = tip.getBoundingClientRect();
    tip.style.left = `${Math.max(4, Math.min(x + 14, innerWidth - width - 4))}px`;
    tip.style.top = `${y + 18 + height > innerHeight ? Math.max(4, y - height - 12) : y + 18}px`;
  }

  function writeSheet() {
    sheet.textContent = [...changes.values()]
      .filter(({ selector }) => selector.startsWith("."))
      .map(
        ({ selector, prop, value }) =>
          `${selector} { ${prop}: ${value} !important; }`,
      )
      .join("\n");
  }

  function change(el: HTMLElement, prop: string, value: string) {
    if (!ids.has(el)) ids.set(el, nextId++);
    const selector = everyone ? `.${everyone}` : selectorOf(el);
    const key = `${everyone || ids.get(el)}|${prop}`;
    const before =
      changes.get(key)?.before ?? getComputedStyle(el).getPropertyValue(prop);
    changes.set(key, { selector, file: fileOf(el), prop, before, value });
    if (everyone) {
      undo.set(key, () => undefined);
      writeSheet();
    } else {
      const old = el.style.getPropertyValue(prop);
      if (!undo.has(key)) undo.set(key, () => el.style.setProperty(prop, old));
      el.style.setProperty(prop, value, "important");
    }
    outline(el);
  }

  function valueInput(el: HTMLElement, prop: string) {
    const input = make("input", {
      value: getComputedStyle(el).getPropertyValue(prop),
      spellcheck: false,
    });
    const apply = () => {
      change(el, prop, input.value);
      input.dataset.changed = "";
    };
    input.addEventListener("input", apply);
    // Setas mudam o número sob o cursor; com Shift, de 10 em 10; com Alt, de 0,1.
    input.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
      event.preventDefault();
      const caret = input.selectionStart ?? 0;
      const step = event.shiftKey ? 10 : event.altKey ? 0.1 : 1;
      input.value = nudge(
        input.value,
        caret,
        event.key === "ArrowUp" ? step : -step,
      );
      input.setSelectionRange(caret, caret);
      apply();
    });
    return input;
  }

  function branch(el: Element, current = false) {
    const button = make("button", { textContent: nameOf(el) });
    if (current) button.dataset.on = "";
    button.addEventListener("mouseenter", () => outline(el));
    button.addEventListener("mouseleave", () => outline(picked));
    button.addEventListener("click", () => pick(el));
    return button;
  }

  function draw() {
    panel.hidden = !picked;
    if (!(picked instanceof HTMLElement || picked instanceof SVGElement))
      return;
    const el = picked as HTMLElement;
    const path: Element[] = [];
    for (
      let node = el.parentElement;
      node && node !== document.body && path.length < PATH_LEVELS;
      node = node.parentElement
    )
      path.unshift(node);

    const classes = make("input", {
      value: classesOf(el).join(" "),
      spellcheck: false,
    });
    classes.addEventListener("change", () => {
      el.setAttribute("class", classes.value);
      draw();
    });

    const scope = make(
      "select",
      {},
      make("option", { value: "", textContent: "Só neste elemento" }),
      ...classesOf(el).map((name) =>
        make("option", { value: name, textContent: `Em todos os .${name}` }),
      ),
    );
    scope.value = classesOf(el).includes(everyone) ? everyone : "";
    everyone = scope.value;
    scope.addEventListener("change", () => (everyone = scope.value));

    const newProp = make("input", { placeholder: "propriedade" });
    const newValue = make("input", { placeholder: "valor" });
    newValue.addEventListener("input", () => {
      if (CSS.supports(newProp.value, newValue.value))
        change(el, newProp.value, newValue.value);
    });

    const button = (textContent: string, onclick: () => void) =>
      make("button", { textContent, onclick });
    const copy = button("Copiar mudanças", () => {
      navigator.clipboard
        .writeText(changesAsCss([...changes.values()]))
        .then(() => (copy.textContent = `Copiado (${changes.size})`))
        .catch(() => (copy.textContent = "Não deu para copiar"));
    });

    panel.replaceChildren(
      make(
        "div",
        {},
        make("div", { className: "name", textContent: nameOf(el) }),
        make("div", { className: "file", textContent: fileOf(el) }),
      ),
      make(
        "div",
        { className: "row" },
        copy,
        button("Desfazer tudo", () => {
          for (const restore of undo.values()) restore();
          undo.clear();
          changes.clear();
          writeSheet();
          outline(el);
          draw();
        }),
        button("Trocar de lado", () => {
          panel.dataset.side = panel.dataset.side === "left" ? "right" : "left";
        }),
        button("Soltar", () => pick(null)),
      ),
      make("h4", { textContent: "Dentro de" }),
      make(
        "div",
        { className: "tree" },
        ...path.map((node) => branch(node)),
        branch(el, true),
      ),
      make("h4", { textContent: `Filhos (${el.children.length})` }),
      make(
        "div",
        { className: "tree" },
        ...[...el.children].map((node) => branch(node)),
      ),
      make("h4", { textContent: "Classes" }),
      classes,
      make("h4", { textContent: "Aplicar" }),
      scope,
      make(
        "div",
        { className: "props" },
        ...PROPS.flatMap((prop) => [
          make("label", { textContent: prop }),
          valueInput(el, prop),
        ]),
        newProp,
        newValue,
      ),
    );
  }

  function pick(el: Element | null) {
    picked = el;
    tip.hidden = true;
    outline(el);
    draw();
  }

  function turn(next: boolean) {
    on = next;
    toggle.setAttribute("aria-pressed", String(on));
    toggle.textContent = on ? "Inspecionando (Esc sai)" : "Inspecionar";
    if (!on) pick(null);
  }

  toggle.addEventListener("click", () => turn(!on));
  addEventListener(
    "pointermove",
    (event) => {
      if (!on || isMine(event)) {
        tip.hidden = true;
        return;
      }
      const el = document.elementFromPoint(event.clientX, event.clientY);
      if (!el || el === host) return;
      outline(el);
      showTip(el, event.clientX, event.clientY);
    },
    true,
  );
  // Ligado, o clique prende o elemento e não chega à tela.
  for (const type of MOUSE_EVENTS)
    addEventListener(
      type,
      (event) => {
        if (!on || isMine(event)) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        const { clientX, clientY } = event as MouseEvent;
        if (type === "click") pick(document.elementFromPoint(clientX, clientY));
      },
      true,
    );
  addEventListener(
    "keydown",
    (event) => {
      if (event.ctrlKey && event.shiftKey && event.code === "KeyX") {
        event.preventDefault();
        turn(!on);
      } else if (on && event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (picked) pick(null);
        else turn(false);
      }
    },
    true,
  );
  // Jogando, com o overlay fechado, o botão não fica na tela.
  Host.onEvent("MAIN->OVERLAY::focus-change", ({ overlay }) => {
    host.hidden = !overlay;
    if (!overlay && on) turn(false);
  });
}
