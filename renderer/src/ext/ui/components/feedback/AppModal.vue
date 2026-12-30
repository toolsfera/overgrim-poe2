<template>
  <Teleport to="body">
    <div class="ext-theme ext-modal" @mousedown.self="emit('close')">
      <section
        class="ext-modal__box"
        role="dialog"
        aria-modal="true"
        :aria-label="title"
        :style="{ width, '--art': `var(--ext-banner-${art})` }"
      >
        <header>
          <div>
            <h2>{{ title }}</h2>
            <p v-if="intro">{{ intro }}</p>
          </div>
          <AppButton
            icon-only
            variant="ghost"
            icon="close"
            :label="t('toast.close')"
            @click="emit('close')"
          />
        </header>
        <div class="ext-modal__body"><slot /></div>
        <footer v-if="$slots.footer"><slot name="footer" /></footer>
      </section>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted } from "vue";
import type { SkinBannerSlug } from "@ipc/ext/skins";
import { useDialog } from "../../composables/use-dialog";
import { useExtI18n } from "../../i18n";
import AppButton from "../ui/AppButton.vue";

/**
 * Caixa por cima de tudo: título com a arte da skin, o conteúdo, que rola, e o rodapé, que fica.
 * Esc, o X e um clique fora fecham.
 */
withDefaults(
  defineProps<{
    title: string;
    art: SkinBannerSlug;
    intro?: string;
    width?: string;
  }>(),
  { intro: undefined, width: "40rem" },
);
const emit = defineEmits<{ (event: "close"): void }>();
const { t } = useExtI18n();
useDialog(
  () => true,
  () => emit("close"),
);

function onKey(event: KeyboardEvent) {
  if (event.key === "Escape") {
    emit("close");
  }
}

onMounted(() => window.addEventListener("keydown", onKey));
onBeforeUnmount(() => window.removeEventListener("keydown", onKey));
</script>

<style scoped>
.ext-modal {
  position: fixed;
  inset: 0;
  z-index: 1500;
  display: grid;
  place-items: center;
  background: rgb(0 0 0 / 70%);
}
.ext-modal__box {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  max-width: calc(100vw - 2rem);
  max-height: calc(100vh - 2rem);
  overflow: hidden;
  border: 1px solid var(--ext-edge);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-surface);
  color: var(--ext-ink);
  font-family: var(--ext-font-body);
  line-height: 1.5;
}
.ext-modal header {
  display: flex;
  flex: none;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--ext-space-4);
  padding: var(--ext-space-5);
  background:
    linear-gradient(90deg, var(--ext-panel) 45%, transparent 90%),
    var(--art) right center / auto 160% no-repeat,
    var(--ext-panel);
}
.ext-modal header > div {
  display: grid;
  gap: var(--ext-space-1);
  max-width: 26rem;
}
.ext-modal h2 {
  margin: 0;
  color: var(--ext-gold);
  font: normal 1.5rem / 1.2 var(--ext-font-display);
}
.ext-modal header p {
  margin: 0;
  color: var(--ext-muted);
}
.ext-modal__body {
  display: grid;
  flex: 1 1 auto;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: var(--ext-space-3);
  min-height: 0;
  padding: var(--ext-space-4) var(--ext-space-5);
  overflow-y: auto;
}
.ext-modal footer {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: var(--ext-space-3);
  padding: var(--ext-space-4) var(--ext-space-5);
  background: var(--ext-well);
}
</style>
