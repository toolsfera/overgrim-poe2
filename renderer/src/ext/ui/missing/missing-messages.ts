/** O que falta para uma janela render tudo: a build ou a leitura do log. Diz o que se ganha e leva até lá. */
export const missingPt = {
  build: "Sem build carregada",
  character: "Falta o seu personagem",
  character_note:
    "O guia {0} já está escolhido. Falta o arquivo do personagem, que vem do Path of Building.",
  bring: "Carregar a minha build",
  gain: {
    workshop:
      "Com ela, a Oficina lista as peças que você usa, da mais urgente para a que já está boa, e diz o que fazer em cada uma.",
    uniques:
      "Com ela, esta lista mostra só os únicos que servem para o seu personagem.",
    ascendancy:
      "Com ela, o app conta os pontos que faltam e diz qual provação fazer agora.",
    filter:
      "Com ela, o filtro já sabe quais armas e defesas você usa. Se preferir, marque abaixo.",
    highlights:
      "Com ela, o app sugere bases e únicos que servem para o seu personagem, para você destacar no chão.",
  },
  workshop_now: "Quer ver um item agora?",
  workshop_key: "Passe o mouse nele no jogo e aperte {0}. Funciona sem build.",
  hint: {
    bases: "Com a sua build carregada, esta ficha compara a base com a sua.",
    gems: "Com a sua build carregada, esta ficha diz se a gema serve nela.",
    mods: "Com a sua build carregada, a lista marca os mods que ela pede.",
  },
  log: "O app não está lendo o log do jogo",
  log_on: "Ler o log do jogo",
  log_gain: {
    campaign:
      "Com ele, esta janela sabe em que área você está e o que ficou para trás.",
    lore: "Com ele, os atos se abrem conforme você avança, sem spoiler.",
    checker:
      "Com ele, o app sabe qual personagem você está jogando e avisa quando trocar gemas e passivas.",
    session:
      "Com ele, os mapas, o tempo e as mortes entram sozinhos. Sem ele, dá para registrar à mão.",
  },
};

export const missingEn: typeof missingPt = {
  build: "No build loaded",
  character: "Your character is missing",
  character_note:
    "The guide {0} is already picked. The character file, from Path of Building, is still missing.",
  bring: "Load my build",
  gain: {
    workshop:
      "With it, the Workshop lists the pieces you wear, most urgent first, and says what to do with each one.",
    uniques:
      "With it, this list shows only the uniques that fit your character.",
    ascendancy:
      "With it, the app counts the points you still need and says which trial to run now.",
    filter:
      "With it, the filter already knows the weapons and defences you use. You can also mark them below.",
    highlights:
      "With it, the app suggests bases and uniques that fit your character, for you to highlight on the ground.",
  },
  workshop_now: "Want to check an item now?",
  workshop_key: "Hover it in the game and press {0}. It works without a build.",
  hint: {
    bases: "With your build loaded, this card compares the base with yours.",
    gems: "With your build loaded, this card says whether the gem fits it.",
    mods: "With your build loaded, the list marks the mods it asks for.",
  },
  log: "The app is not reading the game log",
  log_on: "Read the game log",
  log_gain: {
    campaign:
      "With it, this window knows which area you are in and what you left behind.",
    lore: "With it, the acts open as you move forward, with no spoilers.",
    checker:
      "With it, the app knows which character you are playing and tells you when to swap gems and passives.",
    session:
      "With it, maps, time and deaths are recorded on their own. Without it, you can add them by hand.",
  },
};
