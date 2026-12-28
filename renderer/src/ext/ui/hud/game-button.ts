import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  watch,
  type Ref,
} from "vue";
import { Host } from "@/web/background/IPC";
import { hudButtonWindow } from "@ipc/ext/hud-button";

/** Lado do botão do canto, em px da tela. */
const CORNER_PX = 28;
const MARGIN_PX = 3;
const STYLE = `
  html, body { margin: 0; overflow: hidden; background: transparent; }
  button { position: absolute; box-sizing: border-box; display: grid; place-items: center;
    margin: 0; padding: 0; border: 1px solid; border-radius: 3px; cursor: pointer; }
  button[data-act="corner"] { display: inline-flex; align-items: center; justify-content: center; gap: 4px; padding: 0 4px; opacity: 0.65; }
  button:not([data-act="corner"], [data-act="wallet"], [data-undo], :hover) svg { opacity: 0; }
  button[data-undo]::after { content: ""; position: absolute; right: 0; bottom: 0; left: 0; height: 2px;
    background: currentColor; transform-origin: left; animation: time 5s linear forwards; }
  @keyframes time { to { transform: scaleX(0); } }
  button[data-over], button[data-act="wallet"] { border-color: transparent !important; background: rgb(0 0 0 / 0.01) !important; opacity: 1; }
  button:hover { opacity: 1; filter: brightness(1.4); }
  button img { width: 16px; height: 16px; object-fit: contain; display: block; flex-shrink: 0; }
  svg { width: 16px; height: 16px; fill: currentColor; flex-shrink: 0; }
`;

export interface GameButton {
  /** `corner`, ou o texto de `data-tick` do botão da página que este repete. */
  act: string;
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
    /** Não copia `[data-tick]` internos (usado pela pílula genérica do Widget). */
    noTicks?: boolean;
    /** O botão sob o mouse, ou nenhum. */
    onHover?: (act: string | undefined) => void;
  } = {},
) {
  const body = shallowRef<HTMLElement | null>(null);
  const buttons = shallowRef<GameButton[]>([]);
  let child: Window | null = null;

  /** A faixa da direita do widget, do botão mais à esquerda até a borda. */
  function layout() {
    const box = widget.value?.getBoundingClientRect();
    if (!box?.width) return null;
    const cWidth = options.cornerWidth?.() ?? CORNER_PX;
    const cornerTop =
      box.height < CORNER_PX + 2 * MARGIN_PX
        ? Math.max(0, Math.round(box.top + (box.height - CORNER_PX) / 2))
        : box.top + MARGIN_PX;
    const corner = {
      act: "corner",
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
              return { act: el.dataset.tick!, left, top, width, height };
            },
          );
    const walletTabs =
      options.includeWalletTabs && !onlyCorner()
        ? [
            ...widget.value!.querySelectorAll<HTMLElement>("[data-wallet-tab]"),
          ].map((el) => {
            const { left, top, width, height } = el.getBoundingClientRect();
            return { act: "wallet", left, top, width, height };
          })
        : [];
    const all = options.noCorner
      ? [...ticks, ...walletTabs]
      : [corner, ...ticks, ...walletTabs];
    if (!all.length) return null;
    const left = Math.floor(Math.min(...all.map((b) => b.left)));
    const top = Math.floor(Math.min(...all.map((b) => b.top)));
    return {
      window: {
        x: window.screenX + left,
        y: window.screenY + top,
        width: Math.ceil(Math.max(...all.map((b) => b.left + b.width)) - left),
        height: Math.ceil(Math.max(...all.map((b) => b.top + b.height)) - top),
      },
      buttons: all.map((b): GameButton => ({
        act: b.act,
        style: {
          left: `${b.left - left}px`,
          top: `${b.top - top}px`,
          width: `${b.width}px`,
          height: `${b.height}px`,
        },
      })),
    };
  }
  function close() {
    options.onHover?.(undefined);
    body.value = null;
    child?.close();
    child = null;
  }
  function place() {
    const at = live() ? layout() : null;
    if (!at) return close();
    buttons.value = at.buttons;
    Host.sendEvent({
      name: "OVERLAY->MAIN::hud-button",
      payload: { window: hudButtonWindow(name), ...at.window },
    });
    if (child && !child.closed) return;
    child = window.open("about:blank", hudButtonWindow(name), "popup");
    if (!child) return;
    const style = child.document.createElement("style");
    style.textContent = STYLE;
    child.document.head.append(style);
    // Direto no documento: o Vue descarta o clique, porque o relógio dos eventos é o de outra janela.
    child.document.addEventListener("click", (e) => {
      const act = (e.target as Element | null)
        ?.closest("button")
        ?.getAttribute("data-act");
      if (act) onClick(act);
    });
    child.document.addEventListener("mouseover", (e) =>
      options.onHover?.(
        (e.target as Element | null)
          ?.closest("button")
          ?.getAttribute("data-act") ?? undefined,
      ),
    );
    child.document.documentElement.addEventListener("mouseleave", () =>
      options.onHover?.(undefined),
    );
    body.value = child.document.body;
  }

  const observer = new ResizeObserver(place);
  onMounted(() => {
    if (widget.value) observer.observe(widget.value);
    // Recarregar a página do overlay deixaria a janelinha órfã na tela.
    window.addEventListener("pagehide", close);
  });
  watch(
    () => [live(), moves(), onlyCorner()],
    () => nextTick(place).catch(() => undefined),
    { deep: true, immediate: true },
  );
  onBeforeUnmount(() => {
    observer.disconnect();
    window.removeEventListener("pagehide", close);
    close();
  });
  /** A janelinha não tem as folhas de estilo daqui: as cores da skin vão no próprio botão. */
  const colors = computed(() => {
    if (!body.value || !widget.value) return undefined;
    const skin = getComputedStyle(widget.value);
    const of = (name: string) => skin.getPropertyValue(`--ext-${name}`);
    return {
      gold: of("gold"),
      done: of("verdict-run"),
      line: of("field-line"),
      background: of("panel"),
    };
  });
  return { body, buttons, colors, place };
}
