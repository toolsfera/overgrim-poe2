import { describe, expect, it } from "vitest";
import {
  matchWindows,
  parseWindowAdvice,
  windowAdvicePrompt,
  type WindowEntry,
} from "../../core/ai/window-advice";
import { WINDOW_TOPICS } from "../../core/ai/window-topics";
import { pt } from "../i18n/pt";

const about = pt.widget_menu.about as Record<string, string>;
const entries: WindowEntry[] = Object.keys(WINDOW_TOPICS).map((id) => ({
  id,
  name: id,
  about: about[id] ?? "",
}));

describe("perguntar qual janela usar", () => {
  it("toda janela do menu tem assunto, e todo assunto tem descrição", () => {
    expect(Object.keys(WINDOW_TOPICS).sort()).toEqual(
      Object.keys(about).sort(),
    );
  });

  it("o pedido leva a lista, a pergunta e o idioma", () => {
    const prompt = windowAdvicePrompt("quanto vale?", entries, "pt");
    expect(prompt).toContain("Player question: quanto vale?");
    expect(prompt).toContain("Brazilian Portuguese");
    expect(prompt).toContain('"id":"ext-gems"');
  });

  it("lê a resposta e descarta janela inventada ou repetida", () => {
    const advice = parseWindowAdvice(
      '```json\n{"answer":"Veja as gemas.","windows":[{"id":"ext-gems","why":"Mostra os suportes."},{"id":"ext-inventada","why":"x"},{"id":"ext-gems"},null]}\n```',
      entries,
    );
    expect(advice).toEqual({
      answer: "Veja as gemas.",
      picks: [{ id: "ext-gems", why: "Mostra os suportes." }],
    });
  });

  it("resposta sem JSON vira só o texto", () => {
    expect(parseWindowAdvice("Não sei dizer.", entries)).toEqual({
      answer: "Não sei dizer.",
      picks: [],
    });
  });

  it.each([
    ["Quanto vale este item?", "price-check"],
    ["Qual suporte combina com a minha gema?", "ext-gems"],
    ["Pra onde eu vou agora na campanha?", "ext-campaign-now"],
    ["Quais resistências faltam na minha build?", "ext-build-checker"],
    ["como esconder itens do chão", "ext-loot-filter"],
    ["quem é o Doryani na história", "ext-lore"],
    ["trocar exaltado por divino", "ext-currency-exchange"],
    ["qual essência usar", "ext-essences"],
    ["how do I change a hotkey", "settings"],
  ])("sem a IA, acha a janela de: %s", (question, id) => {
    expect(
      matchWindows(question, entries).map((window) => window.id),
    ).toContain(id);
  });

  it("pergunta vazia ou sem relação não sugere nada", () => {
    expect(matchWindows("o que é?", entries)).toEqual([]);
    expect(matchWindows("xyzzy", entries)).toEqual([]);
  });
});
