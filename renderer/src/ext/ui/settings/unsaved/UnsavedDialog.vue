<template>
  <div
    v-if="unsavedDialogOpen"
    class="ext-theme unsaved-backdrop"
    @mousedown.self="answerUnsaved('back')"
  >
    <div
      ref="dialogEl"
      class="unsaved-dialog"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="unsaved-title"
      aria-describedby="unsaved-body"
      @keydown.esc.stop="answerUnsaved('back')"
    >
      <h2 id="unsaved-title" class="unsaved-dialog__title">
        <span class="unsaved-dialog__dot" aria-hidden="true" />
        {{ t("unsaved.title") }}
      </h2>
      <p id="unsaved-body" class="unsaved-dialog__body">
        {{ t("unsaved.body") }}
      </p>
      <div class="unsaved-dialog__actions">
        <ExtButton
          variant="ghost"
          :label="t('unsaved.back')"
          @click="answerUnsaved('back')"
        />
        <ExtButton
          variant="danger"
          :label="t('unsaved.discard')"
          @click="answerUnsaved('discard')"
        />
        <ExtButton
          variant="primary"
          :label="t('unsaved.save')"
          @click="answerUnsaved('save')"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
/** Diálogo "alterações não salvas": Salvar, Descartar ou continuar editando. */
import { nextTick, ref, watch } from "vue";
import { ExtButton } from "../../components";
import { useDialog } from "../../composables/use-dialog";
import { useExtI18n } from "../../i18n";
import { answerUnsaved, unsavedDialogOpen } from "./unsaved-store";

const { t } = useExtI18n();
useDialog(
  () => unsavedDialogOpen.value,
  () => answerUnsaved("back"),
);
const dialogEl = ref<HTMLElement | null>(null);

// Foco no Salvar ao abrir: Enter salva, Esc volta a editar.
watch(unsavedDialogOpen, (open) => {
  if (open) {
    nextTick(() => {
      dialogEl.value
        ?.querySelector<HTMLButtonElement>(".ext-button--primary")
        ?.focus();
    });
  }
});
</script>

<style scoped>
.unsaved-backdrop {
  position: absolute;
  inset: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgb(0 0 0 / 0.55);
}
.unsaved-dialog {
  width: min(26rem, calc(100% - 2rem));
  padding: var(--ext-space-4);
  border: 1px solid var(--ext-bronze);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-surface);
  color: var(--ext-ink);
  box-shadow: var(--ext-shadow);
}
.unsaved-dialog__title {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  margin: 0 0 var(--ext-space-2);
  color: var(--ext-gold);
  font: var(--ext-text-box) var(--ext-font-display);
}
.unsaved-dialog__dot {
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 9999px;
  background: var(--ext-verdict-caution);
}
.unsaved-dialog__body {
  margin: 0 0 var(--ext-space-4);
  color: var(--ext-muted);
}
.unsaved-dialog__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  align-items: center;
  gap: var(--ext-space-2);
}
</style>
