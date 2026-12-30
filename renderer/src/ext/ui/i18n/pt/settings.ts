export const settingsPt = {
  settings: {
    app: {
      title: "Inicialização e atualizações",
      start_with_windows: "Abrir com o Windows",
      start_with_windows_hint:
        "Vale só para o app instalado no Windows (não afeta o modo portátil nem dev).",
      auto_update: "Atualizar o app automaticamente",
      auto_update_hint:
        "Quando ligado, verifica e baixa novas versões em segundo plano para instalar ao sair ou com um clique.",
    },
    /** A frase embaixo do título de cada página. */
    pages: {
      hotkeys: "Clique num campo e aperte a tecla. Backspace limpa.",
      general: "Idioma, inicialização, arquivos do jogo e o overlay.",
      chat: "Uma tecla escreve um comando no chat do jogo.",
      skins: "A cara do app: tema, molduras e o desenho de cada peça.",
      layout: "Onde as janelas abrem e o que acontece com o jogo.",
      xp: "A faixa que diz se a área ainda dá boa experiência.",
      price: "O que aparece ao olhar um item e como a busca de preço funciona.",
      maps: "Quais mods de mapa merecem aviso.",
      waystone: "O que torna uma pedra-guia perigosa para a sua build.",
      ai: "Opcional. Usa um assistente instalado no seu PC (Claude, Gemini ou Codex) para responder perguntas e traduzir notas.",
      help: "As dicas que aparecem ao olhar um preço.",
      debug: "Para descobrir por que algo não funcionou.",
      about: "Versão, atualizações, contato e de onde vêm os dados.",
    },
    /** Títulos das páginas que vieram do EE2. */
    page: {
      commands: "Comandos",
      record: "Registro",
      tips: "Dicas",
      map_mods: "Mods de mapa",
      map_mods_intro: "Para cada mod: avisar, tratar como mortal ou como bom.",
      trade_load: "Consultas ao site do trade",
      trade_load_intro:
        "Mais consultas dão um preço mais certo, mas o site limita quantas você faz.",
      fine: "Ajustes finos",
      read_log: "Ler o log do jogo",
      read_log_hint:
        "É o Client.txt, um arquivo que o jogo escreve no seu computador. Dele saem a área, o nível e as mortes. Nada sai daqui.",
      contact: "Links e contato",
      language: "Idioma e site",
      game_files: "Arquivos do jogo",
      overlay: "Overlay",
      experimental: "Funções em teste",
      league: "Liga e conta",
      search: "Busca",
      listings: "Anúncios",
      log: "Leitura do jogo",
      windows: "Janelas",
      open_item: "Abrir o item num site",
      item_hotkeys_note:
        "Estes campos definem atalhos de teclado usados no jogo com o mouse sobre um item. Clique num campo e pressione a combinação desejada; Backspace limpa o atalho.",
      find_item: "Achar no baú",
      open_coe: "Abrir a base no Craft of Exile",
      open_filterblade: "Abrir no FilterBlade",
      open_filterblade_hint:
        "Abre com o filtro inicial que você escolheu no FilterBlade.",
      previous: "Dica anterior",
      next: "Próxima dica",
    },
    pieces: {
      title: "Peças",
      intro:
        "Cada escolha muda só o exemplo embaixo dela. Ao salvar, vale para todas as telas do app.",
      icons: "Ícones",
      button: "Botão principal",
      rows: "Linhas das tabelas",
      corners: "Cantos",
      gear: "Peças no Verificador",
      banner: "Cabeçalho das abas",
      gap: "Espaço",
      frame: "Arte dos itens",
      titles: "Títulos",
      surface: "Superfície",
      sample_button: "Buscar no mercado",
      sample_other: "Ver mods",
      sample_item: "Presságio",
      options: {
        icons: {
          "lamina": "Lâmina refinada",
          "pena-lamina": "Pena com lâmina",
          "antigo": "Antigos",
        },
        button: {
          forjado: "Forjado",
          ouro: "Ouro",
          lamina: "Lâmina",
          brasa: "Brasa",
          discreto: "Discreto",
        },
        rows: { faixas: "Faixas", caixas: "Caixas", linhas: "Linhas" },
        corners: { reto: "Retos", arredondado: "Arredondados" },
        gear: { grade: "Grade com arte", lista: "Lista ao lado" },
        banner: { baixo: "Baixo", alto: "Alto" },
        gap: { junto: "Junto", normal: "Normal", solto: "Solto" },
        frame: { moldura: "Com moldura", solta: "Solta" },
        titles: { dourado: "Dourados", claro: "Claros" },
        surface: { classico: "Clássico", foco: "Foco" },
      },
    },
    skins: {
      name: "Skins",
      title: "Tema",
      intro: "O exemplo muda na hora. O app só muda quando você salva.",
      ornate_frames: "Usar molduras ornamentais pintadas nas janelas soltas",
      ornate_frames_hint:
        "Exibe cantos, brasão, laterais e rodapé da skin selecionada. Desligado, usa o contorno SVG leve.",
      texture_opacity: "Opacidade da textura nos painéis",
      fade: "Tempo para as janelas aparecerem",
      fade_off: "na hora",
      fade_hint:
        "Janelas, abas e avisos surgem com um fade. Menos tempo deixa tudo mais rápido; no zero, aparecem na hora.",
      fade_sample: "Exemplo",
      edge_padding: "Respiro nas bordas da tela",
      edge_padding_hint:
        "Espaço entre as janelas e a borda do monitor, em cima, embaixo e nas laterais. A distância entre uma janela e outra não muda.",
      texture_opacity_hint:
        "0% deixa o fundo totalmente liso; valores baixos (10–20%) dão textura sem prejudicar a leitura.",
      preview_title: "Exemplo",
      memes_title: "Memes temáticos desta skin",
      active_badge: "Ativa",
      memes: {
        trash: "Lixo",
        perfect: "Perfeito",
        almost_perfect: "Quase perfeito",
        bricked: "Quebrou",
        rip_map: "Mapa RIP",
        empty: "Baú vazio",
      },
      items: {
        "overgrim": {
          name: "Overgrim",
          tagline:
            "Aço frio gravado, pano carmesim e a fenda de brasa do Encapuzado sobre preto neutro.",
        },
        "forja-wraeclast": {
          name: "Forja de Wraeclast",
          tagline:
            "Rework refinado do padrão: bronze forjado escuro, couro envelhecido, rubi e brasas âmbar.",
        },
        "templo-vaal": {
          name: "Templo Vaal",
          tagline:
            "Pedra mesoamericana esculpida, obsidiana, ouro antigo sangrento e detalhes de jade e carmesim.",
        },
        "fenda-abismo": {
          name: "Fenda do Abismo",
          tagline:
            "Basalto negro fraturado, ferro sombrio e energia violeta etérea inspirada em Breach e Abyss.",
        },
        "catedral-templaria": {
          name: "Catedral Templária",
          tagline:
            "Mármore escuro e ardósia fria, prata envelhecida, filigrana gótica e safira luminosa.",
        },
        "alquimista-arcano": {
          name: "Alquimista Arcano",
          tagline:
            "Couro-pergaminho musgo sombrio, latão oxidado, runas gravadas e brilho esmeralda arcano.",
        },
        "tatico-sombrio": {
          name: "Aço Negro Damasco",
          tagline:
            "Aço Damasco forjado à mão, filigrana escura, rebites de latão queimado e brasa âmbar.",
        },
        "necromante-sangue": {
          name: "Sangue & Osso",
          tagline:
            "Marfim e osso esculpido, ferro forjado negro, rubi sangue carmesim e névoa necromântica.",
        },
        "cristal-glacial": {
          name: "Cristal Glacial",
          tagline:
            "Aço prateado gélido, cristais de gelo translúcidos, runas de geada e brilho ciano ártico.",
        },
        "forja-lava": {
          name: "Forja de Lava & Fogo",
          tagline:
            "Basalto vulcânico rachado, ferro chamuscado negro, veios de magma e brasas de Kitava.",
        },
        "sem-marca": {
          name: "Sem-Marca",
          tagline:
            "Skin clara. Porcelana branca, aço preto e um só vermelho. Eles juram que não têm nenhuma rachadura.",
        },
      },
    },
    waystone: {
      title: "Pedras-guia",
      presets: "Presets",
      intro:
        "Escolha os presets que combinam com o dano e a defesa da sua build.",
      overrides: "Suas mudanças por mod",
      overrides_intro:
        "Valem por cima dos presets. Os mods aparecem no idioma do jogo.",
      search: "Buscar um mod para mudar…",
      empty:
        "Nenhuma mudança ainda. Busque um mod acima para mudar como ele é tratado.",
      no_match: "Nenhum mod com esse texto.",
      preset_label: "Preset",
      preset_none: "nada",
      decision_label: "O que fazer com este mod",
      decision: {
        preset: "Igual ao preset",
        ignore: "Ignorar",
        warning: "Avisar",
        deadly: "Mortal",
      },
      severity: "Severidade",
      reset: "Desfazer minha mudança | Desfazer minhas {n} mudanças",
      reset_done: "Mudanças desfeitas.",
      undo: "Trazer de volta",
      results: "Mostrando {shown} de {total}. Refine a busca para ver o resto.",
    },
    layout: {
      name: "Janelas",
      game: "Com o jogo",
      title: "Painel com abas",
      intro:
        "As janelas grandes (verificador de build, mods por base, gemas…) abrem juntas num painel na lateral, uma aba para cada.",
      dock: "Abrir as janelas grandes no painel com abas",
      side: "Lado da tela",
      side_right: "Direita",
      side_left: "Esquerda",
      fill: "Ocupar a largura livre da tela",
      fill_hint:
        "As janelas soltas ficam numa coluna do outro lado, e o painel ocupa o resto. O respiro nas bordas fica em Skins.",
      width: "Largura mínima do painel",
      width_hint:
        "Em % da largura da tela (25 a 95). Tabelas largas, como Essências e Bases, abrem mais largas. Também dá para arrastar a borda do painel.",
      pause_game: "Pausar o jogo ao abrir o overlay (Shift+Space)",
      pause_game_hint:
        "Manda um Esc ao jogo ao abrir o overlay e outro ao voltar para ele. Só pausa jogando solo. Com o inventário ou outro painel aberto, o Esc fecha o painel em vez de pausar.",
    },
    price_check: {
      view: "O que aparece no item",
      view_intro: "Vale para o Ctrl+D e as outras teclas de item.",
      compact:
        "Modo compacto no Ctrl+D e no Alt+D: a decisão, os mods que importam e o preço",
      ninja: "Mostrar preço rápido e histórico do poe.ninja",
      rare_estimate: "Mostrar estimativa local para itens raros",
      unique_rank: "Mostrar a posição de itens únicos no ranking de mercado",
      mod_tiers:
        "Mostrar o tier de cada mod e até onde o nível do item deixa chegar",
      side_views: "Abrir qualidade e antes e depois junto com o preço",
      potential: "Mostrar o potencial de peças inacabadas no Alt+D",
      travel:
        "Botão para viajar ao refúgio do vendedor (Ctrl+D e Próximo upgrade)",
      travel_hint:
        'Por sua conta e risco: usa o mesmo pedido do site do trade, que a GGG não documenta para apps. Só viaja quando você clica. Precisa estar logado no trade: o botão "Entrar no trade" aparece junto dos anúncios.',
      fun_reactions:
        "Reações com humor (memes) quando a peça é quase perfeita, corrompida etc.",
    },
    build_checker: {
      title: "Verificador de build",
      pob_folder: "Pasta de builds do Path of Building",
      pob_folder_hint:
        "Deixe vazio para usar a pasta padrão do Path of Building.",
      game_folder: "Pasta de planos de build do jogo (.build)",
      game_folder_hint: "Deixe vazio para usar a pasta padrão do jogo.",
    },
    ai: {
      name: "IA",
      use: "Usar a IA",
      fine: "Ajuste fino",
      fine_intro: "Só mexa se o preset não servir.",
      test_title: "Testar",
      enabled: "Usar IA",
      model_preset: "Preset de modelo",
      custom_model: "Configuração personalizada",
      model_preset_hint:
        "Precisa do CLI do provedor instalado e com a conta conectada. Gemini roda pelo Antigravity.",
      models: {
        fast: "Rápido · {0}",
        balanced: "Equilibrado · {0}",
        deep: "Detalhado · {0}",
      },
      command: "Comando",
      args: "Argumentos",
      args_hint:
        'Separados por espaço; use aspas para espaço dentro de um: --model "x y"',
      timeout: "Tempo limite (segundos)",
      translate_notes: "Traduzir as notas dos guias para o idioma da interface",
      test_preset: "Cenário de teste",
      tests: {
        connection: "Conexão · espera OK",
        translation: "Traduzir uma nota de exemplo para português do Brasil",
      },
      test: "Testar",
      testing: "Testando…",
      save_to_test: "Salve as configurações para testar estas mudanças.",
      install_link: "Como instalar o {0}",
      test_prompt: "Reply with exactly: OK",
      result: {
        "ok": "Resposta: {0}",
        "empty": "(vazia)",
        "unexpected_reply": "Esperava OK. Recebi {0}",
        "invalid_translation":
          "Esperava um array JSON com uma nota traduzida. Recebi {0}",
        "disabled": "A IA está desligada nas configurações salvas.",
        "not-configured": "Sem comando nas configurações salvas.",
        "bad-request": "Pedido inválido: {0}",
        "spawn-failed": "Não foi possível iniciar o comando: {0}",
        "missing_cli":
          "{0} não está instalado neste PC. Abri a página oficial com o passo a passo; depois de instalar e entrar na conta, teste de novo.",
        "timeout": "Sem resposta em {0} s.",
        "exit-code": "O comando falhou (código {0}): {1}",
        "output-too-large": "A resposta veio grande demais.",
        "host-unreachable": "O app não respondeu: {0}",
      },
    },
  },
  context_ai: {
    bases: {
      filter: "Quais bases devo marcar para o meu filtro de crafting?",
      level: "Que nível mínimo de item faz sentido para o filtro?",
      missing: "Escolha uma classe ou marque bases para perguntar sobre elas.",
    },
    item: {
      fit: "Como este item se encaixa na minha build?",
      equip: "Vale a pena equipar este item agora?",
      priorities:
        "Quais mods deste item ajudam nas prioridades da minha build?",
      missing:
        "Carregue uma build do PoB no Verificador de Build para comparar.",
    },
    title: "Perguntar à IA",
    history: "Conversas recentes",
    history_clear: "Apagar as conversas salvas deste assunto",
    kinds: { step: "Passo", risk: "Risco", tip: "Dica" },
    workshop: {
      plan: "Monte o plano de crafting deste item para a minha build",
      buy: "Vale mais craftar ou comprar um pronto?",
      risks: "O que pode dar errado em cada passo?",
      missing: "Fixe um item no Ctrl+D para perguntar sobre ele.",
    },
    preset: "Pergunta pronta",
    custom: "Escrever uma pergunta",
    question: "Sua pergunta",
    ask: "Perguntar",
    asking: "Consultando…",
    empty: "A IA não retornou texto.",
    build: {
      priorities: "O que devo melhorar primeiro para avançar na campanha?",
      defenses: "Quais são as principais lacunas nas minhas defesas?",
      guide: "Onde minha build mais diverge da etapa atual do guia?",
      missing: "Carregue uma build do PoB para fazer a análise.",
    },
    campaign: {
      next: "Qual deve ser meu próximo passo na campanha?",
      rewards: "Quais recompensas permanentes faltam e onde pego cada uma?",
      missing: "Selecione uma área da campanha ou ajuste a busca.",
    },
    lore: {
      recap: "O que aconteceu na história até aqui?",
      characters: "Quem são os personagens importantes até aqui?",
      missing: "Nenhum trecho da história está disponível neste limite.",
    },
  },
  about: {
    based_on: "Baseado no",
    patrons: "Agradecimentos (Exiled Exchange 2)",
    site: "Site e manual",
    title: "Sobre e fontes",
    disk: {
      total: "Espaço em disco: cerca de {0}",
      program: "Programa",
      updates: "Instalador da atualização",
      cache: "Arquivos temporários",
      saved: "Suas configurações e progresso",
      note: "Os temporários se refazem sozinhos e deixam o app mais rápido.",
    },
    disclaimer:
      "Este addon é um projeto independente de fãs. Não é da Grinding Gear Games e não é mantido nem endossado por ela.",
    data_rights:
      "Path of Exile 2, os nomes e os textos do jogo são da Grinding Gear Games e aparecem aqui só como referência. Os enfeites das janelas são desenho próprio do addon.",
    sources: "Fontes",
    sources_intro:
      "De onde vêm os dados e as regras. Na dúvida, vale o que o jogo e as notas de patch oficiais dizem.",
    reviewed_at: "Lista revisada em {0}. Ela é conferida a cada patch do jogo.",
  },
  unsaved: {
    button_save: "Salvar",
    button_cancel: "Cancelar",
    button_close: "Fechar",
    dot: "Alterado, ainda não salvo",
    footer: "Alterações não salvas",
    title: "Alterações não salvas",
    body: "Você mudou configurações que ainda não foram salvas. O que fazer com elas?",
    save: "Salvar",
    discard: "Descartar",
    back: "Continuar editando",
  },
  xp: {
    strip: "Faixa",
    how: "Como a conta funciona",
    how_loss:
      "Se o seu nível passa muito do nível da área, ou fica muito abaixo, os monstros dão menos experiência.",
    how_target:
      "A folga é de 3 níveis, mais 1 a cada 16 níveis seus. Os quadrados verdes da faixa são as áreas dentro dela.",
    how_limit:
      "Acima do nível 95, ou em áreas acima do 70, o número pode não ser exato.",
    settings_name: "Experiência",
    format: "Formato da faixa",
    format_full: "Painel completo",
    format_thin: "Linha fina",
    format_hint: "A linha fina fica sobre a barra de XP do jogo.",
    of_xp: "{0} XP",
    gain: "Ganho de experiência",
    explain_lost:
      "O jogo corta {lost}% da experiência porque você está no nível {level} e a área é {area}.",
    explain_full: "Você ganha toda a experiência que os monstros daqui dão.",
    value_hint: "Quanto você ganha da experiência normal nesta área",
    gauge_hint:
      "Um quadrado por nível de área. Verdes rendem 90% ou mais; o mais alto é a área em que você está",
    level: "Nível",
    level_down: "Baixar um nível",
    level_up: "Subir um nível",
    level_hint: "Vem do log do jogo. Corrija aqui se estiver errado",
    area: "Área {0}",
    range: "Melhores: {0} a {1}",
    thin: "Trocar para a linha fina, em cima da barra de XP do jogo",
    full: "Voltar ao painel completo",
    resting: { town: "Na cidade", hideout: "No refúgio" },
    need_level: "Digite seu nível",
    need_area: "Entre numa área para ver o ganho de XP",
    advice: {
      "good": "Vale ficar nesta área",
      "too-low": "Área fraca: vá para uma mais alta",
      "too-high": "Área alta demais: suba uns níveis antes",
    },
  },
  support: {
    label: "Apoiar",
    hint: "Gostou do addon? Pague um café para quem faz",
    title: "Apoiar o addon",
    intro:
      "O addon é grátis, e nada nele muda para quem apoia. Se ele te ajuda, um café ajuda a manter.",
    pix: "Pix",
    pix_alt: "QR code do Pix",
    pix_how: "Aponte a câmera do app do seu banco e escolha o valor.",
    copy: "Copiar código",
    copied: "Copiado",
    copy_failed: "Não deu para copiar. Use o QR code.",
    coffee: "Buy Me a Coffee",
    coffee_alt: "QR code da página no Buy Me a Coffee",
    coffee_how: "Com cartão, de qualquer país. Pelo celular ou no navegador.",
    coffee_open: "Abrir a página",
  },
  hotkeys: {
    group: "Addon",
    item: "Item sob o mouse",
    all: "Abrir tudo",
    all_hint: "Build, antes e depois e preço, lado a lado",
    price_only: "Só o preço",
    build_only: "Só a build (ou o mapa, em waystones)",
    craft_only: "Só antes e depois",
    xp_edit: "Editar a faixa de experiência",
    xp_edit_hint:
      "Deixa mudar o nível e marcar chefes, baús e recompensas sem abrir o Shift+Space. A mesma tecla, Esc ou um clique fora volta ao jogo",
    hide_widgets: "Esconder widgets do jogo",
    hide_widgets_hint:
      "Esconde e mostra o que fica na tela com o overlay fechado, como a faixa de experiência. No Shift+Space tudo continua aparecendo",
    searches: "Buscas salvas do jogo",
    searches_off: "Buscas salvas do jogo (atalhos desligados)",
    repeated: "Tecla já usada em outra ação",
    current: "Atalho:",
    change: "Trocar",
    set: "Definir",
    where: "Abre Configurações → Teclas de atalho",
  },
  controls: {
    scroll_top: "Voltar ao topo",
    clear: "Limpar",
    sort: "Ordenar por",
    sort_by: "Ordenar por {0}. Clique de novo para inverter",
  },
  settings_nav: {
    search: "Buscar configuração…",
    groups: {
      usage: "Uso",
      appearance: "Aparência",
      data: "Dados e jogo",
      advanced: "Ajuda e sobre",
    },
  },
};
