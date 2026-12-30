import { Host } from "@/web/background/IPC";
import { changesAsJson, nudge, type StyleChange } from "./changes";
import css from "./inspector.css?inline";

/**
 * Inspetor da tela, só no `npm run dev`: passa o mouse para ver as classes e as medidas, clica para
 * prender e muda valores ali mesmo. Nada vai para o código: cada mudança fica guardada neste
 * computador, até quando a tela recarrega, e "Copiar mudanças" leva todas num JSON.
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
const TEXT_LENGTH = 40;
const STORE = "overgrim:inspector-changes";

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

    if (file) {
      return file.replace(/\\/g, "/").replace(/^.*\/src\//, "src/");
    }
  }

  return "";
}

/** O que ficou guardado da última vez; estragado, começa do zero. */
function savedChanges(): Map<string, StyleChange> {
  try {
    return new Map(JSON.parse(localStorage.getItem(STORE) ?? "[]"));
  } catch {
    return new Map();
  }
}

/** Os pais mais próximos, de fora para dentro. */
function parentsOf(el: Element): Element[] {
  const path: Element[] = [];

  for (
    let node = el.parentElement;
    node && node !== document.body && path.length < PATH_LEVELS;
    node = node.parentElement
  ) {
    path.unshift(node);
  }

  return path;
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

  let enabled = false;
  let picked: Element | null = null;
  let everyone = "";
  const changes = savedChanges();
  /** Dois elementos com as mesmas classes não dividem a mesma mudança. */
  const ids = new WeakMap<Element, string>();
  const undo = new Map<string, () => void>();

  const isMine = (event: Event) => event.composedPath().includes(host);

  function outline(el: Element | null) {
    margin.hidden = padding.hidden = !el;

    if (!el) {
      return;
    }

    const box = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    const sides = ["Top", "Right", "Bottom", "Left"] as const;
    const px = (kind: "margin" | "padding") =>
      sides.map((side) =>
        Math.max(0, parseFloat(style[`${kind}${side}`]) || 0),
      );
    const [marginTop, marginRight, marginBottom, marginLeft] = px("margin");
    const place = (
      node: HTMLElement,
      [posX, posY, width, height]: number[],
      widths: number[],
    ) =>
      Object.assign(node.style, {
        left: `${posX}px`,
        top: `${posY}px`,
        width: `${width}px`,
        height: `${height}px`,
        borderWidth: widths.map((value) => `${value}px`).join(" "),
      });
    place(padding, [box.x, box.y, box.width, box.height], px("padding"));
    place(
      margin,
      [
        box.x - marginLeft,
        box.y - marginTop,
        box.width + marginLeft + marginRight,
        box.height + marginTop + marginBottom,
      ],
      [marginTop, marginRight, marginBottom, marginLeft],
    );
  }

  /** "16px (space-4)": diz qual nível de espaço do tema aquele valor é. */
  function withLevel(el: Element, value: string): string {
    const probe = make("div");
    probe.style.cssText = "position:absolute;visibility:hidden";
    el.append(probe);
    const levels = new Map(
      SPACE_LEVELS.map((value) => {
        probe.style.width = `var(--ext-space-${value})`;
        return [getComputedStyle(probe).width, value];
      }),
    );
    probe.remove();
    return value.replace(/[\d.]+px/g, (size) =>
      levels.has(size) ? `${size} (space-${levels.get(size)})` : size,
    );
  }

  function showTip(el: Element, posX: number, posY: number) {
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
    tip.style.left = `${Math.max(4, Math.min(posX + 14, innerWidth - width - 4))}px`;
    tip.style.top = `${posY + 18 + height > innerHeight ? Math.max(4, posY - height - 12) : posY + 18}px`;
  }

  /** Guarda tudo e refaz a folha com as mudanças que valem para uma classe inteira. */
  function save() {
    localStorage.setItem(STORE, JSON.stringify([...changes]));
    sheet.textContent = [...changes.values()]
      .filter(({ everyone: name }) => name)
      .map(
        ({ everyone: name, prop, value }) =>
          `.${CSS.escape(name)} { ${prop}: ${value} !important; }`,
      )
      .join("\n");
    listChanges();
  }

  /** Anota a mudança; voltar ao valor de antes tira a anotação. */
  function record(
    el: Element,
    name: string,
    prop: string,
    before: string,
    value: string,
  ): string {
    if (!ids.has(el)) {
      ids.set(el, crypto.randomUUID());
    }

    const key = `${name || ids.get(el)}|${prop}`;
    const old = changes.get(key);
    const first = old?.before ?? before;

    if (first === value) {
      changes.delete(key);
    } else {
      changes.set(key, {
        // A troca de classes muda o nome do elemento: vale o de quando ele foi mexido.
        selector: old?.selector ?? selectorOf(el),
        inside: parentsOf(el).map(selectorOf).join(" > "),
        text: (el.textContent ?? "")
          .trim()
          .replace(/\s+/g, " ")
          .slice(0, TEXT_LENGTH),
        file: fileOf(el),
        everyone: name,
        prop,
        before: first,
        value,
      });
    }

    return key;
  }

  function forget(keys: string[]) {
    for (const key of keys) {
      undo.get(key)?.();
      undo.delete(key);
      changes.delete(key);
    }

    save();
    outline(null);
    draw();
  }

  const copy = make("button");
  const list = make("div", { className: "changes" });
  copy.addEventListener("click", () => {
    navigator.clipboard
      .writeText(
        changesAsJson(changes.values(), `${innerWidth}x${innerHeight}`),
      )
      .then(() => (copy.textContent = `Copiado (${changes.size})`))
      .catch(() => (copy.textContent = "Não deu para copiar"));
  });

  function listChanges() {
    copy.textContent = `Copiar mudanças (${changes.size})`;
    copy.disabled = !changes.size;
    list.replaceChildren(
      ...[...changes].map(([key, change]) =>
        make(
          "div",
          {},
          make("span", {
            textContent: `${change.everyone ? `.${change.everyone}` : change.selector} · ${change.prop}: ${change.before} → ${change.value}`,
          }),
          make("button", {
            textContent: "×",
            title: "Desfazer esta",
            onclick: () => forget([key]),
          }),
        ),
      ),
    );
  }

  function change(el: HTMLElement, prop: string, value: string) {
    const before = getComputedStyle(el).getPropertyValue(prop);
    const key = record(el, everyone, prop, before, value);

    if (!everyone) {
      const old = el.style.getPropertyValue(prop);

      if (!undo.has(key)) {
        undo.set(key, () => el.style.setProperty(prop, old));
      }

      el.style.setProperty(prop, value, "important");
    }

    save();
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
      if (event.key !== "ArrowUp" && event.key !== "ArrowDown") {
        return;
      }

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

    if (current) {
      button.dataset.on = "";
    }

    button.addEventListener("mouseenter", () => outline(el));
    button.addEventListener("mouseleave", () => outline(null));
    button.addEventListener("click", () => {
      pick(el);
      outline(null);
    });
    return button;
  }

  function draw() {
    panel.hidden = !picked;

    if (!(picked instanceof HTMLElement || picked instanceof SVGElement)) {
      return;
    }

    const el = picked as HTMLElement;
    const classes = make("input", {
      value: classesOf(el).join(" "),
      spellcheck: false,
    });
    classes.addEventListener("change", () => {
      const old = el.getAttribute("class") ?? "";
      const key = record(el, "", "class", old, classes.value);

      if (!undo.has(key)) {
        undo.set(key, () => el.setAttribute("class", old));
      }

      el.setAttribute("class", classes.value);
      save();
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
      if (CSS.supports(newProp.value, newValue.value)) {
        change(el, newProp.value, newValue.value);
      }
    });

    const button = (textContent: string, onclick: () => void) =>
      make("button", { textContent, onclick });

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
        button("Desfazer tudo", () => forget([...changes.keys()])),
        button("Trocar de lado", () => {
          panel.dataset.side = panel.dataset.side === "left" ? "right" : "left";
        }),
        button("Soltar", () => pick(null)),
      ),
      list,
      make("h4", { textContent: "Dentro de" }),
      make(
        "div",
        { className: "tree" },
        ...parentsOf(el).map((node) => branch(node)),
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
    enabled = next;
    toggle.setAttribute("aria-pressed", String(enabled));
    toggle.textContent = enabled ? "Inspecionando (Esc sai)" : "Inspecionar";

    if (!enabled) {
      pick(null);
    }
  }

  toggle.addEventListener("click", () => turn(!enabled));
  // No painel, a pintura cobriria o que se está ajustando.
  panel.addEventListener("pointerenter", () => outline(null));
  addEventListener(
    "pointermove",
    (event) => {
      if (!enabled || isMine(event)) {
        tip.hidden = true;
        return;
      }

      const el = document.elementFromPoint(event.clientX, event.clientY);

      if (!el || el === host) {
        return;
      }

      outline(el);
      showTip(el, event.clientX, event.clientY);
    },
    true,
  );

  // Ligado, o clique prende o elemento e não chega à tela.
  for (const type of MOUSE_EVENTS) {
    addEventListener(
      type,
      (event) => {
        if (!enabled || isMine(event)) {
          return;
        }

        event.preventDefault();
        event.stopImmediatePropagation();
        const { clientX, clientY } = event as MouseEvent;

        if (type === "click") {
          pick(document.elementFromPoint(clientX, clientY));
        }
      },
      true,
    );
  }

  addEventListener(
    "keydown",
    (event) => {
      if (event.ctrlKey && event.shiftKey && event.code === "KeyX") {
        event.preventDefault();
        turn(!enabled);
      } else if (enabled && event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();

        if (picked) {
          pick(null);
        } else {
          turn(false);
        }
      }
    },
    true,
  );
  save();
  // Jogando, com o overlay fechado, o botão não fica na tela.
  Host.onEvent("MAIN->OVERLAY::focus-change", ({ overlay }) => {
    host.hidden = !overlay;

    if (!overlay && enabled) {
      turn(false);
    }
  });
}
