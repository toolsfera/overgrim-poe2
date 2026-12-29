import { afterEach, describe, expect, it, vi } from "vitest";
import { computed, reactive, ref, shallowRef } from "vue";
import {
  defineExtStore,
  listExtStores,
  resetExtStores,
} from "./define-ext-store";

const buildStore = defineExtStore("test-build", {
  scope: "build",
  state: () => ({
    query: ref(""),
    view: reactive({
      tab: "start",
      marks: [] as string[],
      extra: undefined as string | undefined,
    }),
  }),
});
const leagueStore = defineExtStore("test-league", {
  scope: "league",
  state: () => ({ target: shallowRef<string | null>(null) }),
});

afterEach(() => resetExtStores("all"));

describe("defineExtStore", () => {
  it("volta ao estado inicial sem trocar os objetos", () => {
    const { query, view } = buildStore;
    const label = computed(() => `${view.tab}:${query.value}`);
    query.value = "botas";
    view.tab = "end";
    view.marks.push("um");
    expect(label.value).toBe("end:botas");

    resetExtStores("build");

    expect(buildStore.view).toBe(view);
    expect(label.value).toBe("start:");
    expect(view.marks).toEqual([]);
  });

  it("não devolve ao segundo reset o que mudou depois do primeiro", () => {
    buildStore.view.marks.push("um");
    resetExtStores("build");
    buildStore.view.marks.push("dois");
    resetExtStores("build");
    expect(buildStore.view.marks).toEqual([]);
  });

  it("zera só o escopo pedido", () => {
    buildStore.query.value = "botas";
    leagueStore.target.value = "orbe";
    resetExtStores("league");
    expect(leagueStore.target.value).toBeNull();
    expect(buildStore.query.value).toBe("botas");
  });

  it("apaga do reactive a chave que não existia no começo", () => {
    const { byId } = defineExtStore("test-map", {
      scope: "session",
      state: () => ({ byId: reactive<Record<string, number>>({}) }),
    });
    byId.nova = 1;
    resetExtStores("session");
    expect(byId).toEqual({});
  });

  it("esvazia um Map sem trocar o objeto", () => {
    const { pending } = defineExtStore("test-pending", {
      scope: "session",
      state: () => ({ pending: reactive(new Map<string, number>()) }),
    });
    const size = computed(() => pending.size);
    pending.set("um", 1);
    expect(size.value).toBe(1);
    resetExtStores("session");
    expect(size.value).toBe(0);
  });

  it("chama onReset só no escopo dela, ainda com o estado antigo", () => {
    const seen = vi.fn();
    const open = ref(false);
    defineExtStore("test-hook", {
      scope: "character",
      state: () => ({ open }),
      onReset: () => {
        seen(open.value);
      },
    });
    open.value = true;
    resetExtStores("build");
    expect(seen).not.toHaveBeenCalled();
    resetExtStores("character");
    expect(seen).toHaveBeenCalledExactlyOnceWith(true);
  });

  it("lista o que está registrado, com os arquivos do perfil", () => {
    defineExtStore("test-stored", {
      scope: "build",
      state: () => ({ open: ref(3) }),
      stored: ["worn-gear"],
    });
    expect(listExtStores().find(({ id }) => id === "test-stored")).toEqual({
      id: "test-stored",
      scope: "build",
      stored: ["worn-gear"],
      state: { open: 3 },
    });
  });
});
