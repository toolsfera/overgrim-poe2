import fs from "node:fs";
import path from "node:path";
import koffi from "koffi";

/**
 * Processo à parte que roda o motor do Path of Building (Lua) com o `lua51.dll` da própria
 * instalação dele. Recebe `{ id, text }` e devolve `{ id, text }`, sempre JSON; a conta prende a
 * thread, por isso não roda no processo principal.
 *
 * Argumentos: pasta do PoB e pasta com `host.lua` e `queries.lua`.
 */
const [, , pobDir, scriptsDir] = process.argv;
/** `LUA_GLOBALSINDEX` do Lua 5.1. */
const GLOBALS = -10002;

const lua = koffi.load(path.join(pobDir, "lua51.dll"));
const newState = lua.func("void* luaL_newstate()");
const openLibs = lua.func("void luaL_openlibs(void*)");
const loadBuffer = lua.func(
  "int luaL_loadbuffer(void*, const char*, size_t, const char*)",
);
const call = lua.func("int lua_pcall(void*, int, int, int)");
const toText = lua.func("const char* lua_tolstring(void*, int, void*)");
const getField = lua.func("void lua_getfield(void*, int, const char*)");
const pushText = lua.func("void lua_pushlstring(void*, const char*, size_t)");
const setTop = lua.func("void lua_settop(void*, int)");

const state = newState();
openLibs(state);

function check(status: number): void {
  if (status === 0) {
    return;
  }

  const message = String(toText(state, -1, null));
  setTop(state, 0);
  throw new Error(message);
}

function run(file: string): void {
  const code = fs.readFileSync(path.join(scriptsDir, file), "utf8");
  check(loadBuffer(state, code, Buffer.byteLength(code), `@${file}`));
  check(call(state, 0, 0, 0));
}

function ask(text: string): string {
  getField(state, GLOBALS, "handle");
  pushText(state, text, Buffer.byteLength(text));
  check(call(state, 1, 1, 0));
  const answer = String(toText(state, -1, null));
  setTop(state, 0);
  return answer;
}

let failure: string | undefined;

try {
  run("host.lua");
  run("queries.lua");
} catch (error) {
  failure = (error as Error).message;
}

process.on("message", ({ id, text }: { id: number; text: string }) => {
  let answer: string;

  try {
    if (failure) {
      throw new Error(failure);
    }

    answer = ask(text);
  } catch (error) {
    answer = JSON.stringify({ ok: false, detail: (error as Error).message });
  }

  process.send?.({ id, text: answer });
});
// O app fechou: este processo não fica para trás.
process.on("disconnect", () => process.exit(0));
