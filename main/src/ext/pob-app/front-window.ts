import type koffi from "koffi";

const SW_RESTORE = 9;
/** Qualquer programa que abrir a seguir pode vir para a frente. */
const ASFW_ANY = 0xffffffff;

interface User32 {
  next: (after: unknown) => unknown;
  pidOf: (window: unknown) => number;
  visible: (window: unknown) => boolean;
  minimized: (window: unknown) => boolean;
  show: (window: unknown, command: number) => boolean;
  focus: (window: unknown) => boolean;
  allow: (pid: number) => boolean;
}

let api: User32 | null | undefined;

/** O Windows só deixa mudar a janela da frente quem recebeu o último clique: aqui, o do botão. */
async function user32(): Promise<User32 | null> {
  if (api !== undefined) {
    return api;
  }

  try {
    const { default: ffi } = (await import("koffi")) as {
      default: typeof koffi;
    };
    const lib = ffi.load("user32.dll");
    const find = lib.func(
      "void* __stdcall FindWindowExW(void*, void*, void*, void*)",
    );
    const owner = lib.func(
      "uint32_t __stdcall GetWindowThreadProcessId(void*, _Out_ uint32_t*)",
    );
    api = {
      next: (after) => find(null, after, null, null),
      pidOf(window) {
        const pid = [0];
        owner(window, pid);
        return pid[0];
      },
      visible: lib.func("bool __stdcall IsWindowVisible(void*)"),
      minimized: lib.func("bool __stdcall IsIconic(void*)"),
      show: lib.func("bool __stdcall ShowWindowAsync(void*, int)"),
      focus: lib.func("bool __stdcall SetForegroundWindow(void*)"),
      allow: lib.func("bool __stdcall AllowSetForegroundWindow(uint32_t)"),
    };
  } catch {
    api = null;
  }

  return api;
}

/** Traz para a frente a janela de um destes processos; `false` se não achou ou não deu. */
export async function bringToFront(pids: readonly number[]): Promise<boolean> {
  const win = await user32();

  if (!win || !pids.length) {
    return false;
  }

  for (let found = win.next(null); found; found = win.next(found)) {
    if (!win.visible(found) || !pids.includes(win.pidOf(found))) {
      continue;
    }

    if (win.minimized(found)) {
      win.show(found, SW_RESTORE);
    }

    return win.focus(found);
  }

  return false;
}

/** Para o programa que vai abrir aparecer na frente do jogo, e não atrás. */
export async function allowNextToFront(): Promise<void> {
  (await user32())?.allow(ASFW_ANY);
}
