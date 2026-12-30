import {
  computed,
  effectScope,
  nextTick,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  watch,
  type Ref,
  type ShallowRef,
} from "vue";
import { AppConfig } from "../../adapters/ee2/config";
import type { Anchor, Widget } from "../../adapters/ee2/overlay";
import {
  edgePadding,
  getAddonSettings,
  setAddonSettings,
} from "../../adapters/ee2-config/addon-settings";
import {
  arrangeWindows,
  stackByWidth,
  topBand,
  type Obstacle,
} from "../../core/layout/arrange-windows";
import { inTopRow, topRow } from "../../core/layout/dock-space";
import {
  GAP_PX,
  type Box,
  type Size,
  type Spot,
} from "../../core/layout/free-spot";
import { MENU_SELECTOR } from "../dock/beside-menu";
import { overlayOpenedByHotkey, stripBox } from "../dock/dock-store";

/**
 * "Ímã" entre as janelas soltas do overlay: a que abre por cima de outra (ou do menu, do painel de
 * abas, do aviso da build) vai para o vão livre mais perto. O lugar salvo só muda quando o
 * jogador arrasta; sem conflito, a janela volta para ele.
 */

/** Solta com Alt em cima de outra: o jogador quer assim. */
const OVERLAP_FLAG = "ext-overlap";
/** Ocupa a faixa do topo do espaço livre, com a largura toda; arrastar tira a marca. */
export const BAND_FLAG = "ext-band";
/** Quem vira faixa ao clicar em "Organizar janelas". */
const BAND_TYPE = "ext-campaign-now";
/** O que se abre por tecla própria tem lugar próprio ao lado do item: não conta como obstáculo. */
const IGNORED = new Set([
  "price-check",
  "item-check",
  "delve-grid",
  "settings",
]);
/** Tudo que ocupa lugar na tela com o overlay aberto. */
export const OCCUPIED_SELECTOR =
  "[data-wm-widget], .ext-dock, .ext-step, .ext-side-panel, .ext-decider";
/** O que fica por cima das janelas: nada pode ir parar atrás. */
const COVERS_SELECTOR = `${MENU_SELECTOR}, .ext-step`;
/** Rodadas no mesmo quadro; mais que isto, duas janelas estão se empurrando. */
const MAX_ROUNDS = 5;

type PlacedWidget = Widget & { anchor: Anchor };

interface LooseWindow {
  /** Sempre a de agora: salvar as configurações troca os objetos, e o antigo não vale mais. */
  config: () => PlacedWidget;
  el: HTMLElement;
  /** Tamanho que ela tem quando nada a aperta. */
  natural: Size;
  /** Ordem de abertura: a que chegou depois é que se ajeita. */
  order: number;
  spot: ShallowRef<Spot | null>;
}

const loose = new Set<LooseWindow>();
const watched = new Set<Element>();
let dragging = false;
let sequence = 0;
let rounds = 0;

/** O que o painel de abas precisa saber das janelas soltas para abrir espaço para elas. */
export const looseLayout = shallowRef<{
  /** Onde cada uma quer ficar. */
  windows: readonly Box[];
  /** Altura da que está em faixa; 0 sem ela. */
  band: number;
}>({ windows: [], band: 0 });

function publishLayout(shown: readonly LooseWindow[], screen: Size) {
  const isBand = ({ config }: LooseWindow) =>
    config().wmFlags.includes(BAND_FLAG);
  const next = {
    windows: shown
      .filter(
        (window) =>
          !isBand(window) && !window.config().wmFlags.includes(OVERLAP_FLAG),
      )
      .map((window) => wantedBox(window, screen)),
    band: shown.find(isBand)?.natural.height ?? 0,
  };
  const flat = ({ windows, band }: typeof looseLayout.value) => [
    band,
    ...windows.flatMap((window) => [
      window.left,
      window.top,
      window.right,
      window.bottom,
    ]),
  ];
  const now = flat(next);
  const before = flat(looseLayout.value);

  if (
    now.length !== before.length ||
    now.some((value, i) => Math.abs(value - before[i]) >= 1)
  ) {
    looseLayout.value = next;
  }
}

/** O painel ocupa a largura toda que as janelas soltas deixam. */
function dockFills(): boolean {
  const { dock, dockFill, dockPos } = getAddonSettings(AppConfig()).layout;
  return dock && dockFill && !dockPos;
}

const PART: Record<string, number> = { t: 0, l: 0, c: 0.5, b: 1, r: 1 };

