import { err, ok, type Result } from "neverthrow";
import { expect, it, vi } from "vitest";
import { useAsyncState } from "./use-async-state";

type Answer = Result<string[], string>;

it("carrega uma vez só, mesmo com várias janelas pedindo", async () => {
  const load = vi.fn(async (): Promise<Answer> => ok(["runa"]));
  const { data, status, start } = useAsyncState(load, []);
  expect(status.value).toBe("loading");
  start();
  start();
  await vi.waitFor(() => expect(status.value).toBe("ready"));
  expect(data.value).toEqual(["runa"]);
  expect(load).toHaveBeenCalledOnce();
});

it("diz quando não veio nada", async () => {
  const { status, retry } = useAsyncState(
    async (): Promise<Answer> => ok([]),
    [],
    (list) => list.length === 0,
  );
  await retry();
  expect(status.value).toBe("empty");
});

it("depois de falhar, a nova tentativa limpa o erro", async () => {
  const load = vi
    .fn<() => Promise<Answer>>()
    .mockResolvedValueOnce(err("sem arquivo"))
    .mockRejectedValueOnce(new Error("rede"))
    .mockResolvedValueOnce(ok(["runa"]));
  const { error, status, retry } = useAsyncState(load, []);
  await retry();
  expect([status.value, error.value]).toEqual(["error", "sem arquivo"]);
  await retry();
  expect([status.value, error.value]).toEqual(["error", "Error: rede"]);
  await retry();
  expect([status.value, error.value]).toEqual(["ready", null]);
});

it("mantém o que já estava na tela enquanto atualiza e quando falha", async () => {
  const load = vi
    .fn<() => Promise<Answer>>()
    .mockResolvedValueOnce(ok(["antes"]))
    .mockResolvedValueOnce(err("caiu"));
  const { data, status, retry } = useAsyncState(load, []);
  await retry();
  const again = retry();
  expect([status.value, data.value]).toEqual(["loading", ["antes"]]);
  await again;
  expect([status.value, data.value]).toEqual(["error", ["antes"]]);
});

it("ignora a resposta velha que chega depois da nova", async () => {
  const answers: Array<(value: Answer) => void> = [];
  const { data, retry } = useAsyncState(
    () => new Promise<Answer>((resolve) => answers.push(resolve)),
    [],
  );
  const old = retry();
  const fresh = retry();
  answers[1](ok(["nova"]));
  await fresh;
  answers[0](ok(["velha"]));
  await old;
  expect(data.value).toEqual(["nova"]);
});
