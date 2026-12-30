import { createRequire } from "node:module";
import type koffi from "koffi";

const requireNative = createRequire(__filename);

let readTitle: (() => string) | undefined;

/** Título da janela que recebeu o foco. No desktop do Windows ele pode estar vazio. */
export function foregroundTitle(): string | undefined {
  if (process.platform !== "win32") {
    return undefined;
  }

  try {
    if (!readTitle) {
      // Koffi carrega um binário nativo a partir do pacote instalado.
      const ffi = requireNative("koffi") as typeof koffi;
      const user32 = ffi.load("user32.dll");
      const foreground = user32.func("void* __stdcall GetForegroundWindow()");
      const windowText = user32.func(
        "int __stdcall GetWindowTextW(void*, _Out_ uint16_t*, int)",
      );
      readTitle = () => {
        const hwnd = foreground();

        if (!hwnd) {
          return "";
        }

        const title = Buffer.alloc(512 * 2);
        const length = windowText(hwnd, title, 512);
        return title.toString("utf16le", 0, length * 2);
      };
    }

    return readTitle();
  } catch {
    return undefined;
  }
}