/** A tela sem o respiro das bordas: as contas do ímã são todas dentro dela. */
const innerScreen = (): Size => ({
  width: window.innerWidth - 2 * edgePadding(),
  height: window.innerHeight - 2 * edgePadding(),
});
const innerBox = ({ left, top, right, bottom }: Box): Box => {
  const edge = edgePadding();
  return {
    left: left - edge,
    top: top - edge,
    right: right - edge,
    bottom: bottom - edge,
  };
};

/** Dá o lugar à janela, de volta às medidas da tela inteira. */
function give({ spot }: LooseWindow, inner: Spot | null) {
  const edge = edgePadding();
  const next = inner && {
    ...inner,
    left: inner.left + edge,
    top: inner.top + edge,
  };

  if (!sameSpot(spot.value, next)) {
    spot.value = next;
  }
}

function wantedBox({ config, natural }: LooseWindow, screen: Size): Box {
  const { pos, x: posX, y: posY } = config().anchor;
  const edge = edgePadding();
  const index = (percent: number, total: number, part: number, own: number) =>
    (percent / 100) * (total + 2 * edge) - edge - part * own;
  const left = index(posX, screen.width, PART[pos[1]], natural.width);
  const top = index(posY, screen.height, PART[pos[0]], natural.height);
  return {
    left,
    top,
    right: left + natural.width,
    bottom: top + natural.height,
  };
}

/** O tamanho sem o aperto do vão: no lado em que ela encosta no limite, vale o que já tinha. */
function measure(window: LooseWindow, rect: DOMRect) {
  const spot = window.spot.value;
  const axis = (now: number, before: number, max?: number) =>
    max !== undefined && now >= max - 1 ? Math.max(now, before) : now;
  window.natural = {
    width: axis(rect.width, window.natural.width, spot?.maxWidth),
    height: axis(rect.height, window.natural.height, spot?.maxHeight),
  };
}

const sameSpot = (left: Spot | null, right: Spot | null) =>
  left === right ||
  (!!left &&
    !!right &&
    left.fill === right.fill &&
    (["left", "top", "maxWidth", "maxHeight"] as const).every(
      (key) => Math.abs(left[key] - right[key]) < 1,
    ));

function arrange(): void {
  if (dragging) {
    return;
  }

  if (!overlayOpenedByHotkey.value) {
    for (const window of loose) {
      window.spot.value = null;
    }

    return;
  }

  if (rounds === 0) {
    requestAnimationFrame(() => {
      const cut = rounds > MAX_ROUNDS;
      rounds = 0;

      // Parou no meio: termina no quadro seguinte, em vez de deixar pela metade.
      if (cut) {
        arrange();
      }
    });
  }

  if (++rounds > MAX_ROUNDS) {
    return;
  }

  const { shown, windows, taken, screen } = readScreen();
  const spots = arrangeWindows(windows, taken, screen);
  shown.forEach((window, i) => give(window, spots[i]));
}

/** As janelas soltas à vista, na ordem de abertura, e o que já ocupa a tela em volta delas. */
function readScreen() {
  const screen = innerScreen();
  const ordered = [...loose].sort((left, right) => left.order - right.order);
  const taken: Obstacle[] = [];

  for (const el of document.querySelectorAll<HTMLElement>(OCCUPIED_SELECTOR)) {
    if (!watched.has(el)) {
      watched.add(el);
      observer.observe(el);
    }

    if (IGNORED.has(el.dataset.wmType ?? "")) {
      continue;
    }

    // [ext] Camada fixa do jogo (HUD) não ocupa vaga nem quebra o Organizar janelas do overlay.
    if (el.hasAttribute("data-ext-hud")) {
      continue;
    }

    if (ordered.some((window) => window.el === el)) {
      continue;
    }

    const rect = el.getBoundingClientRect();

    if (!rect.width || !rect.height) {
      continue;
    }

    taken.push({ ...innerBox(rect), covers: el.matches(COVERS_SELECTOR) });
  }

  const shown = ordered.filter((window) => {
    const rect = window.el.getBoundingClientRect();

    if (!rect.width || !rect.height) {
      return false;
    }

    measure(window, rect);
    return true;
  });
  publishLayout(shown, screen);
  placeBand(shown, taken, screen);
  const windows = shown.map((window) => ({
    wanted: wantedBox(window, screen),
    free: window.config().wmFlags.includes(OVERLAP_FLAG),
  }));
  return { shown, windows, taken, screen };
}

