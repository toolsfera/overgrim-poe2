export const feedbackEn = {
  open: "Report a bug, suggest or praise",
  title: "Talk to us",
  intro: "A bug, an idea or a kind word. It takes a minute.",
  kind: "What is it about?",
  kinds: { bug: "Bug", idea: "Suggestion", praise: "Praise" },
  kinds_hint: {
    bug: "Something broke or showed up wrong",
    idea: "Something the app could do",
    praise: "Something you liked",
  },
  message: {
    bug: "What went wrong?",
    idea: "What would you like the app to do?",
    praise: "What did you like?",
  },
  message_hint: {
    bug: "What you did, what you expected and what showed up.",
    idea: "Tell us when in the game this would help.",
    praise: "It makes our day.",
  },
  too_short: "Write a little more, so we can understand.",
  bad_contact: "Check the e-mail, or leave it empty.",
  item: "Is it about an item?",
  item_hint: "Hover it in the game, press Ctrl+Alt+C and paste here.",
  item_paste: "Paste the item text",
  contact: "Want a reply?",
  contact_hint: "Leave your e-mail. It is optional and used only for that.",
  contact_example: "you{'@'}example.com",
  along: "What goes with it",
  can_publish: "You may publish it on the site, without my e-mail",
  outdated:
    "Version {0} is out and may already fix this. You can still send it.",
  with_log: "Send today's log, without your name or what you type",
  see_all: "See everything that goes with it",
  no_log: "Today's log is empty.",
  promise: "Nothing leaves your computer until you click Send.",
  github: "Prefer it public? Use GitHub",
  send: {
    bug: "Send bug",
    idea: "Send suggestion",
    praise: "Send praise",
  },
  sent: "Got it, thank you!",
  sent_code: "Keep this code if you want to ask about your report.",
  copy_failed: "Could not copy. Select the code and press Ctrl+C.",
  another: "Send another",
  errors: {
    "not-ready": "Sending is not on yet: the site does not receive reports.",
    "offline":
      "No connection to the site. Your text is saved: try again later.",
    "invalid":
      "The site refused this report. Try a shorter text or send it without the log.",
    "busy":
      "Many reports from your connection. Your text is saved: try again in {0} min.",
    "server":
      "The site is having trouble. Your text is saved: try again later.",
  },
};

export const feedbackPt: typeof feedbackEn = {
  open: "Reportar bug, sugerir ou elogiar",
  title: "Fale com a gente",
  intro: "Um bug, uma ideia ou um elogio. Leva um minuto.",
  kind: "Sobre o que é?",
  kinds: { bug: "Bug", idea: "Sugestão", praise: "Elogio" },
  kinds_hint: {
    bug: "Algo quebrou ou apareceu errado",
    idea: "Algo que o app podia fazer",
    praise: "Algo de que você gostou",
  },
  message: {
    bug: "O que deu errado?",
    idea: "O que você queria que o app fizesse?",
    praise: "Do que você gostou?",
  },
  message_hint: {
    bug: "O que você fez, o que esperava e o que apareceu.",
    idea: "Conte em que momento do jogo isso ajudaria.",
    praise: "Isso alegra o nosso dia.",
  },
  too_short: "Escreva um pouco mais, para dar para entender.",
  bad_contact: "Confira o e-mail, ou deixe em branco.",
  item: "É sobre um item?",
  item_hint: "Passe o mouse nele no jogo, aperte Ctrl+Alt+C e cole aqui.",
  item_paste: "Cole o texto do item",
  contact: "Quer resposta?",
  contact_hint: "Deixe o seu e-mail. É opcional e só serve para isso.",
  contact_example: "voce{'@'}exemplo.com",
  along: "O que vai junto",
  can_publish: "Podem publicar no site, sem o meu e-mail",
  outdated:
    "A versão {0} já saiu e pode ter corrigido isto. Dá para enviar mesmo assim.",
  with_log: "Mandar o log de hoje, sem o seu nome e sem o que você digita",
  see_all: "Ver tudo o que vai junto",
  no_log: "O log de hoje está vazio.",
  promise: "Nada sai do seu computador antes de você clicar em Enviar.",
  github: "Prefere que seja público? Use o GitHub",
  send: {
    bug: "Enviar bug",
    idea: "Enviar sugestão",
    praise: "Enviar elogio",
  },
  sent: "Recebemos, obrigado!",
  sent_code: "Guarde este código se quiser perguntar sobre o seu relato.",
  copy_failed: "Não deu para copiar. Selecione o código e aperte Ctrl+C.",
  another: "Enviar outro",
  errors: {
    "not-ready": "O envio ainda não está ligado: o site não recebe relatos.",
    "offline":
      "Sem conexão com o site. O seu texto está guardado: tente mais tarde.",
    "invalid":
      "O site recusou este relato. Tente um texto menor ou mande sem o log.",
    "busy":
      "Muitos relatos da sua conexão. O seu texto está guardado: tente em {0} min.",
    "server":
      "O site está com problema. O seu texto está guardado: tente mais tarde.",
  },
};
