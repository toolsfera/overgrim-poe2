<template>
  <div class="ext-widget-layout" :data-aside="$slots.aside && aside">
    <div v-if="$slots.header" class="ext-widget-layout__header">
      <slot name="header" />
    </div>
    <div v-if="$slots.toolbar" class="ext-widget-layout__toolbar">
      <slot name="toolbar" />
    </div>
    <div class="ext-widget-layout__body">
      <div class="ext-widget-layout__main">
        <slot />
      </div>
      <aside v-if="$slots.aside" class="ext-widget-layout__aside">
        <slot name="aside" />
      </aside>
    </div>
    <footer v-if="$slots.footer" class="ext-widget-layout__footer">
      <slot name="footer" />
    </footer>
  </div>
</template>

<script setup lang="ts">
/**
 * O lugar de cada coisa numa janela, de cima para baixo:
 * - `header`: que janela é esta e de quem são os dados, com os atalhos dela à direita;
 * - `toolbar`: o que muda o conteúdo (peça, abas, filtros, busca);
 * - corpo: a decisão e o conteúdo;
 * - `aside`: o que se consulta enquanto lê o corpo;
 * - `footer`: só controles, sempre à vista. Dica fica no fim do corpo, junto do assunto.
 *
 * Vai na raiz da janela, com a classe dela: quem rola continua sendo a janela, então cabeçalho de
 * tabela preso e botão de voltar ao topo funcionam como sempre.
 */
withDefaults(
  defineProps<{
    /** Em janela estreita, a lateral vem antes do corpo (números de contexto) ou depois (detalhe). */
    aside?: "before" | "after";
  }>(),
  { aside: "after" },
);
</script>

<style scoped>
.ext-widget-layout {
  display: grid;
  grid-template:
    "header" auto
    "toolbar" auto
    "body" 1fr
    "footer" auto / minmax(0, 1fr);
  min-width: 0;
  container: widget-layout / inline-size;
}
.ext-widget-layout__header {
  grid-area: header;
  min-width: 0;
  margin-bottom: var(--ext-space-3);
}
.ext-widget-layout__toolbar {
  grid-area: toolbar;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--ext-space-2);
  min-width: 0;
  padding-bottom: var(--ext-space-3);
}
.ext-widget-layout__body {
  grid-area: body;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: var(--ext-space-4);
}
.ext-widget-layout__main {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: var(--ext-space-3);
  min-width: 0;
}
.ext-widget-layout__aside {
  min-width: 0;
}
.ext-widget-layout[data-aside="before"] .ext-widget-layout__aside {
  order: -1;
}
/* Cobre o respiro da janela, para o conteúdo não aparecer embaixo dele ao rolar. */
.ext-widget-layout__footer {
  grid-area: footer;
  position: sticky;
  bottom: calc(-1 * var(--ext-layout-pad, var(--ext-window-pad)));
  z-index: 2;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2);
  min-width: 0;
  margin: var(--ext-space-4) calc(-1 * var(--ext-window-pad))
    calc(-1 * var(--ext-window-pad));
  padding: var(--ext-space-3) var(--ext-window-pad);
  background: color-mix(in srgb, var(--ext-bg) 60%, var(--ext-panel));
  box-shadow: 0 -0.5rem 0.75rem -0.5rem
    rgb(0 0 0 / calc(0.6 * var(--ext-shade)));
}
/* Sem nada dentro, como a IA desligada, não sobra uma faixa vazia. */
.ext-widget-layout__footer:empty {
  display: none;
}
/* No painel com abas quem rola é o corpo dele, sem respiro. */
:global(.ext-dock__body .ext-widget-layout__footer) {
  --ext-layout-pad: 0px;
}
@container widget-layout (min-width: 64rem) {
  .ext-widget-layout[data-aside] .ext-widget-layout__body {
    grid-template-columns: minmax(0, 1fr) var(--ext-aside, 18rem);
  }
  .ext-widget-layout[data-aside] .ext-widget-layout__aside {
    order: 0;
  }
  /* A lateral acompanha a leitura do corpo. */
  .ext-widget-layout__aside > :slotted(*) {
    position: sticky;
    top: calc(var(--ext-sticky-top) + var(--ext-space-2));
  }
}
</style>
