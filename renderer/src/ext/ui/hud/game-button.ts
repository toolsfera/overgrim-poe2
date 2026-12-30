import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  watch,
  type Ref,
} from "vue";
import { Host } from "../../adapters/ee2/ipc";
import { hudButtonWindow } from "@ipc/ext/hud-button";
import { createGameTooltip } from "../tooltip";

/** Lado do botão do canto, em px da tela. */
const CORNER_PX = 28;
const MARGIN_PX = 3;
const STYLE = `
  html, body { margin: 0; overflow: hidden; background: transparent; user-select: none; -webkit-user-select: none; }
  button { position: absolute; box-sizing: border-box; display: grid; place-items: center;
    margin: 0; padding: 0; border: 1px solid; border-radius: 3px; cursor: pointer;
    background: rgb(0 0 0 / 0.01);
    user-select: none; -webkit-user-select: none; }
  button[data-act="corner"] { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 0 4px;
    border-color: transparent; background: rgb(0 0 0 / 0.01); opacity: 0.85; transition: filter 120ms, opacity 120ms; }
  button[data-act="corner"] > * { filter: drop-shadow(0 0 2px #000) drop-shadow(0 0 1px #000); }
  button:not([data-act="corner"], [data-act="wallet"], [data-over], [data-undo], :hover) svg { opacity: 0; }
  button[data-undo]::after { content: ""; position: absolute; right: 0; bottom: 0; left: 0; height: 2px;
    background: currentColor; transform-origin: left; animation: time 5s linear forwards; }
  @keyframes time { to { transform: scaleX(0); } }
  button[data-over], button[data-act="wallet"] { border-color: transparent !important; background: rgb(0 0 0 / 0.01) !important; opacity: 1; box-shadow: none; }
  button:hover { opacity: 1; filter: brightness(1.25); }
  button img { width: 16px; height: 16px; object-fit: contain; display: block; flex-shrink: 0; -webkit-user-drag: none; }
  svg { width: 16px; height: 16px; fill: currentColor; flex-shrink: 0; }
`;

export interface GameButton {
  /** `corner`, ou o texto de `data-tick`/`data-hud-act` do botão da página que este repete. */
  act: string;
  /** Botão transparente posicionado sobre um controle estilizado na página. */
  over?: boolean;
  style: Record<string, string>;
}

/**
 * Botões clicáveis num widget com o overlay fechado: um no canto e um sobre cada `[data-tick]` dele.
 * Vivem numa janelinha própria, que não tira o foco do jogo
 * (`main/src/ext/windowing/hud-button.ts`); `body` é onde desenhá-los.
 */
