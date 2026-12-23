<template>
  <Teleport to="body">
    <div class="ext-theme ext-support" @mousedown.self="emit('close')">
      <section
        class="ext-support__box"
        role="dialog"
        aria-modal="true"
        :aria-label="t('support.title')"
      >
        <header>
          <h2>{{ t("support.title") }}</h2>
          <ExtButton
            ref="closeButton"
            icon-only
            variant="ghost"
            icon="close"
            :label="t('toast.close')"
            @click="emit('close')"
          />
        </header>
        <p class="ext-support__intro">{{ t("support.intro") }}</p>
        <div class="ext-support__ways">
          <section v-if="PIX_CODE">
            <h3>{{ t("support.pix") }}</h3>
            <img :src="PIX_QR" :alt="t('support.pix_alt')" />
            <p>{{ t("support.pix_how") }}</p>
            <ExtButton
              :icon="copied ? 'check' : 'copy'"
              :label="t(copied ? 'support.copied' : 'support.copy')"
              @click="copy"
            />
          </section>
          <section v-if="COFFEE_URL">
            <h3>{{ t("support.coffee") }}</h3>
            <img :src="COFFEE_QR" :alt="t('support.coffee_alt')" />
            <p>{{ t("support.coffee_how") }}</p>
            <ExtButton
              :href="COFFEE_URL"
              icon="external"
              :label="t('support.coffee_open')"
            />
          </section>
        </div>
      </section>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import {
  onBeforeUnmount,
  onMounted,
  ref,
  type ComponentPublicInstance,
} from "vue";
import { ExtButton } from "../components";
import { useDialog } from "../composables/use-dialog";
import { useExtI18n } from "../i18n";
import { showToast } from "../toast/toast-store";
import { COFFEE_URL, PIX_CODE } from "./support-link";

/** Os jeitos de apoiar o projeto: Pix, por QR ou código, e Buy Me a Coffee. */
const emit = defineEmits<{ (e: "close"): void }>();
const { t } = useExtI18n();
useDialog(
  () => true,
  () => emit("close"),
);

/** O QR que o próprio site gera para a página, com a margem branca que a câmera precisa. */
const COFFEE_QR = `${import.meta.env.BASE_URL}images/ext/coffee-qr.webp`;
const PIX_QR = `${import.meta.env.BASE_URL}images/ext/pix-qr.svg`;
const COPIED_MS = 2500;

const copied = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;
async function copy() {
  try {
    await navigator.clipboard.writeText(PIX_CODE);
  } catch {
    showToast({ severity: "error", summary: t("support.copy_failed") });
    return;
  }
  copied.value = true;
  clearTimeout(timer);
  timer = setTimeout(() => (copied.value = false), COPIED_MS);
}

const closeButton = ref<ComponentPublicInstance | null>(null);
function onKey(event: KeyboardEvent) {
  if (event.key === "Escape") emit("close");
}
onMounted(() => {
  window.addEventListener("keydown", onKey);
  (closeButton.value?.$el as HTMLElement | undefined)?.focus();
});
onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKey);
  clearTimeout(timer);
});
</script>

<style scoped>
.ext-support {
  position: fixed;
  inset: 0;
  z-index: 1500;
  display: grid;
  place-items: center;
  background: rgb(0 0 0 / 70%);
}
.ext-support__box {
  box-sizing: border-box;
  width: 34rem;
  max-width: calc(100vw - 2rem);
  max-height: calc(100vh - 2rem);
  padding: var(--ext-space-4);
  overflow-y: auto;
  border: 1px solid var(--ext-bronze);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-surface);
  color: var(--ext-ink);
  font-family: var(--ext-font-body);
}
.ext-support header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.ext-support h2 {
  margin: 0;
  color: var(--ext-gold);
  font: 1.25rem var(--ext-font-display);
}
.ext-support p {
  margin: 0;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-support__ways {
  display: grid;
  grid-auto-columns: minmax(0, 1fr);
  grid-auto-flow: column;
  margin-top: var(--ext-space-4);
}
/* QR, texto e botão na mesma linha dos dois lados. */
.ext-support__ways section {
  display: grid;
  grid-template-rows: auto 14rem 1fr auto;
  justify-items: center;
  gap: var(--ext-space-3);
  padding-inline: var(--ext-space-4);
  text-align: center;
}
.ext-support__ways section + section {
  border-left: 1px solid var(--ext-line);
}
.ext-support h3 {
  margin: 0;
  font: 1rem var(--ext-font-display);
}
.ext-support img {
  width: 14rem;
  height: 14rem;
  border-radius: var(--ext-radius);
}
</style>
