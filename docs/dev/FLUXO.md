# Fluxo de desenvolvimento

Vale para pessoa e para qualquer IA, no app (`overgrim-poe2`) e no site (`overgrim-poe2-site`).

**Regra de ouro:** entrar na `main` não lança versão do app. A `main` guarda o que está pronto; a versão é uma decisão à
parte, do dono. O site é diferente: entrou na `main`, vai ao ar.

```
spec → branch → pull request → main → (quando o dono decidir) release/X.Y.Z → rascunho → teste → Publish
```

## O que cada ação publica

| Ação | O que chega em quem usa |
| --- | --- |
| Commit ou push numa branch | Nada |
| Juntar na `main` do app | Nada no app instalado, salvo se mudou `renderer/public/ext-data`. A página de atualizações do site mostra a prévia |
| Juntar na `main` do site | O site novo, sozinho, uns 5 minutos depois, se os testes passarem |
| Rodar **Addon Release** | Nada: cria um rascunho que só o dono vê |
| Clicar em **Publish release** | A versão nova, para todos, a entrada na página de atualizações e a análise do VirusTotal |

## 1. Spec

- Mudança de uma frase, em até 3 arquivos: sem spec. O resto começa em `.specs/features/backlog/<nome>/spec.md`.
- Ao começar, a pasta vai para `doing/`. Só vai para `done/` depois de juntada na `main` e conferida pelo dono.
- Toda spec tem uma seção **Entrega**:

```markdown
## Entrega

- **Branch:** feat/<nome>
- **Versão:** novidade | correção | só dados | nenhuma
- **Release alvo:** AAAA-MM-DD | sem data | sem release
- **Novidade para o jogador:** a linha que vai para o site, em pt e en, ou "nenhuma"
- **Capturas do site:** quais imagens mudam, ou "nenhuma"
- **Outro repositório:** o que o site ou o app precisa mudar junto, ou "nada"
```

## 2. Branch

Trabalhe sempre direto na pasta principal do repositório, **numa branch só** (a branch em uso, sem abrir branches paralelas sem o dono pedir) e **sem git worktree** (em Temp nem em outra pasta).

Sempre a partir da `main` atualizada. Nada de commit direto na `main`.

| Nome | Para quê |
| --- | --- |
| `feat/<spec>` | Novidade |
| `fix/<assunto>` | Correção |
| `docs/<assunto>` | Documento, teste, arrumação |
| `patch/<versão>` | Dados de um patch do jogo. É o robô que abre |
| `release/X.Y.Z` | Fechar uma versão. Só isso entra nela |

Mudança que precisa dos dois repositórios usa o mesmo nome de branch nos dois. Junte primeiro quem recebe (o site) e
depois quem envia (o app).

## 3. Enquanto desenvolve

- Um commit por assunto. Sem link de sessão de IA na mensagem.
- Mudou algo que o jogador percebe? Na mesma branch: uma linha em `## Unreleased` do `CHANGELOG.md` (inglês) e uma em
  `renderer/src/ext/dev/release/news/next.json` (pt e en, curta).
- O merge manda essa novidade para a página de atualizações do site, em **Na próxima versão**: sem download e sem aviso. Ela
  vira versão de verdade quando o dono clica em **Publish release**. Sem a linha em `next.json`, o CI recusa o pull
  request. Mudança que o jogador não percebe leva `Novidade: nenhuma` numa linha do commit.
- **Nunca** mude a versão em `main/package.json` à mão. O teste falha.
- **Overlay em dev:** não fique abrindo e fechando o app durante as edições. Ao terminar todas as alterações, garanta o app rodando da pasta principal (`npm run dev`, reiniciando uma única vez se o HMR tiver recarregado ou quebrado o overlay) e confira no log e nos processos se o overlay abriu corretamente, sem erros de console.

### Testes

**A cada mudança, só os testes do que você mexeu.** A suíte inteira roda uma vez, ao fechar a implementação, antes do pull
request. Mudou só documento ou texto? Não precisa de teste.

| Onde | Teste focado |
| --- | --- |
| App, em `renderer` | `npx vitest run <pasta ou nome>`, como `src/ext/core/game-data` |
| App, processo principal | `npx vitest run --root ../tests/main-ext <nome do teste>` |
| Site, em `front` | `npx vitest run <nome>`, como `projectTalk`, e `npx eslint <arquivos mudados>` |
| Site, em `api` | `php vendor/bin/phpunit --no-progress tests/<Módulo>` |

