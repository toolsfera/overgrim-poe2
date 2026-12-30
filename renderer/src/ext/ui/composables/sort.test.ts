import { ref } from "vue";
import { describe, expect, it } from "vitest";
import { nextSort, sortRows, useSort } from "./sort";

const rows = [
  { id: "a", price: 5, name: "Item 10" },
  { id: "b", price: undefined, name: "Item 2" },
  { id: "c", price: 1, name: "item 1" },
  { id: "d", price: 5, name: "" },
];
const ids = (list: readonly { id: string }[]) =>
  list.map((result) => result.id).join("");

describe("sortRows", () => {
  it("sem valor fica no fim nas duas direções e empate mantém a ordem", () => {
    expect(ids(sortRows(rows, (result) => result.price, "asc"))).toBe("cadb");
    expect(ids(sortRows(rows, (result) => result.price, "desc"))).toBe("adcb");
  });

  it("compara textos com número pelo valor do número", () => {
    expect(ids(sortRows(rows, (result) => result.name, "asc"))).toBe("cbad");
  });

  it("não mexe na lista original", () => {
    sortRows(rows, (result) => result.price, "asc");
    expect(ids(rows)).toBe("abcd");
  });
});

describe("nextSort", () => {
  it("inverte no segundo clique e, com reset, volta à ordem original no terceiro", () => {
    const one = nextSort({ key: "", direction: "asc" }, "price", "desc", true);
    expect(one).toEqual({ key: "price", direction: "desc" });
    const two = nextSort(one, "price", "desc", true);
    expect(two).toEqual({ key: "price", direction: "asc" });
    expect(nextSort(two, "price", "desc", true).key).toBe("");
    expect(nextSort(two, "price", "desc")).toEqual(one);
  });
});

describe("useSort", () => {
  it("acompanha a lista e o critério", () => {
    const list = ref(rows);
    const { sorted, sortBy, ariaSort } = useSort(
      list,
      { price: { value: (result) => result.price } },
      { key: "", direction: "asc" },
    );
    expect(ids(sorted.value)).toBe("abcd");
    sortBy("price");
    expect(ids(sorted.value)).toBe("cadb");
    expect(ariaSort("price")).toBe("ascending");
    list.value = rows.slice(0, 1);
    expect(ids(sorted.value)).toBe("a");
  });
});
