import path from "path";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { makeIndexFilesPlugin } from "./src/assets/vite-plugin-make-indexes";
// [ext] rotas da aba Desenvolvedor, e a garantia de que ela não vai no app instalado
import {
  devToolsPlugin,
  noDevInBuildPlugin,
} from "./src/ext/dev/devtools/vite-plugin";

// https://vitejs.dev/config/
export default defineConfig({
  build: {
    target: "esnext",
    assetsInlineLimit: 0,
    sourcemap: true,
  },
  optimizeDeps: {
    esbuildOptions: { target: "esnext" },
  },
  plugins: [
    vue({
      template: {
        compilerOptions: {
          isCustomElement: (tag) => tag === "webview",
        },
      },
    }),
    makeIndexFilesPlugin(),
    devToolsPlugin(), // [ext]
    noDevInBuildPlugin(), // [ext]
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@ipc": path.resolve(__dirname, "./src/../../ipc"),
      "@specs": path.resolve(__dirname, "./specs"),
    },
    extensions: [".ts", ".js", ".vue", ".json"],
  },
  define: {
    "import.meta.vitest": "undefined",
  },
  server: {
    // [ext] porta própria: 5173 é a padrão do Vite e outros projetos abertos no
    // navegador se conectavam aqui, jogando erros deles no overlay.
    port: 5199,
    strictPort: true,
    proxy: {
      // [ext] ext-api: rotas do addon no processo main
      "^/(config|uploads|proxy|ext-api)": { target: "http://127.0.0.1:8584" },
      "/events": { ws: true, target: "http://127.0.0.1:8584" },
    },
  },
});
