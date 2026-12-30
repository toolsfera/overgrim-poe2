import type { BaseType } from "@/assets/data/interfaces";
import type { EnglishNames } from "@ipc/ext/game-language";

/**
 * O jogo pode estar em português com os nomes de itens ou de habilidades em inglês (Opções →
 * Interface). Vale trocar no registro dos dados: é dele que toda tela tira o nome.
 */
let english: EnglishNames = { items: false, skills: false };

export function setEnglishNames(names: EnglishNames): void {
  english = { ...names };
}

export function showsEnglish(namespace: BaseType["namespace"]): boolean {
  return namespace === "GEM" ? english.skills : english.items;
}

/** Põe em `name` o nome que a pessoa vê no jogo; o do idioma dos dados fica em `localName`. */
export function withShownName(item: BaseType): BaseType {
  if (item.name === item.refName || !showsEnglish(item.namespace)) {
    return item;
  }

  return { ...item, name: item.refName, localName: item.name };
}

/** O nome no idioma dos dados, para o site do trade daquele idioma. */
export const siteName = (info: BaseType): string => info.localName ?? info.name;
