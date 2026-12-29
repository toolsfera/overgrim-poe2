<template>
  <div class="ext-widget-layout">
    <div v-if="$slots.header" class="ext-widget-layout__header">
      <slot name="header" />
    </div>
    <div
      class="ext-widget-layout__body"
      :class="{ 'ext-widget-layout__body--split': $slots.aside }"
    >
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

<style scoped>
.ext-widget-layout {
  display: grid;
  grid-template:
    "header" auto
    "body" 1fr
    "footer" auto / minmax(0, 1fr);
  min-width: 0;
  container: widget-layout / inline-size;
}
.ext-widget-layout__header {
  grid-area: header;
  min-width: 0;
}
.ext-widget-layout__body {
  grid-area: body;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: var(--ext-space-4);
}
.ext-widget-layout__main,
.ext-widget-layout__aside {
  min-width: 0;
}
.ext-widget-layout__footer {
  grid-area: footer;
  min-width: 0;
}
@container widget-layout (min-width: 52rem) {
  .ext-widget-layout__body--split {
    grid-template-columns: minmax(0, 1fr) minmax(14rem, 28%);
  }
}
</style>
