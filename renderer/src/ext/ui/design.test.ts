import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PIECE_IDS, PIECES, readPieces } from "@ipc/ext/pieces";

/**
 * O padrão visual vale para tela nova sem ninguém precisar lembrar dele.
 * Exceção entra na lista com o motivo.
 */
const files = import.meta.glob("./**/*.vue", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

/** O estilo de cada tela e as folhas da pasta; só `tokens.css` define medidas. */
const styles = {
  ...Object.fromEntries(
    Object.entries(files).map(([path, code]) => [
      path,
      [...code.matchAll(/<style[^>]*>([^]*?)<\/style>/g)]
        .map(([, css]) => css)
        .join("\n"),
    ]),
  ),
  ...(import.meta.glob(["./**/*.css", "!./theme/tokens.css"], {
    query: "?raw",
    import: "default",
    eager: true,
  }) as Record<string, string>),
};

/** Tabelas próprias das janelas de preço e craft: o usuário prefere como são. */
const OWN_TABLES = [
  "./craft-log/CraftLogPanel.vue",
  "./pricing/ChargedItemReview.vue",
  "./pricing/ItemCompare.vue",
  "./trade/TradeListings.vue",
];

/** Botões que marcam algo na própria linha, não uma escolha entre opções. */
const OWN_PICKS = [
  "./components/ui/AppCompletionCheck.vue",
  "./crafting/GuideSearch.vue",
  "./loot-filter/HighlightList.vue",
  "./loot-filter/SavedCuratedDrops.vue",
  "./loot-filter/TierRow.vue",
  "./pricing/ReplacePicker.vue",
  "./pricing/SocketSimulator.vue",
  "./settings/SettingsSkins.vue",
  "./tools/EndgameCastles.vue",
];

/** Janelas do painel com estrutura própria. */
const OWN_LAYOUT = [
  // Campanha ao vivo e Antes e depois: um cartão pequeno, só com o conteúdo.
  "./reference/WidgetCampaignNow.vue",
  "./craft-log/WidgetCraftLog.vue",
  // Fixos sobre o jogo.
  "./build-checker/WidgetGemSteps.vue",
  "./leveling/WidgetXpTracker.vue",
];

const offenders = (test: (code: string) => boolean, allowed: string[] = []) =>
  Object.keys(files).filter(
    (key) => !allowed.includes(key) && test(files[key]),
  );

describe("padrão visual", () => {
  it("tabela usa ext-table", () => {
    const own = (code: string) =>
      [...code.matchAll(/<table\b[^>]*>/g)].some(
        ([tag]) => !/class="[^"]*\bext-table\b/.test(tag),
      );
    expect(offenders(own, OWN_TABLES)).toEqual([]);
  });

  it("ícone vem do AppIcon, não de fonte", () => {
    expect(
      offenders(
        (code) => /class="[^"]*\bfa[srb]?\b/.test(code),
        ["./components/ui/AppIcon.vue"],
      ),
    ).toEqual([]);
  });

  it("componente usado no template foi importado", () => {
    // O Vue só avisa no console e a peça some da tela.
    const missing = (code: string) => {
      const start = code.indexOf("<script");
      const end = code.lastIndexOf("</script>");
      const script = code.slice(start, end);
      const template = code.slice(0, start) + code.slice(end);
      return [...template.matchAll(/<((?:Ext|App)[A-Z]\w+)/g)].some(
        ([, name]) =>
          !script.includes(name) ||
          // Sem `script setup`, importar não basta: precisa estar em `components`.
          (/components: \{/.test(script) &&
            !/<script setup/.test(script) &&
            !script.split("components: {")[1].split("}")[0].includes(name)),
      );
    };
    expect(offenders(missing)).toEqual([]);
  });

  it("parte que abre usa AppCollapsible", () => {
    expect(
      offenders(
        (code) => /<details\b/.test(code),
        [
          "./components/ui/AppCollapsible.vue",
          // A conta da janela de preço.
          "./pricing/ChargedItemReview.vue",
        ],
      ),
    ).toEqual([]);
  });

  it("escolha de opção usa AppTabs, .ext-piece ou .ext-chip", () => {
    const own = (code: string) =>
      [...code.matchAll(/<button\b(?:"[^"]*"|[^>"])*>/g)].some(
        ([tag]) =>
          /aria-(pressed|checked)=/.test(tag) &&
          !/class="[^"]*\bext-(piece|chip|tabs__tab)\b/.test(tag),
      );
    expect(offenders(own, OWN_PICKS)).toEqual([]);
  });

  it("contorno fino usa --ext-edge, nunca a cor da skin", () => {
    const own = (code: string) =>
      /border[a-z-]*:[^;{}]*var\(--ext-(bronze|glow)\)/.test(
        code.replace(/\/\*[^]*?\*\//g, ""),
      );
    // O aro do loader gira na cor da skin; a legenda dos castelos repete o anel do mapa.
    const allowed = [
      "./components/feedback/AppLoader.vue",
      "./tools/EndgameCastles.vue",
    ];
    expect(
      offenders(own).filter((offender) => !allowed.includes(offender)),
    ).toEqual([]);
  });

  it("caixa usa o respiro do padrão", () => {
    // Fora as janelas sobre o jogo, que são mais apertadas de propósito.
    const outside =
      /^\.\/(pricing|trade|toast|tour|support|waystone|settings)\//;
    const own = (code: string) =>
      [...code.matchAll(/\{([^{}]*)\}/g)].some(
        ([, rule]) =>
          /border: 1px solid var\(--ext-line\)/.test(rule) &&
          /background: var\(--ext-well\)/.test(rule) &&
          /padding: var\(--ext-space-[234]\)/.test(rule),
      );
    expect(
      offenders(own).filter((offender) => !outside.test(offender)),
    ).toEqual([]);
  });

  it("cada nível de controle é menor que o de cima", () => {
    const tokens = readFileSync("src/ext/ui/theme/tokens.css", "utf8");
    const rem = (name: string) =>
      Number(tokens.match(new RegExp(`--ext-${name}: ([\\d.]+)rem`))?.[1]);
    const levels = ["nav", "option", "control", "control-sm"];

    for (const part of ["", "-pad", "-text"]) {
      const sizes = levels.map((level) => rem(level + part));

      for (let i = 1; i < sizes.length; i++)
      // A letra comum das opções já parece maior que o versalete dos botões.
      {
        if (part === "-text") {
          expect(sizes[i]).toBeLessThanOrEqual(sizes[i - 1]);
        } else {
          expect(sizes[i]).toBeLessThan(sizes[i - 1]);
        }
      }
    }

    expect(rem("text-box")).toBeGreaterThan(rem("nav-text"));
    expect(rem("text-title")).toBeGreaterThan(rem("text-box"));
  });

  it("lista suspensa usa AppSelect", () => {
    expect(
      offenders(
        (code) => /<select\b/.test(code),
        ["./components/ui/AppSelect.vue", "./pricing/ChargedItemReview.vue"],
      ),
    ).toEqual([]);
  });

  it("tudo que abre e fecha tem a flecha que gira", () => {
    const still = (code: string) =>
      [
        ...code.matchAll(/<button\b[^>]*aria-expanded[\s\S]*?<\/button>/g),
        ...code.matchAll(/<summary>[\s\S]*?<\/summary>/g),
      ].some(([tag]) => !tag.includes("ext-chevron"));
    // O balão da IA é só um ícone e abre um painel solto.
    expect(offenders(still, ["./ai/WindowAdvisor.vue"])).toEqual([]);
    // Nos botões do app a flecha vem sozinha: outra ficaria repetida.
    const twice = (code: string) => /chevron-(?:up|right)/.test(code);
    expect(offenders(twice)).toEqual([]);
  });

  it("toda opção de peça muda alguma coisa no tema", () => {
    // Os ícones são lidos direto por AppIcon; estas opções são o desenho base.
    const base = [
      "discreto",
      "reto",
      "alto",
      "normal",
      "moldura",
      "dourado",
      "classico",
    ];
    const pieces = readFileSync("src/ext/ui/theme/pieces.css", "utf8");

    for (const id of PIECE_IDS.filter((part) => part !== "icons")) {
      for (const option of PIECES[id]) {
        if (!base.includes(option)) {
          expect(pieces).toContain(`[data-ext-${id}="${option}"]`);
        }
      }
    }
  });

  it("opção salva que não existe mais volta para a padrão", () => {
    expect(readPieces({ button: "roxo", rows: "linhas" })).toEqual({
      ...readPieces(null),
      rows: "linhas",
    });
  });

  it("botão usa AppButton, não classe ext-button na mão", () => {
    expect(
      offenders(
        (code) => /class="[^"]*\bext-button\b/.test(code),
        ["./components/ui/AppButton.vue"],
      ),
    ).toEqual([]);
  });

  it("estilo do addon não usa @apply do Tailwind", () => {
    expect(offenders((code) => /@apply\b/.test(code))).toEqual([]);
  });

  it("não usa token inexistente nem cor fixa antiga de botão/mod", () => {
    expect(
      offenders((code) =>
        /--ext-accent\b|#(?:e2b768|f6dfae|8888ff|fb923c)\b|rgb\(226 183 104/i.test(
          code,
        ),
      ),
    ).toEqual([]);
  });

  it("não usa <hr> para separar contextos", () => {
    expect(offenders((code) => /<hr\b/i.test(code))).toEqual([]);
  });

  it("janela do painel usa AppView", () => {
    // A própria janela, ou o painel que ela mostra.
    const usesLayout = (path: string) => {
      const code = files[path];

      if (/<AppView\b/.test(code)) {
        return true;
      }

      const folder = path.slice(0, path.lastIndexOf("/") + 1);
      return [...code.matchAll(/from "\.\/(\w+\.vue)"/g)].some(([, name]) =>
        /<AppView\b/.test(files[folder + name] ?? ""),
      );
    };
    const windows = Object.keys(files).filter(
      (path) =>
        /\/Widget\w+\.vue$/.test(path) &&
        /AppWindowFrame|createToolWidget/.test(files[path]) &&
        !OWN_LAYOUT.includes(path),
    );
    expect(windows.length).toBeGreaterThan(15);
    expect(windows.filter((path) => !usesLayout(path))).toEqual([]);
  });

  it("caixa por cima de tudo é o AppModal", () => {
    const own = (code: string) => /aria-modal="true"/.test(code);
    expect(
      offenders(own, [
        "./components/feedback/AppModal.vue",
        // Aviso de três respostas, compra com lista própria e o cartão do tour, que segue o alvo.
        "./settings/unsaved/UnsavedDialog.vue",
        "./trade/TradeDialog.vue",
        "./tour/TourOverlay.vue",
      ]),
    ).toEqual([]);
  });

  it("quem precisa do log liga pela mesma peça", () => {
    const own = (code: string) => /readClientLog = /.test(code);
    // As boas-vindas gravam tudo junto, no fim.
    expect(offenders(own, ["./welcome/WelcomeScreen.vue"])).toEqual([]);
  });

  it("o próximo passo é um só por tela", () => {
    const many = (code: string) =>
      [...code.matchAll(/<AppNextActionBanner\b/g)].length > 1;
    expect(offenders(many)).toEqual([]);
  });

  it("um botão de destaque por tela", () => {
    // Alternativas que nunca aparecem juntas contam uma vez cada; por isso a lista curta.
    const TWO_STEPS = ["./feedback/FeedbackDialog.vue"];
    const many = (code: string) =>
      [...code.matchAll(/variant="cta"/g)].length > 1;
    expect(offenders(many, TWO_STEPS)).toEqual([]);
  });

  it("respiro vem da escala de 1 a 5, nunca de medida solta", () => {
    // Medida de desenho (arte, seta, emenda) ganha nome numa variável local e entra por ela.
    const loose = Object.entries(styles).flatMap(([path, css]) =>
      [
        ...css
          .replace(/\/\*[^]*?\*\//g, "")
          .matchAll(
            /(?<![\w-])(?:padding|margin|(?:row-|column-)?gap)(?:-[a-z-]+)?\s*:\s*([^;{}]+)/g,
          ),
      ]
        .filter(([, value]) =>
          /(?<!\w)\d*\.?\d+(?:px|r?em)\b/.test(
            value.replace(/var\((--[\w-]+)/g, "$1"),
          ),
        )
        .map(([rule]) => `${path}: ${rule}`),
    );
    expect(loose).toEqual([]);
  });

  it("classe de respiro do Tailwind fica entre 0 e 5", () => {
    const loose = Object.entries(files).flatMap(([path, code]) =>
      [
        ...code.matchAll(
          /(?<=[\s"'`:])-?(?:[pm][xytrbl]?|gap(?:-[xy])?|space-[xy])-(\d[\d.]*|\[[^\]]*\])(?=[\s"'`])/g,
        ),
      ]
        .filter(([, size]) => !/^[0-5]$/.test(size))
        .map(([name]) => `${path}: ${name}`),
    );
    expect(loose).toEqual([]);
  });
});
