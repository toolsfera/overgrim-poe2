/**
 * Do que cada janela trata, nas palavras de quem pergunta (português e inglês). Serve de
 * pista para a IA e de busca quando ela está desligada. Janela nova entra aqui também.
 */
export const WINDOW_TOPICS: Record<string, string> = {
  "price-check":
    "preço vale valor quanto vender vendo item mouse guardar jogar fora presta serve melhor equipar comparar mods tier; price worth sell keep item upgrade compare",
  "ext-build-checker":
    "build guia path of building pob falta resistência vida trocar equipamento gema próxima etapa respec passivas árvore nível próximo upgrade fraco morrendo; build guide missing gear passive tree weak dying",
  "ext-upgrade":
    "craft craftar melhorar item próximo passo orbe exaltar continuar parar oficina; crafting next step improve orb",
  "ext-bases":
    "base bases tipo armadura arma escudo defesa dano requisitos força destreza inteligência; base item armour weapon requirements",
  "ext-gems":
    "gema gemas habilidade suporte suportes skill combina encaixe espírito; gem gems skill support links spirit",
  "ext-gem-steps":
    "fixar trocas de gemas na tela durante o jogo lista passos; pin gem swaps on screen steps list",
  "experience-tracker":
    "xp experiência upar nível rápido farmar área rende hora; experience level leveling farm hour",
  "ext-essences": "essência essências garantir mod; essence guaranteed mod",
  "ext-omens": "presságio presságios ritual; omen omens",
  "ext-augments":
    "runa runas núcleo ídolo encaixe soquete encaixar; rune runes soul core idol socket",
  "ext-mods-by-base":
    "mod mods afixo prefixo sufixo tier possível sair chance peso nível de item; affix prefix suffix possible roll weight item level",
  "ext-craft-log":
    "antes depois orbe usei mudou histórico craft; before after orb history",
  "ext-unique-ranking":
    "único únicos valiosos caros drop ranking liga; unique valuable expensive",
  "ext-currency-exchange":
    "moeda moedas câmbio trocar divino exaltado caos cotação converter; currency exchange divine exalted chaos rate convert",
  "item-search":
    "procurar buscar comprar preço item pelo nome sem ter; buy find item name price",
  "library":
    "guardar salvar itens lista comparar depois coleção; save items list later",
  "stash-search":
    "baú stash botão destacar filtrar aba; stash button highlight tab",
  "ext-game-search":
    "busca baú vendedor regex pedra-guia waystone mapa filtrar destacar perigoso texto; search stash vendor regex waystone highlight",
  "ext-stash-guide":
    "organizar baú aba abas comprar loja pontos afinidade guardar bagunça cheio lotado quádrupla monetária comerciante; organize stash tab tabs buy shop points affinity full quad currency merchant",
  "ext-lookup":
    "o que é como funciona significa dúvida guia tudo termo pesquisar; what is how does it work meaning look up",
  "ext-campaign":
    "campanha ato áreas bônus permanente recompensa missão quest passiva; campaign act area permanent bonus reward quest",
  "ext-campaign-now":
    "onde estou onde ir agora falta pegar área atual chefe rota caminho perdido; where am i go next current area boss route lost",
  "ext-lore":
    "história lore personagem quem é enredo chefe; story lore character who is plot",
  "timer": "cronômetro tempo corrida contar; timer time race stopwatch",
  "image-strip":
    "imagem imagens referência layout mapa print; image picture reference layout",
  "notepad": "anotar anotação nota lembrar lembrete texto; note notes remember",
  "ext-endgame":
    "endgame atlas pinnacle supremo árbitro arbiter xesht bodach kulemak atziri sevira fragmento cidadela fortaleza monólito ascendência provação sekhemas caos pontos; atlas pinnacle boss key citadel fortress ascendancy trial",
  "ext-league-mechanics":
    "mecânica mecânicas liga fenda delírio ritual expedição abismo templo essência caixa-forte altar tropas reforja supplies; league mechanic breach delirium expedition abyss temple strongbox shrine troops reforging",
  "ext-endgame-castles":
    "castelo castelos facção conquistadores maraketh karui ezomyte; castle faction conquerors",
  "ext-map-session":
    "mapa mapas mortes lucro sessão quanto ganhei tempo; map maps deaths profit session earned",
  "ext-loot-filter":
    "filtro loot chão esconder mostrar som drop itens caindo barulho; loot filter hide show sound drop ground",
  "settings":
    "configurar configuração atalho tecla idioma visual tema skin som ia volume; settings hotkey key language theme skin",
};
