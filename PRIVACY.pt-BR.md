# Privacidade

[In English](./PRIVACY.md)

O Overgrim não tem telemetria, conta nem servidor próprio. Não recebemos nada sobre você ou sobre como usa o app.

## O que fica no seu computador

- Configurações, buscas salvas e posição das janelas: `%APPDATA%\Overgrim`. Desinstalar mantém essa pasta; apague-a para limpar tudo. A entrada de inicialização no registro do Windows só é gravada se você ligar **Abrir com o Windows** (desligado por padrão).
- O log do jogo (`Client.txt`), lido só se você ligar, para saber a sua área e o seu nível.
- Os arquivos do Path of Building, lidos para analisar a build. O app nunca grava nessa pasta.
- O log do próprio app: um arquivo por dia, por 3 dias, em `%APPDATA%\Overgrim\apt-data\logs`. Ele nunca guarda o que você digita.
- O filtro de loot, gravado na pasta do próprio jogo quando você salva.
- A área de transferência, lida quando você aperta o atalho de item. O app só usa se for texto de item do jogo.

## Com quem o app fala

Como em qualquer site, cada um vê o seu endereço IP e o pedido.

| Endereço | Quando | O que vai |
| --- | --- | --- |
| `pathofexile.com` e os sites regionais | Buscas no trade e ligas | A busca, e a sua sessão se você entrou no trade |
| `web.poecdn.com` | Ícones do jogo, câmbio e castelos | O nome do arquivo |
| `api.exiledexchange2.dev` | Preços | A liga |
| `poe.ninja`, `pobb.in`, Maxroll e parecidos | Só quando você cola um link de build | O link |
| `poeprices.info` | Só se você ligar a previsão de preço dele (vem desligada) | O texto do item |
| `poe2wiki.net` | Retratos na janela de história | O nome do arquivo |
| `cdn.poe2db.tw` | Figuras das passivas do Atlas e de ascendência | O nome do arquivo |
| `toolsfera.com` | Só quando você envia um bug, sugestão ou elogio pelo app | O que você escreveu e o que a janela mostra |
| `github.com` | Atualizações do app (só se você ligar atualização automática, desligada por padrão, ou conferir manualmente), dados novos do jogo, avisos do projeto e a base do filtro de loot | Nada sobre você |

**O login do trade** abre o site oficial numa janela. O app nunca vê a sua senha; o cookie da sessão fica na pasta acima, como num navegador, e só vai para o site oficial.

**Os relatos** (bug, sugestão ou elogio) só vão quando você clica em Enviar. A janela mostra tudo o que vai: versão do app, idiomas, liga e, se você deixar marcado, o log de hoje sem o seu usuário do Windows, conta, personagem, e-mails ou sessões. O site guarda o log por 30 dias e o relato por 12 meses. Para apagar antes, peça pelo mesmo formulário com o código do relato.

**A IA** vem desligada. Se você ligar, o app roda o comando que você configurou e entrega o item ou a build da pergunta. O que acontece com esse texto depende do serviço de IA que você escolheu.

## Proteções

- O servidor interno do app só atende o próprio app: nenhum site aberto no navegador consegue ler as suas configurações nem mandar comandos.
- As atualizações vêm só deste repositório, por HTTPS, e são conferidas com o hash publicado.
- Para relatar um problema, veja [SECURITY.md](./SECURITY.md).