Se a suíte inteira falhar no fim, corrija com o teste focado e repita só o que falhou. O pull request roda tudo de novo
no GitHub.

## 4. Juntar na `main`

Abra um pull request. Ele entra quando:

- [ ] a suíte inteira passou uma vez, com a implementação fechada (`AGENTS.md` de cada repositório);
- [ ] a seção **Entrega** da spec foi cumprida;
- [ ] o dono pediu. Push e merge só com o ok dele, que pode valer para o pedido inteiro.

O GitHub recusa push direto na `main` dos dois repositórios, de qualquer conta. Quem junta é o agente, pelo pull request:

```
gh pr merge <número> --rebase --delete-branch
```

No site, confira o workflow **Publicar site** depois de juntar. Deu errado no ar? **Actions → Publicar site → Run
workflow → rollback** volta à versão anterior; em seguida, corrija na `main`, porque o próximo merge publica de novo.

Pull request aberto pelo robô de patch não dispara os testes. Feche e reabra com a conta do dono, e eles rodam.

## 5. Lançar uma versão do app

Só quando o dono pedir. O passo a passo é o da skill `lancar-versao`.

Quando o dono definir o dia, registre o ciclo em `.specs/releases/AAAA-MM-DD/spec.md` (horário de São Paulo).
Vincule as specs pelo campo **Release alvo** e liste os trabalhos pelo slug. A data identifica o ciclo antes de escolher o número.

No dia combinado, faça o corte com o que já entrou na `main` e passou no CI. Compare as specs com o CHANGELOG
e `news/next.json` para incluir também correções pequenas. Passe o que ainda está em revisão para o próximo ciclo.
O candidato segue o teste de atualização no Windows antes da publicação.

| O que entrou | Número |
| --- | --- |
| Só correção | 0.1.0 → 0.1.**1** |
| Alguma novidade | 0.1.0 → 0.**2**.0 |
| Só dados do jogo | Sem versão: chegam sozinhos |
| Dados num formato que o app antigo não lê | Versão nova, com o `GAME_DATA_SCHEMA` maior |

1. Capturas em dia (passo 6).
2. Branch `release/X.Y.Z` e `node renderer/src/ext/dev/release/release.mjs prepare X.Y.Z`. O comando recusa se faltar
   texto no `CHANGELOG`, a novidade do site ou alguma captura.
3. Pull request, merge e **Addon Release**: sai o rascunho. A descrição vem de `news/X.Y.Z.json`: português, depois
   inglês, tudo em lista. Não a edite à mão no GitHub.
4. O dono instala, testa no jogo e clica em **Publish release**. A tag nasce aí, e a página de atualizações recebe a
   entrada sozinha.
5. O workflow **VirusTotal** analisa o instalador e o portátil e põe o resultado nas notas. Se algum antivírus acusar,
   ele abre uma issue: espere a conferência do dono antes de divulgar. Nunca envie um rascunho, porque o que entra no
   VirusTotal fica acessível a outras pessoas.

Achou problema no rascunho? Corrija numa `fix/`, junte e rode o Addon Release de novo. Versão publicada nunca é
refeita: sai o próximo número.

## 6. Capturas do site

O site mostra telas reais do app, então tela mudada é imagem velha.

```
node renderer/src/ext/dev/showcase/captures.mjs check
```

Compara cada imagem com os arquivos que a desenham, inclusive os dados do jogo, e lista as que envelheceram.

1. Refaça as listadas, em português e inglês, pelo `docs/companion/CAPTURAS.md` do site.
2. Troque os arquivos numa branch do site e confira a página e os marcadores do manual.
3. `captures.mjs mark <imagem>...` registra que estão em dia. Também vale quando você abriu a tela e viu que ela
   continua igual. Nunca marque sem olhar.

Tela nova no site? Inclua a imagem em `renderer/src/ext/dev/showcase/site-captures.json`. Texto trocado só nos
arquivos de idioma não é detectado: anote na **Entrega** da spec.

## 7. Patch do jogo

O robô refaz os dados e abre a branch `patch/...`. Siga `.claude/skills/atualizar-patch/ROTEIRO.md`.

| O que mudou | Caminho |
| --- | --- |
| Só números | Revisar e juntar |
| A fonte trocou nomes (título com ⚠️) | Traduzir em `pob-names.mjs`, numa `fix/`, e refazer os dados |
| O jogo tem um tipo novo de coisa | Aviso pelo painel do site, spec e versão nova do app |

Depois de juntar, rode o passo 6: tiers novos também envelhecem as imagens.