/** Põe a janela da faixa no topo do espaço livre; para as outras, ela vira obstáculo. */
function placeBand(shown: LooseWindow[], taken: Obstacle[], screen: Size) {
  const index = shown.findIndex((window) =>
    window.config().wmFlags.includes(BAND_FLAG),
  );

  if (index < 0) {
    return;
  }

  const band = shown[index];
  const others = shown.filter(
    (window) =>
      window !== band && !window.config().wmFlags.includes(OVERLAP_FLAG),
  );
  const below = others.filter(
    (other) => !inTopRow(wantedBox(other, screen), screen),
  );
  // Sem coluna livre ao lado do painel, a faixa fica na fileira do menu, em cima dele.
  const onTop = dockFills() && !below.length;
  const dock = document.querySelector(".ext-dock")?.getBoundingClientRect();
  const spot = topBand(
    onTop && dock?.height
      ? [
          ...taken,
          {
            left: 0,
            right: screen.width,
            top: innerBox(dock).top,
            bottom: screen.height,
          },
          ...others.map((other) => wantedBox(other, screen)),
        ]
      : taken,
    screen,
    below.map((window) => window.natural.height),
  );

  if (!spot) {
    return;
  }

  shown.splice(index, 1);
  give(band, spot);
  taken.push({
    left: spot.left,
    top: spot.top,
    right: spot.left + spot.maxWidth,
    bottom: spot.top + Math.min(band.natural.height, spot.maxHeight),
    covers: true,
  });
}

const observer = new ResizeObserver(() => {
  for (const el of watched) {
    if (!el.isConnected) {
      watched.delete(el);
      observer.unobserve(el);
    }
  }

  arrange();
});

let started = false;

/** Uma vez só: mudou o que está aberto, onde está ou o tamanho da tela, arruma de novo. */
function start() {
  if (started) {
    return;
  }

  started = true;
  window.addEventListener("resize", arrange);
  effectScope(true).run(() => {
    watch(
      () => [
        overlayOpenedByHotkey.value,
        stripBox.value,
        getAddonSettings(AppConfig()).layout,
        edgePadding(),
        AppConfig().widgets.map((widget) => [
          widget.wmWants,
          widget.wmFlags.length,
          Object.values((widget as PlacedWidget).anchor ?? {}).join(),
        ]),
      ],
      () => nextTick(arrange).catch(() => undefined),
      { deep: true, flush: "post" },
    );
    // Outro respiro nas bordas: a fileira do menu inteira muda de lugar, e é arrumada de novo.
    watch(edgePadding, () => {
      const { windows, band } = looseLayout.value;
      const screen = innerScreen();

      if (!windows.length || !windows.every((box) => inTopRow(box, screen))) {
        return;
      }

      nextFrame()
        .then(nextFrame)
        .then(() => dockFills() && stackBesideMenu(band > 0))
        .catch(() => undefined);
    });
  });
}

/** O lugar que o ímã deu vira o salvo. */
function keep({ config, spot }: Pick<LooseWindow, "config" | "spot">) {
  if (!spot.value || spot.value.fill) {
    return;
  }

  const { anchor } = config();
  anchor.pos = "tl";
  anchor.x = (spot.value.left / window.innerWidth) * 100;
  anchor.y = (spot.value.top / window.innerHeight) * 100;
}

/** Todas na fileira do menu, se couberem: o painel fica com a largura toda embaixo. */
async function stackBesideMenu(hasBand: boolean): Promise<boolean> {
  const rect = document.querySelector(MENU_SELECTOR)?.getBoundingClientRect();
  const screen = innerScreen();

  // O aviso da build, quando está aberto, já ocupa essa fileira.
  if (!rect?.width || rect.top > screen.height / 2 || stripBox.value) {
    return false;
  }

  const menu = innerBox(rect);
  const windows = [...loose].filter(
    ({ el, config }) =>
      el.getBoundingClientRect().width && !config().wmFlags.includes(BAND_FLAG),
  );
  const side = menu.left > screen.width - menu.right ? "right" : "left";
  const spots = topRow(
    windows.map((window) => window.natural),
    side === "left"
      ? { left: menu.right + GAP_PX, right: screen.width }
      : { left: 0, right: menu.left - GAP_PX },
    side,
    screen,
    hasBand,
  );

  if (!spots) {
    return false;
  }

  windows.forEach((window, i) => {
    give(window, { ...spots[i], maxWidth: 0, maxHeight: 0 });
    keep(window);
    window.spot.value = null;
  });
  await nextTick();
  arrange();
  return true;
}

const nextFrame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/**
 * O botão "Organizar janelas": menu no canto mais perto, painel de abas preso na lateral e as
 * janelas soltas empilhadas no espaço livre, da mais larga para a mais estreita, com a Campanha
 * agora numa faixa em cima. Desfaz o que um arrasto sem querer bagunçou.
 */
