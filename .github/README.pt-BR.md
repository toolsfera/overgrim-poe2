<p align="center"><img src="../main/build/icons/128x128.png" width="96" alt=""></p>

# Overgrim — Path of Exile 2 Overlay by Toolsfera

Overlay de Path of Exile 2 para Windows que deixa você no jogo: price check, verificador de build, filtro de loot, guias de endgame e de campanha, tudo por cima do jogo, em português e inglês. Não injeta no jogo, não lê a memória, não aperta teclas por você e não envia telemetria. É um fork do [Exiled Exchange 2](https://github.com/Kvan7/exiled-exchange-2) e mantém tudo o que o EE2 faz.

[Site e manual](https://toolsfera.com/overgrim/poe2) · [Baixar](https://github.com/toolsfera/overgrim-poe2/releases) · [Read in English](./README.md)

> Este produto não tem nenhuma relação com a Grinding Gear Games nem é endossado por ela.

![Overgrim com o menu e o verificador de build abertos](images/overlay-pt.webp)

## O que ele traz além do Exiled Exchange 2

### Este item vale a pena?

![Price check e Campanha agora](images/price-campaign-pt.webp)

- **Price check** (`Ctrl+D` sobre o item): o nível de cada mod em palavras simples, uma estimativa local para raros e o que fazer com o item (equipar, craftar, vender ou desencantar).
- **Serve na sua build**: quanto o item muda o seu dano e a sua vida efetiva, medido pelo Path of Building que você tem instalado.
- **Pedras-guia**: marca de perigo em cada mod, com opções por build.

### A sua build contra o guia

![Verificador de build](images/build-checker-pt.webp)

- Lê o seu arquivo do Path of Building e um guia opcional, e diz **o que trocar primeiro**.
- **O que ajuda**: reforços e mods em ordem de ganho real, calculado pelo seu Path of Building.
- As etapas das gemas podem ficar fixas na tela do jogo enquanto você sobe de nível.

### Endgame e liga

|  |  |
| --- | --- |
| ![Endgame](images/endgame-pt.webp) | ![Mecânicas da liga](images/league-mechanics-pt.webp) |
| **Endgame**: objetivos em ordem, bônus permanentes, chefes supremos e como chegar neles. | **Mecânicas da liga**: o que fazer em cada uma, o que ela dá e o preço de hoje. |

### Loot, busca e craft

|  |  |
| --- | --- |
| ![Filtro de loot](images/loot-filter-pt.webp) | ![Busca do jogo](images/game-search-pt.webp) |
| **Filtro de loot**: baseado no do NeverSink, com níveis de rigor, destaque do que a sua build usa e sons próprios. | **Busca do jogo**: marque o que procura e cole o texto na busca do baú ou do vendedor. |
| ![Runas, núcleos e ídolos](images/augments-pt.webp) | **Guias**: runas, essências, presságios, bases, mods por base, gemas, ranking de únicos, câmbio, áreas da campanha e a história sem spoiler. Uma caixa de busca encontra tudo. |

Na primeira vez, o app pergunta o idioma e a liga, e um tour mostra cada janela.

## Atalhos padrão

| Atalho           | Ação                                                    |
| ---------------- | ------------------------------------------------------- |
| `Shift + Space`  | Abre ou fecha o overlay                                 |
| `Ctrl + D`       | Consulta de preço (tiers, estimativa local e anúncios)  |
| `Alt + D`        | Avalia e compara o item com a sua build e o guia        |
| `Ctrl + T`       | Janela só de preço                                      |
| `Alt + R`        | Antes e depois no craft                                 |
| `Ctrl + Alt + C` | Cópia avançada do item (quando a consulta pede os mods) |

## Instalação

Windows 10 ou 11, 64 bits. Baixe em [Releases](https://github.com/toolsfera/overgrim-poe2/releases), a **única fonte oficial**:

| Arquivo | Para quem |
| --- | --- |
| `Overgrim-PoE2-Setup-x.y.z.exe` | A maioria. Instala e pode **se atualizar sozinho** (opcional, desligado por padrão nas configurações). |
| `Overgrim-PoE2-Portable-x.y.z.exe` | Abre sem instalar. Avisa de versão nova, mas você baixa. |

- **Instalação por usuário, sem pedir admin.** Configurações, buscas salvas e logs diários ficam em `%APPDATA%\Overgrim` (apagar essa pasta zera tudo; desinstalação pelo menu de aplicativos do Windows).
- **Rastro mínimo no Windows.** A única chave de registro gravada pelo app é a inicialização com o Windows, e só se você ligar **Abrir com o Windows** (desligado por padrão).
- **Atualização só se você quiser.** A verificação e o download automático de novas versões vêm **desligados por padrão**; nada consulta o GitHub por atualização do app sem você ligar ou clicar.
- Funciona ao lado do Exiled Exchange 2, com configurações próprias, mas feche um antes de abrir o outro: os dois usam os mesmos atalhos.

**Aviso do Windows.** Os arquivos ainda não têm assinatura digital, então o SmartScreen pode mostrar "O Windows protegeu o computador". Confira o arquivo (abaixo) e clique em _Mais informações_ e _Executar assim mesmo_.

### Confira o arquivo baixado

Toda release é compilada 100% pelo GitHub Actions a partir de um commit público e traz três formas independentes de conferência:

1. **`SHA256SUMS.txt`** — compare o hash do arquivo baixado com o publicado.
2. **Atestado de build do GitHub** — prova que o binário saiu do workflow deste repositório.
3. **Análise automática no VirusTotal** — disparada ao publicar pelo [`virustotal.yml`](../.github/workflows/virustotal.yml), com o link do relatório nas notas da release.

```powershell
Get-FileHash .\Overgrim-PoE2-Setup-x.y.z.exe
gh attestation verify .\Overgrim-PoE2-Setup-x.y.z.exe --repo toolsfera/overgrim-poe2
```

Mais em [assinatura e conferência](../CODE_SIGNING.md) (em inglês).

## Privacidade, jogo limpo e auditoria rápida

- **Sem telemetria, sem conta e sem anúncio.** Suas configurações ficam no seu computador.
- **Nada joga por você.** Cada ação começa de uma tecla que você aperta, uma ação por tecla.
- Não lê a memória do jogo nem altera os arquivos dele. Usa o texto do item que o próprio jogo copia, e o log do jogo, se você ligar.
- **Parado quando o jogo está fechado.** O hook global de teclado/mouse e a leitura do `Client.txt` são pausados automaticamente enquanto o Path of Exile 2 não está aberto ([`main/src/main.ts`](../main/src/main.ts)).
- A IA é opcional e vem desligada. Ela roda um comando que você mesmo configura.

### Auditoria rápida no código

Quer conferir o que o app acessa sem ler o repositório inteiro? Comece por estes arquivos:

- **Rede e proxy:** [`main/src/proxy.ts`](../main/src/proxy.ts), [`main/src/AppUpdater.ts`](../main/src/AppUpdater.ts), [`main/src/ext/feedback/send.ts`](../main/src/ext/feedback/send.ts)
- **Sistema, arquivos e atalhos:** [`main/src/host-files/GameLogWatcher.ts`](../main/src/host-files/GameLogWatcher.ts), [`main/src/shortcuts/Shortcuts.ts`](../main/src/shortcuts/Shortcuts.ts), [`main/src/ext/startup/login-item.ts`](../main/src/ext/startup/login-item.ts)

Cada endereço com que o app fala, e por quê, está em [PRIVACY.pt-BR.md](../PRIVACY.pt-BR.md).

## Créditos

- [Exiled Exchange 2](https://github.com/Kvan7/exiled-exchange-2) e [Awakened PoE Trade](https://github.com/SnosMe/awakened-poe-trade) (MIT): o app em que este se baseia.
- [Path of Building Community (PoE 2)](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2) (MIT): o cálculo da build e a maior parte dos dados do jogo.
- [Filtro do NeverSink](https://github.com/NeverSinkDev/NeverSink-Filter-for-PoE2) (MIT): base do filtro de loot.
- [RePoE](https://github.com/repoe-fork/poe2), [poe.ninja](https://poe.ninja) e a [Path of Exile 2 Wiki](https://www.poe2wiki.net): dados do jogo, preços e história.
- Dados e arte do jogo © Grinding Gear Games.

A lista completa, com as licenças, está em [NOTICE.md](../NOTICE.md) e no app (Configurações > Addon > Sobre).

## Feito com IA

A maior parte do código foi escrita com ajuda de IA ([Claude Code](https://claude.com/claude-code)), e os ícones e sons foram gerados com modelos de IA. Detalhes em [AI_POLICY.md](../AI_POLICY.md). O Exiled Exchange 2 não aceita contribuição feita com IA, então este fork nunca manda pull request para lá.

## Contribuir

Bugs e ideias são bem-vindos: [CONTRIBUTING.md](../CONTRIBUTING.md). Falhas de segurança: [SECURITY.md](../SECURITY.md). Para compilar: [DEVELOPING.md](../DEVELOPING.md). Como o código é organizado: [docs/dev](../docs/dev).

## Licença

[GPL-3.0-or-later](../LICENSE). Você pode usar, mudar, compartilhar e até vender. Se distribuir a sua versão, precisa publicar o código dela na mesma licença e manter os créditos. Vem sem garantia.

As partes que vêm do Exiled Exchange 2 e do Awakened PoE Trade estão na [licença MIT](../LICENSE-MIT).

Se publicar a sua versão, use outro nome e outro ícone, por favor, para ninguém confundir com esta. Dados e arte do jogo são da Grinding Gear Games e não entram na licença.
