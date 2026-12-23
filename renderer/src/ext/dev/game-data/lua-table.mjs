// Leitor mínimo das tabelas Lua geradas do Path of Building (src/Data/*.lua).
// Entende só o que esses arquivos usam: tabelas `{ ... }`, chaves `nome =`,
// `["texto"] =` e `[123] =`, strings entre aspas, números, true/false/nil.

/** Lê a primeira tabela a partir de `start` e devolve o valor e a posição final. */
export function readLuaTable(source, start = source.indexOf("{")) {
  let i = start;

  function skip() {
    for (;;) {
      while (i < source.length && /\s/.test(source[i])) i++;
      if (source.startsWith("--", i)) {
        const end = source.indexOf("\n", i);
        i = end === -1 ? source.length : end + 1;
        continue;
      }
      return;
    }
  }

  function string() {
    const quote = source[i++];
    let out = "";
    while (source[i] !== quote) {
      if (i >= source.length) throw new Error("string sem fim");
      if (source[i] === "\\") {
        const next = source[i + 1];
        out += next === "n" ? "\n" : next === "t" ? "\t" : next;
        i += 2;
      } else {
        out += source[i++];
      }
    }
    i++;
    return out;
  }

  function value() {
    skip();
    const c = source[i];
    if (c === "{") return table();
    if (c === '"' || c === "'") return string();
    const m = /^-?(?:0x[0-9a-fA-F]+|\d+(?:\.\d+)?(?:[eE][-+]?\d+)?)/.exec(
      source.slice(i, i + 40),
    );
    if (m) {
      i += m[0].length;
      return Number(m[0]);
    }
    const word = /^[A-Za-z_][A-Za-z0-9_]*/.exec(source.slice(i, i + 64));
    if (!word)
      throw new Error(`valor inesperado em ${i}: ${source.slice(i, i + 20)}`);
    i += word[0].length;
    if (word[0] === "true") return true;
    if (word[0] === "false") return false;
    if (word[0] === "nil") return null;
    throw new Error(`identificador solto: ${word[0]}`);
  }

  function table() {
    i++; // {
    const list = [];
    const hash = {};
    let hasHash = false;
    for (;;) {
      skip();
      if (source[i] === "}") {
        i++;
        break;
      }
      let key;
      if (source[i] === "[") {
        i++;
        skip();
        key = value();
        skip();
        if (source[i] !== "]") throw new Error(`esperava ] em ${i}`);
        i++;
        skip();
        if (source[i] !== "=") throw new Error(`esperava = em ${i}`);
        i++;
      } else {
        const word = /^([A-Za-z_][A-Za-z0-9_]*)\s*=(?!=)/.exec(
          source.slice(i, i + 80),
        );
        if (word) {
          key = word[1];
          i += word[0].length;
        }
      }
      const v = value();
      if (key === undefined) list.push(v);
      else {
        hash[key] = v;
        hasHash = true;
      }
      skip();
      if (source[i] === "," || source[i] === ";") i++;
    }
    if (!hasHash) return list;
    if (list.length) hash.$list = list;
    return hash;
  }

  const result = value();
  return { value: result, end: i };
}

/** Todas as atribuições `itemBases["…"] = { … }` de um arquivo de bases. */
export function readAssignments(source, prefix) {
  const out = {};
  let at = 0;
  for (;;) {
    const start = source.indexOf(prefix, at);
    if (start === -1) return out;
    const keyStart = start + prefix.length;
    const keyEnd = source.indexOf('"]', keyStart);
    const key = source.slice(keyStart, keyEnd);
    const brace = source.indexOf("{", keyEnd);
    const { value, end } = readLuaTable(source, brace);
    out[key] = value;
    at = end;
  }
}
