import { beforeAll, expect, it } from "vitest";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { parseClipboard } from "@/parser";

beforeAll(async () => {
  setupTests();
  await init("pt");
});

/** O jogo renomeou os três na 1.0.1; com o nome velho, o Ctrl+D dizia "Item desconhecido". */
it.each([
  ["Resina Sanguar", "Sanguar Resin"],
  ["Segmento Sanguar", "Sanguar Thread"],
  ["Óleo Sanguar", "Sanguar Oil"],
])("reconhece %s", (name, ref) => {
  const item = parseClipboard(
    `Classe do Item: Moedas Empilháveis\nRaridade: Moeda\n${name}\n--------\nTamanho da Pilha: 3/20\nNível de Item Máximo: 35\n--------\nAplica uma Atualização de Marca da Forja a um modificador de sua escolha\n--------\nClique com o botão direito neste item.\nShift + clique para desempilhar.\n`,
  );
  expect(item._unsafeUnwrap().info.refName).toBe(ref);
});
