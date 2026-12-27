import { beforeAll, expect, it } from "vitest";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { parseClipboard } from "@/parser";

beforeAll(async () => {
  setupTests();
  await init("pt");
});

/**
 * O jogo renomeou os três na 1.0.1. Com o nome velho, o Ctrl+D dizia "Item desconhecido"; com o
 * código velho, o site de trade recusava a busca.
 */
it.each([
  ["Resina Sanguar", "Sanguar Resin", "sanguar-resin"],
  ["Segmento Sanguar", "Sanguar Thread", "sanguar-thread"],
  ["Óleo Sanguar", "Sanguar Oil", "sanguar-oil"],
])("reconhece %s", (name, refName, tradeTag) => {
  const item = parseClipboard(
    `Classe do Item: Moedas Empilháveis\nRaridade: Moeda\n${name}\n--------\nTamanho da Pilha: 3/20\nNível de Item Máximo: 35\n--------\nAplica uma Atualização de Marca da Forja a um modificador de sua escolha\n--------\nClique com o botão direito neste item.\nShift + clique para desempilhar.\n`,
  );
  expect(item._unsafeUnwrap().info).toMatchObject({ refName, tradeTag });
});

const focus = (name: string) =>
  parseClipboard(
    `Classe do Item: Focos\nRaridade: Normal\n${name}\n--------\nQualidade: +13% (augmented)\nEscudo de Energia: 47 (augmented)\n--------\nRequer: Nível 45, 64 Int\n--------\nNível do Item: 50\n`,
  );

/** Copiado do jogo: com o "de Qualidade" sobrando no nome, todo item normal com qualidade era desconhecido. */
it.each([
  "Foco Rúnico de Qualidade Superior",
  "Foco Rúnico Superior",
  "Foco Rúnico",
])("reconhece a base de %s", (name) => {
  const item = focus(name)._unsafeUnwrap();
  expect(item.info.refName).toBe("Runed Focus");
  expect(item.quality).toBe(13);
});
