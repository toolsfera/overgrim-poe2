<template>
  <AppModal
    art="unique-ranking"
    :title="t('support.title')"
    :intro="t('support.intro')"
    @close="emit('close')"
  >
    <div class="ext-support__ways">
      <section v-if="PIX_CODE">
        <h3>{{ t("support.pix") }}</h3>
        <img :src="PIX_QR" :alt="t('support.pix_alt')" />
        <p>{{ t("support.pix_how") }}</p>
        <AppButton
          :icon="copied ? 'check' : 'copy'"
          :label="t(copied ? 'support.copied' : 'support.copy')"
          @click="copy"
        />
      </section>
      <section v-if="COFFEE_URL">
        <h3>{{ t("support.coffee") }}</h3>
        <img :src="COFFEE_QR" :alt="t('support.coffee_alt')" />
        <p>{{ t("support.coffee_how") }}</p>
        <AppButton
          :href="COFFEE_URL"
          icon="external"
          :label="t('support.coffee_open')"
        />
      </section>
    </div>
  </AppModal>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref } from "vue";
import { AppButton, AppModal } from "../components";
import { useExtI18n } from "../i18n";
import { showToast } from "../toast/toast-store";
import { COFFEE_URL, PIX_CODE } from "./support-link";

/** Os jeitos de apoiar o projeto: Pix, por QR ou código, e Buy Me a Coffee. */
const emit = defineEmits<{ (event: "close"): void }>();
const { t } = useExtI18n();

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

onBeforeUnmount(() => clearTimeout(timer));
</script>

<style scoped>
.ext-support__ways {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr));
  gap: var(--ext-space-4);
}
/* QR, texto e botão na mesma linha dos dois lados. */
.ext-support__ways section {
  display: grid;
  grid-template-rows: auto 14rem 1fr auto;
  justify-items: center;
  gap: var(--ext-space-3);
  padding: var(--ext-space-5);
  border-radius: var(--ext-radius);
  background: var(--ext-surface);
  text-align: center;
}
.ext-support__ways p {
  margin: 0;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-support__ways h3 {
  margin: 0;
  color: var(--ext-gold);
  font: normal var(--ext-text-box) var(--ext-font-display);
}
.ext-support__ways img {
  width: 14rem;
  height: 14rem;
  border-radius: var(--ext-radius);
}
</style>
