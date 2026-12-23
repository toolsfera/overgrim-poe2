/** O aviso de cada coisa que dá para desfazer. */
export const undoEn = {
  button: "Undo",
  swap_undone: "Gem swap removed",
  step: "Stage marked as done",
  skip: "Change dismissed",
  build: "Pasted build removed",
  link: "Build link removed",
  worn: "Piece removed from the build",
  craft: "Item history deleted",
  price: "Price removed from the list",
  prices: "Price list cleared",
  search: "Search deleted",
  highlight: "Highlight removed",
  tier: "Tier changes reset",
  filter: "Filter reset to default",
  item: "Item removed from the Workshop",
  chats: "Questions deleted",
  session: "Map session finished",
  widget: "Window removed from the menu",
};

export type UndoKind = Exclude<keyof typeof undoEn, "button">;

export const undoPt: typeof undoEn = {
  button: "Desfazer",
  swap_undone: "Troca de gema tirada",
  step: "Etapa marcada como feita",
  skip: "Mudança dispensada",
  build: "Build colada removida",
  link: "Link da build removido",
  worn: "Peça tirada da build",
  craft: "Histórico da peça apagado",
  price: "Preço tirado da lista",
  prices: "Lista de preços esvaziada",
  search: "Busca apagada",
  highlight: "Destaque removido",
  tier: "Ajustes do tier desfeitos",
  filter: "Filtro voltou ao padrão",
  item: "Item tirado da Oficina",
  chats: "Perguntas apagadas",
  session: "Sessão de mapas encerrada",
  widget: "Janela tirada do menu",
};
