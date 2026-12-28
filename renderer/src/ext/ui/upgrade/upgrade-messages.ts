export const upgradeEn = {
  name: "Item Workshop",
  workshop: {
    intro:
      "Pick a piece. The workshop says whether it is worth crafting, what is missing and what to do now.",
    look: "What it has",
    no_worn: "Load your build to see the pieces you wear here.",
    pin_hint:
      "To bring any other item here: hover it in the game, press Ctrl+D and click the pin.",
    pin_tip_title: "Tip",
    pin_hint_before: "To bring any item from the game: hover it, press",
    pin_hint_after: "and click the pin.",
    no_build: "Load a build to see what the piece is missing.",
    missing: "What it still lacks",
    spent: "Spent so far:",
    options: "Every currency and whether it works now",
    cost: "Cost (ex)",
    plan: "What to do",
    plan_anyway: "If you still want to craft it",
    now: "Do now",
    see_mods: "What can roll",
    tier_hint: "Tier of the mod on this base: T1 is the best",
    no_mods: "No mods yet.",
    free: "1 free | {n} free",
    full: "full",
    verdict: {
      locked: "This piece can no longer be changed with currency.",
      start: "A clean base: you can start a craft.",
      improve: "Worth improving: {useful} of its {total} mods help your build.",
      replace:
        "Better to replace it: only {useful} of its {total} mods help your build.",
      behind:
        "It has useful mods, but the piece as a whole fell behind: better to look for another.",
      done: "Well done: {useful} of its {total} mods help your build.",
      unknown: "Load a build to know whether it is worth crafting.",
    },
    pick: "Pinned items",
    prefixes: "Prefixes",
    suffixes: "Suffixes",
    helps: "Helps: {0}",
    no_help: "Does not cover any build gap",
    nothing_missing: "This item covers every gap the checker found.",
    options_hint:
      "Struck out: does not work on this item right now. Hover to see why.",
    option_ok: "Works on this item now.",
    option_plan: "Works now and is part of the plan above.",
    option_names: {
      essence: "Essences",
      desecrate: "Desecrate (Abyss)",
      temple: "Temple (Vaal)",
    },
    block: {
      "corrupted": "The item is corrupted.",
      "mirrored": "The item is mirrored.",
      "sanctified": "The item is sanctified.",
      "unique": "Does not work on unique items.",
      "not-equipment": "Only for equipment.",
      "needs-normal": "Needs a normal (white) item.",
      "needs-magic": "Needs a magic (blue) item.",
      "needs-rare": "Needs a rare (yellow) item.",
      "needs-magic-or-rare": "Needs a magic or rare item.",
      "magic-full": "The magic item already has both modifiers.",
      "rare-full": "Every affix is taken: annul one first.",
      "no-mods": "The item has no modifier it can change.",
      "few-mods": "Needs 4 or more modifiers.",
      "has-fractured": "The item already has a fractured modifier.",
      "has-desecrated": "The item already has a desecrated modifier.",
      "no-essence": "No essence for this kind of item.",
      "quality-max": "Quality is already at 20%.",
      "no-quality": "This kind of item has no quality currency.",
      "sockets-full": "Every rune socket is already there.",
      "no-sockets": "This kind of item has no rune sockets.",
      "needs-corrupted": "Temple crafts only work on corrupted items.",
    },
    plan_empty: "No suggestion for this item.",
    step_done: "Done",
    later: "later",
    later_hint:
      "Comes later in the craft; it unlocks once the steps above are done.",
    covers: "covers {0}",
    reasons: {
      "res": "{0} ({1} missing)",
      "chaos": "Chaos resistance ({0} / {1})",
      "pool": "Life and energy shield ({0} / {1})",
      "spirit": "Spirit ({0} missing)",
      "gem-level": "Gem levels ({0})",
      "priority": "Guide priority {0}",
    },
    side: {
      prefix: "prefix",
      suffix: "suffix",
      any: "any",
    },
    advice: {
      "locked": {
        corrupted: "Corrupted: crafting currency no longer changes this item.",
        mirrored: "Mirrored: this item can no longer be changed.",
        sanctified: "Sanctified: this item can no longer be changed.",
      },
      "unique":
        "Unique: its modifiers are fixed. Only a {0} changes it (corrupts it, random result).",
      "make-magic": "Make it magic with an {0}.",
      "essence":
        "Use an essence: turns the magic item rare with the guaranteed modifier.",
      "essence-perfect":
        "Perfect essence: swaps a random modifier for the guaranteed one.",
      "regal": "{0}: the magic item becomes rare with one new modifier.",
      "fracture":
        "{0} locks one random modifier for good (needs 4+). Worth it while {1} is among them.",
      "exalt": "{0}: adds one random modifier (open side: {1}).",
      "exalt-steer":
        "{0} with the omen below: adds a modifier only to the {1}, the side where the build's modifiers are.",
      "desecrate":
        "Desecrate (Abyss): an abyssal bone adds a hidden desecrated modifier, revealed afterwards (side: {0}).",
      "annul": "{0}: removes one random modifier. These do not help the build:",
      "annul-later":
        "{0}: if a modifier that does not help the build shows up, removes one at random.",
      "fracture-later":
        "{0}: once the item has 4+ modifiers and a good one, locks a random one for good.",
      "fracture-odds":
        "{0} locks a random modifier for good. Only {1} of {2} help the build now, so it would likely lock a bad one: use it once most of them are useful.",
      "exalt-refill":
        "{0}: fills the slot the annulment opened with a random modifier.",
      "pool":
        "In the {0}: {1} of the {2} modifier types that can roll here help the build:",
      "pool-none":
        "In the {0}: none of the {1} modifier types that can roll here helps the build. The exalt only takes up the slot.",
      "desecrate-instead":
        "Or, instead of the {0}: desecrate (Abyss). An abyssal bone fills the only slot with a hidden modifier from the abyss list, revealed afterwards.",
      "desecrate-refill":
        "Or desecrate (Abyss): an abyssal bone fills the open slot with a hidden modifier, revealed afterwards.",
      "quality": "{0}: raises the quality up to 20% (now {1}%).",
      "socket": "{0}: adds a rune socket ({1} of {2}).",
      "done": "Done: every affix is filled with useful modifiers.",
      "vaal":
        "Optional: {0} corrupts it. It can improve or ruin the item, and locks it.",
    },
    omens: "Omens:",
    repin:
      "Pinned before the workshop existed: pin it again in Ctrl+D to diagnose it.",
    remove_pick: "Remove {0} from the workshop",
  },

  checker: "Open Build Checker",
  no_league: "Select a trade league to open a search.",
  references: {
    "fire": "Fire resistance",
    "cold": "Cold resistance",
    "lightning": "Lightning resistance",
    "chaos": "Chaos resistance",
    "life": "Maximum life",
    "energy-shield": "Maximum energy shield",
  },
  pin: "Pin in the Item Workshop",
  pinned: "Open in the Item Workshop",
  inspected: "Item level {0}",
};

