// @ts-check
/**
 * O que a aba Desenvolvedor pode rodar. A tela só manda o `id`: programa e argumentos saem daqui.
 * Nada nesta lista publica, faz commit ou push.
 */
import path from "node:path";
import { RENDERER, SCRIPTS } from "../game-data/patch/files.mjs";

/**
 * @typedef {{ name: string; args: string[] }} Step cada passo é um script do Node, sem shell
 * @typedef {{ id: string; label: string; hint: string; steps: Step[] }} Command
 */

const patch = path.join(SCRIPTS, "patch.mjs");
const bin = (/** @type {string} */ file) =>
  path.join(RENDERER, "node_modules", file);

/** @type {Command[]} */
export const COMMANDS = [
  {
    id: "check",
    label: "Procurar patch",
    hint: "Diz se saiu versão nova do jogo. Não muda nada.",
    steps: [{ name: "Procurar patch", args: [patch, "check"] }],
  },
  {
    id: "update",
    label: "Refazer os dados",
    hint: "Baixa as fontes, refaz os dados do jogo e escreve o relatório. Muda arquivos do projeto.",
    steps: [{ name: "Refazer os dados", args: [patch, "update"] }],
  },
  {
    id: "test",
    label: "Testar tudo",
    hint: "Testes, tipos e padrão do código. Uns 2 minutos, melhor com o jogo fechado.",
    steps: [
      { name: "Testes da interface", args: [bin("vitest/vitest.mjs"), "run"] },
      {
        name: "Testes do processo principal",
        args: [
          bin("vitest/vitest.mjs"),
          "run",
          "--root",
          path.resolve(RENDERER, "../tests/main-ext"),
        ],
      },
      { name: "Tipos", args: [bin("vue-tsc/bin/vue-tsc.js"), "--noemit"] },
      {
        name: "Padrão do código",
        args: [bin("eslint/bin/eslint.js"), "src/ext", "--ext", ".ts,.vue"],
      },
    ],
  },
];
