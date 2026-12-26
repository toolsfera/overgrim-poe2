/**
 * Correções da tradução em português do EE2, aplicadas por cima do app_i18n.json
 * dele (que fica intocado para o merge com o upstream). Seguem os termos do
 * cliente do jogo em português: "Encaixes", "Pedra-guia", "Nível".
 */
export const ee2Pt = {
  "Search": "Buscar",
  "Trade": "Abrir no site",
  "Instant": "Compra imediata",
  "Instant or Online": "Compra imediata ou online",
  "min": "mín",
  "max": "máx",
  "item": {
    gem_sockets: "Encaixes: {0}",
    augment_sockets: "Encaixes: {0}",
  },
  "filters": {
    selected_some: "{0} de {1} estatísticas",
    collapse: "Recolher",
    hidden_toggle: "Ocultos",
    // "Pseudo" é a soma que o site de trade faz de mods parecidos (ex.: todas as resistências).
    preset_pseudo: "Totais (pseudo)",
    preset_base_item: "Item base",
    tag_pseudo: "total",
    empty_rune_socket: "Encaixe de runa vazio",
    // "Rolar" e "rolagem" soam mal no Brasil: nenhum texto do app usa.
    hide_const_roll: "O valor deste mod não varia",
    hide_low_ilvl:
      "Nível do item muito baixo para sair com todos os modificadores",
  },
  "online_filter": {
    listed_any_time: "Anunciado: a qualquer momento",
  },
  "trade_result": {
    matched: "{0} anúncios",
    listed: "Anunciado",
    item_level: "Nv. item",
    gem_sockets: "Encaixes",
  },
  "notepad": {
    name: "Bloco de notas",
    placeholder: "Escreva suas anotações aqui…",
    width: "Largura:",
  },
  "settings": {
    stash_scroll: "Trocar de aba do baú com a roda do mouse",
  },
  "tips": {
    tip_23:
      'Para trocar de Aba de Baú com a roda do mouse, desative a opção "Zoom com a roda do mouse" nas configurações do PoE (Opções -> Interface)',
    tip_9:
      'Você pode usar o botão "Preencher Ferro" para preencher os encaixes de runa vazios com runas de ferro',
  },
};

/** Nomes curtos das moedas como o jogo chama, para as listas de anúncios. */
export const currencyNamesPt: Record<string, string> = {
  exalted: "exaltado",
  divine: "divino",
  chaos: "caos",
  alch: "alquimia",
  regal: "régio",
  aug: "aumento",
  transmute: "transmutação",
  vaal: "vaal",
  annul: "anulação",
  chance: "acaso",
  mirror: "espelho",
};