export const upgradePt: typeof upgradeEn = {
  name: "Oficina do Item",
  workshop: {
    intro:
      "Escolha uma peça. A Oficina diz se vale craftar, o que falta nela e o que fazer agora.",
    look: "O que ela tem",
    no_worn: "Carregue a sua build para ver aqui as peças que você usa.",
    pin_hint:
      "Para trazer outro item: passe o mouse nele no jogo, aperte Ctrl+D e clique no alfinete.",
    pin_tip_title: "Dica",
    pin_hint_before:
      "Para trazer qualquer item do jogo: passe o mouse sobre ele, aperte",
    pin_hint_after: "e clique no alfinete.",
    no_build: "Carregue uma build para ver o que falta na peça.",
    missing: "O que ainda falta nela",
    spent: "Gasto até agora:",
    options: "Todas as moedas e se funcionam agora",
    cost: "Custo (ex)",
    plan: "O que fazer",
    plan_anyway: "Se ainda quiser craftar esta",
    now: "Faça agora",
    see_mods: "O que pode sair",
    tier_hint: "Tier do mod nesta base: T1 é o melhor",
    no_mods: "Ainda sem mods.",
    free: "1 livre | {n} livres",
    full: "cheio",
    verdict: {
      locked: "Esta peça não muda mais com moedas.",
      start: "Base limpa: dá para começar um craft.",
      improve:
        "Vale melhorar: {useful} dos {total} mods servem para a sua build.",
      replace:
        "Melhor trocar: só {useful} dos {total} mods servem para a sua build.",
      behind:
        "Tem mods que ajudam, mas a peça como um todo ficou para trás: melhor procurar outra.",
      done: "Está ótima: {useful} dos {total} mods servem para a sua build.",
      unknown: "Carregue uma build para saber se vale craftar.",
    },
    pick: "Itens fixados",
    prefixes: "Prefixos",
    suffixes: "Sufixos",
    helps: "Ajuda: {0}",
    no_help: "Não cobre nenhuma lacuna da build",
    nothing_missing:
      "Este item cobre todas as lacunas que o Verificador achou.",
    options_hint:
      "Riscado: não funciona neste item agora. Passe o mouse para ver o motivo.",
    option_ok: "Funciona neste item agora.",
    option_plan: "Funciona agora e está no plano acima.",
    option_names: {
      essence: "Essências",
      desecrate: "Profanar (abismo)",
      temple: "Templo (Vaal)",
    },
    block: {
      "corrupted": "O item está corrompido.",
      "mirrored": "O item é um espelho.",
      "sanctified": "O item está santificado.",
      "unique": "Não funciona em item único.",
      "not-equipment": "Só para equipamento.",
      "needs-normal": "Precisa de item normal (branco).",
      "needs-magic": "Precisa de item mágico (azul).",
      "needs-rare": "Precisa de item raro (amarelo).",
      "needs-magic-or-rare": "Precisa de item mágico ou raro.",
      "magic-full": "O item mágico já tem os dois mods.",
      "rare-full": "Todos os afixos estão ocupados: anule um antes.",
      "no-mods": "O item não tem mod que dê para mexer.",
      "few-mods": "Precisa de 4 ou mais mods.",
      "has-fractured": "O item já tem um mod fraturado.",
      "has-desecrated": "O item já tem um mod profanado.",
      "no-essence": "Não há essência para este tipo de item.",
      "quality-max": "A qualidade já está em 20%.",
      "no-quality": "Este tipo de item não tem moeda de qualidade.",
      "sockets-full": "Todos os encaixes de runa já existem.",
      "no-sockets": "Este tipo de item não tem encaixe de runa.",
      "needs-corrupted": "Os crafts do Templo só funcionam em item corrompido.",
    },
    plan_empty: "Nenhuma sugestão para este item.",
    step_done: "Feito",
    later: "depois",
    later_hint:
      "Vem mais adiante no craft; libera quando os passos de cima estiverem feitos.",
    covers: "cobre {0}",
    reasons: {
      "res": "{0} (faltam {1})",
      "chaos": "Resistência a caos ({0} / {1})",
      "pool": "Vida e escudo de energia ({0} / {1})",
      "spirit": "Espírito (faltam {0})",
      "gem-level": "Nível de gemas ({0})",
      "priority": "Prioridade {0} do guia",
    },
    side: {
      prefix: "prefixo",
      suffix: "sufixo",
      any: "qualquer",
    },
    advice: {
      "locked": {
        corrupted: "Corrompido: moedas de crafting não mudam mais este item.",
        mirrored: "Espelhado: este item não pode mais ser alterado.",
        sanctified: "Santificado: este item não pode mais ser alterado.",
      },
      "unique":
        "Único: os mods são fixos. Só um {0} mexe nele (corrompe, resultado aleatório).",
      "make-magic": "Transforme em mágico com um {0}.",
      "essence":
        "Use uma essência: o item mágico vira raro com o mod garantido.",
      "essence-perfect":
        "Essência perfeita: troca um mod aleatório pelo mod garantido dela.",
      "regal": "{0}: o item mágico vira raro com um mod novo.",
      "fracture":
        "{0} trava um mod aleatório para sempre (precisa de 4 ou mais). Vale enquanto {1} está entre eles.",
      "exalt": "{0}: adiciona um mod aleatório (lado livre: {1}).",
      "exalt-steer":
        "{0} com o presságio abaixo: adiciona um mod só no {1}, o lado onde estão os mods da build.",
      "desecrate":
        "Profanar (abismo): um osso abissal adiciona um mod profanado escondido, revelado depois (lado: {0}).",
      "annul": "{0}: remove um mod aleatório. Estes não ajudam a build:",
      "annul-later":
        "{0}: se entrar um mod que não ajuda a build, remove um aleatório.",
      "fracture-later":
        "{0}: quando o item tiver 4+ mods e um bom, trava um aleatório para sempre.",
      "fracture-odds":
        "{0} trava um mod aleatório para sempre. Hoje só {1} de {2} ajudam a build, então tende a travar um ruim: use quando a maioria for útil.",
      "exalt-refill":
        "{0}: preenche com um mod aleatório o espaço que a anulação abriu.",
      "pool":
        "No {0}: {1} dos {2} tipos de mod que podem sair aqui ajudam a build:",
      "pool-none":
        "No {0}: nenhum dos {1} tipos de mod que podem sair aqui ajuda a build. O Exaltado só ocuparia o espaço.",
      "desecrate-instead":
        "Ou, em vez do {0}: profanar (abismo). Um osso abissal preenche o único espaço com um mod escondido da lista do abismo, revelado depois.",
      "desecrate-refill":
        "Ou profanar (abismo): um osso abissal preenche o espaço aberto com um mod escondido, revelado depois.",
      "quality": "{0}: sobe a qualidade até 20% (está em {1}%).",
      "socket": "{0}: adiciona um encaixe de runa ({1} de {2}).",
      "done": "Pronto: todos os afixos estão ocupados com mods úteis.",
      "vaal":
        "Opcional: {0} corrompe. Pode melhorar ou estragar o item, e trava ele.",
    },
    omens: "Presságios:",
    repin:
      "Fixado antes da Oficina existir: fixe de novo no Ctrl+D para diagnosticar.",
    remove_pick: "Tirar {0} da Oficina",
  },

  checker: "Abrir Verificador de Build",
  no_league: "Selecione uma liga no trade para abrir a busca.",
  references: {
    "fire": "Resistência a fogo",
    "cold": "Resistência a gelo",
    "lightning": "Resistência a raio",
    "chaos": "Resistência a caos",
    "life": "Vida máxima",
    "energy-shield": "Escudo de energia máximo",
  },
  pin: "Fixar na Oficina do Item",
  pinned: "Abrir na Oficina do Item",
  inspected: "Nível do item {0}",
};