export function useGameButtons(
  /** Nome do widget: cada um tem a sua janelinha. */
  name: string,
  widget: Ref<HTMLElement | null>,
  live: () => boolean,
  /** O que mexe no lugar do widget ou no que ele mostra. */
  moves: () => unknown,
  /** Só o do canto: o resto do widget está escondido. */
  onlyCorner: () => boolean,
  onClick: (act: string) => void,
  /** Sem o botão do canto: só os `[data-tick]`. */
  options: {
    noCorner?: boolean;
    /** Largura da pílula do canto (ex.: 50 px quando traz ícone do widget + olho). */
    cornerWidth?: () => number;
    /** Expõe `[data-wallet-tab]` do widget como zona clicável `act: "wallet"`. */
    includeWalletTabs?: boolean;
    /** Expõe `[data-hud-act]` como botões transparentes clicáveis durante o jogo. */
    includeHudActions?: boolean;
    /** Posição fixa da pílula do canto quando o widget está escondido no jogo (`onlyCorner`). */
    offCornerRect?: () => {
      left: number;
      top: number;
      width: number;
      height: number;
    } | null;
    /** Só cria o botão flutuante do canto quando o widget está minimizado (`onlyCorner`). */
    cornerOnlyWhenOff?: boolean;
    /** Não copia `[data-tick]` internos (usado pela pílula genérica do Widget). */
    noTicks?: boolean;
    /** O botão sob o mouse, ou nenhum. */
    onHover?: (act: string | undefined) => void;
  } = {},
) {
  const body = shallowRef<HTMLElement | null>(null);
  const buttons = shallowRef<GameButton[]>([]);
  let child: Window | null = null;
  const tooltip = createGameTooltip();
  /** Onde a janelinha começa, na página do overlay. */
  let origin = { x: 0, y: 0 };

  /** A dica do botão (`data-tip`), ao lado do widget quando ele é uma lista em pé: não cobre as linhas. */
  function showTip(button: HTMLElement | null) {
    const text = button?.dataset.tip?.trim();
    const box = widget.value?.getBoundingClientRect();

    if (!button || !text || !box) {
      return tooltip.hide();
    }

    const place = button.getBoundingClientRect();
    const top = place.top + origin.y;

    if (box.height <= box.width / 2) {
      tooltip.show(
        text,
        new DOMRect(place.left + origin.x, top, place.width, place.height),
        "top",
      );
      return;
    }

    const roomLeft = box.left > window.innerWidth - box.right;
    tooltip.show(
      text,
      new DOMRect(box.left, top, box.width, place.height),
      roomLeft ? "left" : "right",
    );
  }

  /** A faixa da direita do widget, do botão mais à esquerda até a borda. */
  function layout() {
    const box = widget.value?.getBoundingClientRect();

    if (!box?.width) {
      return null;
    }

    const cWidth = options.cornerWidth?.() ?? CORNER_PX;
    /** O widget pode dizer onde o olho fica; senão, é no canto de cima, à direita. */
    const slotEl = widget.value!.querySelector("[data-hud-corner]");
    watchCornerLine(slotEl?.parentElement ?? null);
    const slot = slotEl?.getBoundingClientRect();
    const cornerTop =
      box.height < CORNER_PX + 2 * MARGIN_PX
        ? Math.max(0, Math.round(box.top + (box.height - CORNER_PX) / 2))
        : box.top + MARGIN_PX;
    const customOff = onlyCorner() ? options.offCornerRect?.() : null;
    const corner = customOff
      ? { act: "corner", over: false, ...customOff }
      : slot?.width
        ? {
            act: "corner",
            over: false,
            left: slot.left,
            top: slot.top,
            width: slot.width,
            height: slot.height,
          }
        : {
            act: "corner",
            over: false,
            left: box.right - cWidth - MARGIN_PX,
            top: cornerTop,
            width: cWidth,
            height: CORNER_PX,
          };
    const ticks =
      onlyCorner() || options.noTicks
        ? []
        : [...widget.value!.querySelectorAll<HTMLElement>("[data-tick]")].map(
            (el) => {
              const { left, top, width, height } = el.getBoundingClientRect();
              return {
                act: el.dataset.tick!,
                over: false,
                left,
                top,
                width,
                height,
              };
            },
          );
    const hudActions =
      options.includeHudActions && !onlyCorner()
        ? [...widget.value!.querySelectorAll<HTMLElement>("[data-hud-act]")]
            .map((el) => {
              const { left, top, width, height } = el.getBoundingClientRect();
              return {
                act: el.dataset.hudAct!,
                over: true,
                left,
                top,
                width,
                height,
              };
            })
            .filter((right) => right.width > 0 && right.height > 0)
        : [];
    const walletTabs =
      options.includeWalletTabs && !onlyCorner()
        ? [
            ...widget.value!.querySelectorAll<HTMLElement>("[data-wallet-tab]"),
          ].map((el) => {
            const { left, top, width, height } = el.getBoundingClientRect();
            return {
              act: "wallet",
              over: false,
              left,
              top,
              width,
              height,
            };
          })
        : [];
    const includeCorner =
      !options.noCorner && (!options.cornerOnlyWhenOff || onlyCorner());
    const all = includeCorner
      ? [corner, ...ticks, ...hudActions, ...walletTabs]
      : [...ticks, ...hudActions, ...walletTabs];

    if (!all.length) {
      return null;
    }

    const left = Math.floor(Math.min(...all.map((right) => right.left)));
    const top = Math.floor(Math.min(...all.map((right) => right.top)));
    return {
      window: {
        x: window.screenX + left,
        y: window.screenY + top,
        width: Math.ceil(
          Math.max(...all.map((right) => right.left + right.width)) - left,
        ),
        height: Math.ceil(
          Math.max(...all.map((right) => right.top + right.height)) - top,
        ),
      },
      buttons: all.map((right): GameButton => ({
        act: right.act,
        ...(right.over ? { over: true } : {}),
        style: {
          left: `${right.left - left}px`,
          top: `${right.top - top}px`,
          width: `${right.width}px`,
          height: `${right.height}px`,
        },
      })),
    };
  }

  function close() {
    tooltip.hide();
    options.onHover?.(undefined);
    body.value = null;
    child?.close();
    child = null;
  }

  function place() {
    const place = live() ? layout() : null;

    if (!place) {
      return close();
    }

    buttons.value = place.buttons;
    origin = {
      x: place.window.x - window.screenX,
      y: place.window.y - window.screenY,
    };
    Host.sendEvent({
      name: "OVERLAY->MAIN::hud-button",
      payload: { window: hudButtonWindow(name), ...place.window },
    });

    if (child && !child.closed) {
      return;
    }

    child = window.open("about:blank", hudButtonWindow(name), "popup");

    if (!child) {
      return;
    }

    const style = child.document.createElement("style");
    style.textContent = STYLE;
    child.document.head.append(style);
    // Direto no documento: o Vue descarta o clique, porque o relógio dos eventos é o de outra janela.
    child.document.addEventListener("click", (event) => {
      const button = (event.target as Element | null)?.closest("button");
      const act = button?.getAttribute("data-act");

      if (!act) {
        return;
      }

      onClick(act);
      // O clique costuma mudar o que o botão faz: "marcar" vira "desfazer".
      nextTick(() => showTip(button ?? null)).catch(() => undefined);
    });
    child.document.addEventListener("mouseover", (event) => {
      const button =
        (event.target as Element | null)?.closest("button") ?? null;
      options.onHover?.(button?.getAttribute("data-act") ?? undefined);
      showTip(button);
    });
    child.document.documentElement.addEventListener("mouseleave", () => {
      options.onHover?.(undefined);
      tooltip.hide();
    });
    body.value = child.document.body;
  }

  let rafId = 0;

  function schedulePlace() {
    place();

    if (rafId) {
      cancelAnimationFrame(rafId);
    }

    rafId = requestAnimationFrame(() => {
      rafId = 0;
      place();
    });
  }

  const observer = new ResizeObserver(schedulePlace);
  /** A linha que leva o olho cresce por dentro, sem mudar o tamanho do widget: também conta. */
  let cornerLine: Element | null = null;

  function watchCornerLine(line: Element | null) {
    if (line === cornerLine) {
      return;
    }

    if (cornerLine) {
      observer.unobserve(cornerLine);
    }

    if (line) {
      observer.observe(line);
    }

    cornerLine = line;
  }

  const styleObserver = new MutationObserver(schedulePlace);
  onMounted(() => {
    if (widget.value) {
      observer.observe(widget.value);
      const hostWidget = widget.value.closest("[data-wm-widget]");

      if (hostWidget) {
        styleObserver.observe(hostWidget, {
          attributes: true,
          attributeFilter: ["style"],
        });
      }
    }

    // Recarregar a página do overlay deixaria a janelinha órfã na tela.
    window.addEventListener("pagehide", close);
  });
  watch(
    () => [live(), moves(), onlyCorner()],
    () => nextTick(schedulePlace).catch(() => undefined),
    { deep: true, immediate: true },
  );
  onBeforeUnmount(() => {
    if (rafId) {
      cancelAnimationFrame(rafId);
    }

    observer.disconnect();
    styleObserver.disconnect();
    window.removeEventListener("pagehide", close);
    close();
  });
  /** A janelinha não tem as folhas de estilo daqui: as cores da skin vão no próprio botão. */
  const colors = computed(() => {
    if (!body.value || !widget.value) {
      return undefined;
    }

    const skin = getComputedStyle(widget.value);
    const termsOf = (name: string) => skin.getPropertyValue(`--ext-${name}`);
    return {
      gold: termsOf("gold"),
      bronze: termsOf("bronze"),
      glow: termsOf("glow"),
      done: termsOf("verdict-run"),
      line: termsOf("field-line"),
      background: termsOf("panel"),
      raised: termsOf("panel-raised"),
    };
  });
  return { body, buttons, colors, place };
}
