# Formato `.build.json` (build planner do PoE2)

Arquivo que o próprio jogo lê para exibir um guia de build (passivas, gemas e equipamentos por faixa de nível).
Sites de guias (Maxroll e outros) exportam nesse formato e o jogador coloca o arquivo na pasta de builds do jogo.

> **Extensão e pasta reais:** o jogo salva e lê esses arquivos como `.build` (JSON puro, sem BOM) em
> `Documents/My Games/Path of Exile 2/BuildPlanner/`. O addon aceita `.build` e `.build.json`.

> Documentado a partir de um arquivo real exportado pelo Maxroll.
> O exemplo dos testes é nosso (`fixtures/build-plans/synthetic-minions.build.json`). Como o jogo consome o arquivo,
> a **estrutura** deve ser a mesma em qualquer site; o que tende a variar é o **conteúdo dos textos livres**
> (`description`, `additional_text`). Confirmar com arquivos de outros sites assim que possível.

## O que o arquivo é e o que não é

- **É um guia (referência):** diz o que alocar, quais gemas usar e quais stats priorizar em cada slot, por faixa de nível.
- **Não é o estado do personagem:** não traz os mods dos itens equipados, o nível das gemas nem as passivas já alocadas.

Por isso, no build checker, ele é a **build de referência**. A build atual continua vindo do PoB.

## Estrutura

```jsonc
{
  "name": "string",
  "author": "string",
  "link": "https://...",          // página do guia
  "description": "string",        // texto com marcação do jogo (ver abaixo)
  "ascendancy": "Witch3",          // id interno da ascendência (Witch3 = Lich)
  "passives": [Passive],
  "skills": [Skill],
  "inventory_slots": [Slot]
}
```

### `LevelInterval`
`[min, max]` de nível do personagem, inclusivo. Aparece em passivas, gemas, supports e slots.
É o que permite comparar a build atual **com a etapa certa do guia** para o nível do personagem.

### `Passive`
| Campo | Tipo | Observação |
|-------|------|------------|
| `id` | string | Id interno do nó (`spells18`, `minion_offence41`, `AscendancyWitch3Notable5`). Precisa de tabela id → nome/stats. |
| `level_interval` | `[n, n]` | Faixas observadas: `[1,100]`, `[1,44]`, `[45,100]`. Nós com faixas diferentes indicam **respec** (nós de 1–44 são trocados a partir do 45). |
| `additional_text` | string? | Texto livre. O Maxroll usa "Allocation Step #N" e "Next node: X". |

A ordem do array é a ordem de alocação. O número do "Allocation Step" no texto **não** é confiável como
ordenação (há passos repetidos entre as faixas de nível).

### `Skill`
| Campo | Tipo | Observação |
|-------|------|------------|
| `id` | string | Caminho de metadata da gema (`Metadata/Items/Gems/SkillGemVolcano`). |
| `level_interval` | `[n, n]` | Faixas observadas: 1–8, 9–14, 15–29, 30–39, 40–49, 50–100. |
| `support_skills` | `[{ id, level_interval }]`? | Supports ligados à gema naquela faixa. |

**Atenção:** o prefixo varia entre `Metadata/Items/Gem/` e `Metadata/Items/Gems/` no mesmo arquivo
(58 e 98 ocorrências). O parser deve normalizar pelo nome final (`SkillGemVolcano`, `SupportGemLastGasp`).
Sufixos como `Two`/`Three` (`SupportGemBrutalityTwo`) indicam outra versão do support e são gemas distintas.

### `Slot`
| Campo | Tipo | Observação |
|-------|------|------------|
| `inventory_id` | string | `Helm1`, `BodyArmour1`, `Gloves1`, `Boots1`, `Belt1`, `Amulet1`, `Ring1`, `Ring2`, `Weapon1`, `Offhand1`, `Weapon2`, `Offhand2` (troca de arma), `Flask1`, `Trinket1` (charms). |
| `slot_x`, `slot_y` | number | Posição dentro do inventário. Relevante para `Flask1` (0 = vida, 1 = mana) e `Trinket1` (um charm por `slot_x`). |
| `unique_name` | string? | Presente quando o guia recomenda um único (`Enfolding Dawn`, `Bones of Ullr`). |
| `level_interval` | `[n, n]` | |
| `additional_text` | string? | Texto livre. O Maxroll coloca a base recomendada e uma lista **"Stat Priority"**. |

### "Stat Priority" (convenção do Maxroll)

```
Twig Circlet

Stat Priority
-------------------
1. # to Level of all Minion Skills
2. Pseudo +#% total Resistance
3. # to maximum Life
4. # to maximum Energy Shield (local)
```

Os textos seguem quase literalmente os stats da trade API (`Pseudo +#% total Resistance` ↔ pseudo stat
"+#% total Resistance"; o sufixo `(local)` ↔ variante local). Isso permite:

- **montar a busca de trade de cada slot** a partir das prioridades do guia;
- **comparar o item equipado** com as prioridades (quais das N primeiras ele tem).

Para únicos, a lista traz faixas de roll (`+(10-20)% to all Elemental Resistances`), úteis para avaliar se o
único equipado tem um roll bom.

Esta seção é heurística e específica da fonte: o parser trata "Stat Priority" como um extrator do Maxroll,
com fallback para "sem prioridades" quando o texto não segue a convenção.

## Marcação de texto do jogo

Os textos usam a marcação do cliente:

| Marca | Significado |
|-------|-------------|
| `<rgb(r, g, b)>{texto}` | cor |
| `<b>{texto}` | negrito |
| `<i>{texto}` | itálico |
| `<m>{texto}`, `<s>{texto}` | estilos de tamanho/ênfase |

As marcas podem se aninhar. O addon precisa de um parser dessa marcação para exibir os textos com o
tema (e para extrair texto puro ao procurar "Stat Priority"). Quebras de linha vêm como `\r\n`.

## Dados necessários para interpretar o arquivo

- Tabela **id de passiva → nome, tipo (small/notable/keystone/ascendancy) e stats**.
- Tabela **id de ascendência → nome** (`Witch3` → Lich).
- Tabela **caminho de metadata da gema → nome e tags** (EN e PT-BR).
- Tabela **texto de stat → id da trade API**, que o upstream (EE2) já mantém.

As três primeiras vêm dos dados do jogo; os códigos ficam em `renderer/src/ext/core/build-plan`.
