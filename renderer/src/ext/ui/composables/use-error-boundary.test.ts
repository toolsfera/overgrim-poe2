import { beforeEach, expect, it, vi } from "vitest";
import {
  createRenderer,
  defineComponent,
  Fragment,
  h,
  nextTick,
  ref,
} from "vue";
import { reportClientError } from "../../adapters/host/feedback-client";
import { useErrorBoundary } from "./use-error-boundary";

vi.mock("../../adapters/host/feedback-client", () => ({
  reportClientError: vi.fn(),
}));

interface Node {
  tag: string;
  text: string;
  props: Record<string, unknown>;
  parent: Node | null;
  children: Node[];
}
const node = (tag: string, text = ""): Node => ({
  tag,
  text,
  props: {},
  parent: null,
  children: [],
});
/** Uma árvore em memória: basta para ver o que a contenção desenha, sem navegador. */
const { createApp } = createRenderer<Node, Node>({
  createElement: (tag) => node(tag),
  createText: (text) => node("#text", text),
  createComment: (text) => node("#comment", text),
  setText: (target, text) => (target.text = text),
  setElementText: (target, text) => (target.children = [node("#text", text)]),
  patchProp: (target, key, _previous, value) => (target.props[key] = value),
  parentNode: (target) => target.parent,
  nextSibling: (target) => {
    const siblings = target.parent?.children ?? [];
    return siblings[siblings.indexOf(target) + 1] ?? null;
  },
  insert(child, parent, anchor) {
    const index = anchor ? parent.children.indexOf(anchor) : -1;
    parent.children.splice(
      index < 0 ? parent.children.length : index,
      0,
      child,
    );
    child.parent = parent;
  },
  remove(child) {
    const siblings = child.parent?.children;
    siblings?.splice(siblings.indexOf(child), 1);
  },
});
const textOf = (target: Node): string =>
  target.tag === "#text"
    ? target.text
    : target.children.map((child) => textOf(child)).join("");

function find(target: Node, tag: string): Node | undefined {
  if (target.tag === tag) {
    return target;
  }

  for (const child of target.children) {
    const found = find(child, tag);

    if (found) {
      return found;
    }
  }

  return undefined;
}

const broken = ref(false);
const Panel = defineComponent({
  setup: () => () => {
    if (broken.value) {
      throw new Error("quebrou");
    }

    return h(
      "panel",
      {
        onClick: () => {
          throw new Error("clique");
        },
      },
      "conteúdo",
    );
  },
});
let retry: () => void;
const Boundary = defineComponent({
  setup(_, { slots }) {
    const boundary = useErrorBoundary(() => "ext-gems");
    retry = boundary.retry;
    return () =>
      boundary.error.value
        ? h("p", "aviso")
        : h(Fragment, { key: boundary.attempt.value }, slots.default?.());
  },
});

function mount() {
  const root = node("root");
  const app = createApp(
    defineComponent({
      setup: () => () => [h(Boundary, () => h(Panel)), h("other", "|vizinha")],
    }),
  );
  const unhandled = vi.fn();
  app.config.errorHandler = unhandled;
  app.config.warnHandler = () => undefined;
  app.mount(root);
  return { root, unhandled };
}

beforeEach(() => {
  broken.value = false;
  vi.mocked(reportClientError).mockClear();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

it("troca só a janela que quebrou pelo aviso e diz qual foi", async () => {
  const { root, unhandled } = mount();
  expect(textOf(root)).toBe("conteúdo|vizinha");
  broken.value = true;
  await nextTick();
  await nextTick();
  expect(textOf(root)).toBe("aviso|vizinha");
  expect(reportClientError).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ message: "quebrou" }),
    "ext-gems",
  );
  expect(unhandled).not.toHaveBeenCalled();
});

it("segura também o erro na abertura e volta ao tentar de novo", async () => {
  broken.value = true;
  const { root } = mount();
  await nextTick();
  expect(textOf(root)).toBe("aviso|vizinha");
  broken.value = false;
  retry();
  await nextTick();
  expect(textOf(root)).toBe("conteúdo|vizinha");
});

it("clique que falha não apaga a janela", async () => {
  const { root } = mount();
  const click = find(root, "panel")!.props.onClick as () => void;
  expect(click).toThrow("clique");
  await nextTick();
  expect(textOf(root)).toBe("conteúdo|vizinha");
  expect(reportClientError).not.toHaveBeenCalled();
});
