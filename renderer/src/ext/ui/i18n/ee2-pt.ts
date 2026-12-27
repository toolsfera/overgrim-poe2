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
  "Online": "Online",
  "Both": "Os dois",
  "None": "Nenhum",
  "No": "Não",
  "You": "Você",
  "Gone": "Já saiu",
  "in demand": "em demanda",
  "Remove": "Remover",
  "Refresh": "Atualizar",
  "Retry": "Tentar de novo",
  "Retry Item": "Ler o item de novo",
  "Browser": "Navegador",
  "Disabled": "Desligado",
  "milliseconds": "milissegundos",
  "Restart required": "Precisa reabrir o app",
  "Currency / Hour": "Moeda por hora",
  "Items / Hour": "Itens por hora",
  "Reload fallback data": "Baixar os dados de novo",
  "Not recognized modifier": "Mod não reconhecido",
  "Unable to determine fractured stat":
    "Não deu para saber qual mod é o fraturado",
  "Recording settings": "O que guardar de cada item",
  "keep explicit mods": "Mods explícitos",
  "keep implicit mods": "Mods implícitos",
  "keep enchant mods": "Encantamentos",
  "keep augment mods": "Runas e núcleos",
  "library": {
    name: "Registro de itens",
    log_item_key: "Guardar o item no arquivo CSV",
    output_folder: "Pasta dos arquivos",
    record_count: "Nesta sessão:",
  },
  "poe2_new": {
    found_data: "{0} itens e {1} stats encontrados",
    no_data: "Nenhum dado novo",
  },
  "price_check": {
    always_show_tier: "Mostrar sempre o tier",
    core_currency: "Moeda principal:",
    default_settings: "Começar a busca com:",
    initial_delay: "Espera antes de ler o item copiado",
    saved_augments: "Runas salvas (clique no X para remover)",
    show_volume: "Volume por hora na Troca de Moedas:",
    use_tooltip_hover: "Mostrar o item ao passar o mouse no preço",
    use_tooltip_always: "ao passar o mouse",
    use_tooltip_keybind: "SHIFT + mouse",
    use_tooltip_off: "desligado",
  },
  "item_editor": {
    all: "Padrão",
    armour: "Armaduras",
    caster_weapon: "Armas de conjurador",
    martial_weapon: "Armas marciais",
    clear: "Apagar as salvas",
    confirm: "Confirmar",
    save: "Salvar",
    save_type: "Salvar para:",
  },
  "item": {
    mod_rank: "Rank: {0}",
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
    fix_complex_query:
      'Desligue "Usar mods pseudo" nas configurações ou entre na sua conta pelo navegador do app',
  },
  "notepad": {
    name: "Bloco de notas",
    placeholder: "Escreva suas anotações aqui…",
    width: "Largura:",
  },
  "settings": {
    stash_scroll: "Trocar de aba do baú com a roda do mouse",
    tips_header: "Todas as dicas",
    enable_alphas: "Ligar funções em teste",
    alpha_library: "Registro de itens em arquivo",
    alpha_beta_coe: "Usar o beta.craftofexile.com",
    hide_overlay_on_blur:
      "Esconder o overlay por completo quando ele perde o foco, em vez de deixá-lo transparente",
    hide_overlay_on_blur_hint:
      "Pode deixar o jogo mais leve em alguns PCs, mas a tela pode piscar.",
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
