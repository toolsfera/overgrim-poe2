export const feedbackEn = {
  open: "Report a bug, suggest or praise",
  title: "Talk to us",
  kinds: { bug: "Bug", idea: "Suggestion", praise: "Praise" },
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
  item: "Paste an item text",
  item_hint:
    "If it is about an item: hover it in the game, press Ctrl+Alt+C and paste here.",
  contact: "E-mail, if you want a reply (optional)",
  can_publish: "You may publish it on the site, without my e-mail",
  outdated:
    "Version {0} is out and may already fix this. You can still send it.",
  with_log: "Send today's log, without your name or what you type",
  see_all: "See everything that goes with it",
  no_log: "Today's log is empty.",
  promise: "Nothing leaves your computer until you click Send.",
  github: "Prefer it public? Use GitHub",
  send: "Send",
  sent: "Got it, thank you!",
  sent_code: "Your report is {0}. Keep the code if you want to ask about it.",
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
  kinds: { bug: "Bug", idea: "Sugestão", praise: "Elogio" },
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
  item: "Colar o texto de um item",
  item_hint:
    "Se for sobre um item: passe o mouse nele no jogo, aperte Ctrl+Alt+C e cole aqui.",
  contact: "E-mail, se quiser resposta (opcional)",
  can_publish: "Podem publicar no site, sem o meu e-mail",
  outdated:
    "A versão {0} já saiu e pode ter corrigido isto. Dá para enviar mesmo assim.",
  with_log: "Mandar o log de hoje, sem o seu nome e sem o que você digita",
  see_all: "Ver tudo o que vai junto",
  no_log: "O log de hoje está vazio.",
  promise: "Nada sai do seu computador antes de você clicar em Enviar.",
  github: "Prefere que seja público? Use o GitHub",
  send: "Enviar",
  sent: "Recebemos, obrigado!",
  sent_code:
    "O seu relato é o {0}. Guarde o código se quiser perguntar sobre ele.",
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
