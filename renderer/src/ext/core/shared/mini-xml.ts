import { err, ok, type Result } from "neverthrow";

/**
 * Leitor de XML mínimo para arquivos simples e conhecidos (o XML do Path of Building).
 * Suporta elementos, atributos, texto, CDATA, comentários, declaração `<?xml?>` e as
 * entidades padrão. Não suporta DTD nem namespaces: nada disso aparece nesses arquivos.
 * Puro (sem DOM), então roda igual no renderer e nos testes em Node.
 */
export interface XmlElement {
  name: string;
  attrs: Record<string, string>;
  children: XmlElement[];
  /** Texto direto do elemento (sem o dos filhos), com entidades já decodificadas. */
  text: string;
}

export function parseXml(source: string): Result<XmlElement, string> {
  const root: XmlElement = { name: "#root", attrs: {}, children: [], text: "" };
  const stack: XmlElement[] = [root];
  let i = 0;

  const top = () => stack[stack.length - 1];

  while (i < source.length) {
    const index = source.indexOf("<", i);
    const textEnd = index === -1 ? source.length : index;

    if (textEnd > i) {
      top().text += decodeEntities(source.slice(i, textEnd));
    }

    if (index === -1) {
      break;
    }

    if (source.startsWith("<!--", index)) {
      const end = source.indexOf("-->", index + 4);

      if (end === -1) {
        return err("unclosed comment");
      }

      i = end + 3;
    } else if (source.startsWith("<![CDATA[", index)) {
      const end = source.indexOf("]]>", index + 9);

      if (end === -1) {
        return err("unclosed CDATA");
      }

      top().text += source.slice(index + 9, end);
      i = end + 3;
    } else if (source.startsWith("<?", index)) {
      const end = source.indexOf("?>", index + 2);

      if (end === -1) {
        return err("unclosed declaration");
      }

      i = end + 2;
    } else if (source.startsWith("<!", index)) {
      return err("DTD is not supported");
    } else if (source.startsWith("</", index)) {
      const end = source.indexOf(">", index);

      if (end === -1) {
        return err("unclosed end tag");
      }

      const name = source.slice(index + 2, end).trim();

      if (stack.length === 1 || top().name !== name) {
        return err(`unexpected </${name}>`);
      }

      stack.pop();
      i = end + 1;
    } else {
      const tag = readStartTag(source, index);

      if (tag.isErr()) {
        return err(tag.error);
      }

      const { element, selfClosing, end } = tag.value;
      top().children.push(element);

      if (!selfClosing) {
        stack.push(element);
      }

      i = end;
    }
  }

  if (stack.length !== 1) {
    return err(`unclosed <${top().name}>`);
  }

  const elements = root.children;

  if (elements.length !== 1) {
    return err("expected exactly one root element");
  }

  return ok(elements[0]);
}

/** Primeiro filho com o nome dado. */
export function childNamed(
  el: XmlElement,
  name: string,
): XmlElement | undefined {
  return el.children.find((child) => child.name === name);
}

/** Todos os filhos com o nome dado. */
export function childrenNamed(el: XmlElement, name: string): XmlElement[] {
  return el.children.filter((child) => child.name === name);
}

const NAME = /[A-Za-z_:][\w:.-]*/y;
const ATTR = /\s*([A-Za-z_:][\w:.-]*)\s*=\s*("([^"]*)"|'([^']*)')/y;

function readStartTag(
  source: string,
  value: number,
): Result<{ element: XmlElement; selfClosing: boolean; end: number }, string> {
  NAME.lastIndex = value + 1;
  const nameMatch = NAME.exec(source);

  if (!nameMatch) {
    return err(`invalid tag at ${value}`);
  }

  const element: XmlElement = {
    name: nameMatch[0],
    attrs: {},
    children: [],
    text: "",
  };
  let i = NAME.lastIndex;

  for (;;) {
    ATTR.lastIndex = i;
    const attr = ATTR.exec(source);

    if (!attr) {
      break;
    }

    element.attrs[attr[1]] = decodeEntities(attr[3] ?? attr[4]);
    i = ATTR.lastIndex;
  }

  while (/\s/.test(source[i] ?? "")) {
    i++;
  }

  if (source.startsWith("/>", i)) {
    return ok({ element, selfClosing: true, end: i + 2 });
  }

  if (source[i] === ">") {
    return ok({ element, selfClosing: false, end: i + 1 });
  }

  return err(`invalid tag <${element.name}> at ${value}`);
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-fA-F]+|#\d+|\w+);/g, (whole, body: string) => {
    if (body.startsWith("#x")) {
      return String.fromCodePoint(parseInt(body.slice(2), 16));
    }

    if (body.startsWith("#")) {
      return String.fromCodePoint(parseInt(body.slice(1), 10));
    }

    return NAMED_ENTITIES[body] ?? whole;
  });
}