export async function organizeWindows(): Promise<void> {
  const config = AppConfig();
  const menu = config.widgets.find((widget) => widget.wmType === "menu") as
    PlacedWidget | undefined;
  const menuBox = document
    .querySelector(MENU_SELECTOR)
    ?.getBoundingClientRect();

  if (menu && menuBox?.width) {
    const right = (menuBox.left + menuBox.right) / 2 > window.innerWidth / 2;
    const bottom = (menuBox.top + menuBox.bottom) / 2 > window.innerHeight / 2;
    menu.anchor.pos = `${bottom ? "b" : "t"}${right ? "r" : "l"}`;
    menu.anchor.x = right ? 100 : 0;
    menu.anchor.y = bottom ? 100 : 0;
  }

  const settings = getAddonSettings(config);

  if (settings.layout.dockPos) {
    setAddonSettings(config, {
      ...settings,
      layout: { ...settings.layout, dockPos: null },
    });
  }

  let hasBand = false;

  for (const { config: live } of loose) {
    const widget = live();
    widget.wmFlags = widget.wmFlags.filter((flag) => flag !== OVERLAP_FLAG);
    const isBand: boolean =
      !hasBand && widget.wmType === BAND_TYPE && widget.wmWants === "show";

    if (isBand && !widget.wmFlags.includes(BAND_FLAG)) {
      widget.wmFlags.push(BAND_FLAG);
    }

    hasBand ||= isBand;
  }

  // O painel mede o menu depois que ele muda; só então dá para arrumar o resto.
  await nextFrame();
  await nextFrame();

  if (hasBand) {
    // Mais larga, a faixa fica mais baixa: mede de novo antes de empilhar embaixo dela.
    readScreen();
    await nextFrame();
    await nextFrame();
  }

  if (dockFills() && (await stackBesideMenu(hasBand))) {
    return;
  }

  const { shown, windows, taken, screen } = readScreen();
  const { order, spots } = stackByWidth(windows, taken, screen);

  // A ordem de abertura passa a ser a da pilha: se uma crescer, as de baixo é que descem.
  for (const i of order) {
    shown[i].order = ++sequence;
  }

  shown.forEach((window, i) => {
    give(window, spots[i]);
    keep(window);
  });
}

export function useWindowMagnet(
  config: () => PlacedWidget,
  el: Ref<HTMLElement | null>,
  docked: Ref<boolean>,
) {
  const spot = shallowRef<Spot | null>(null);
  const self: LooseWindow = {
    config,
    el: undefined as unknown as HTMLElement,
    natural: { width: 0, height: 0 },
    order: 0,
    spot,
  };
  /** Janela que só existe com o overlay aberto; o que fica sobre o jogo tem lugar escolhido. */
  const joins = computed(
    () =>
      !docked.value &&
      config().wmType !== "menu" &&
      !IGNORED.has(config().wmType) &&
      typeof config().wmZorder !== "string" &&
      config().wmFlags.includes("invisible-on-blur"),
  );

  function enroll() {
    loose.delete(self);
    spot.value = null;

    if (!joins.value || !el.value) {
      return;
    }

    self.el = el.value;
    loose.add(self);
    start();
    arrange();
  }

  onMounted(enroll);
  watch(joins, () => nextTick(enroll).catch(() => undefined));
  watch(
    () => config().wmWants,
    (wants) => {
      if (wants === "show") {
        self.order = ++sequence;
      }
    },
    { immediate: true, flush: "sync" },
  );
  onBeforeUnmount(() => {
    loose.delete(self);
    nextTick(arrange).catch(() => undefined);
  });

  const keepSpot = () => keep(self);

  return {
    spot,
    keepSpot,
    startDrag() {
      dragging = true;
      spot.value = null;
    },
    /** Soltou: se cobre outra, encaixa no vão mais perto e fica lá. Com Alt, fica onde soltou. */
    endDrag(overlap: boolean) {
      dragging = false;

      if (!loose.has(self)) {
        return;
      }

      const target = config();
      target.wmFlags = target.wmFlags.filter(
        (flag) => flag !== OVERLAP_FLAG && flag !== BAND_FLAG,
      );

      if (overlap) {
        target.wmFlags.push(OVERLAP_FLAG);
      }

      self.order = ++sequence;
      // O painel de abas abre espaço para ela no quadro seguinte; só então o lugar vale.
      nextTick(arrange)
        .then(nextFrame)
        .then(nextFrame)
        .then(keepSpot)
        .catch(() => undefined);
    },
  };
}
