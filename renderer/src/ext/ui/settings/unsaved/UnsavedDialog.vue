<template>
  <div
    v-if="unsavedDialogOpen"
    class="unsaved-backdrop"
    @mousedown.self="answerUnsaved('back')"
  >
    <div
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
        <button class="unsaved-btn" @click="answerUnsaved('back')">
          {{ t("unsaved.back") }}
        </button>
        <button
          class="unsaved-btn unsaved-btn--danger"
          @click="answerUnsaved('discard')"
        >
          {{ t("unsaved.discard") }}
        </button>
        <button
          ref="saveBtn"
          class="unsaved-btn unsaved-btn--primary"
          @click="answerUnsaved('save')"
        >
          {{ t("unsaved.save") }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
/** Diálogo "alterações não salvas": Salvar, Descartar ou continuar editando. */
import { nextTick, ref, watch } from "vue";
import { useDialog } from "../../composables/use-dialog";
import { useExtI18n } from "../../i18n";
import { answerUnsaved, unsavedDialogOpen } from "./unsaved-store";

const { t } = useExtI18n();
useDialog(
  () => unsavedDialogOpen.value,
  () => answerUnsaved("back"),
);
const saveBtn = ref<HTMLButtonElement | null>(null);

// Foco no Salvar ao abrir: Enter salva, Esc volta a editar.
watch(unsavedDialogOpen, (open) => {
  if (open) nextTick(() => saveBtn.value?.focus());
});
</script>

<style lang="postcss" scoped>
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
  @apply rounded border border-gray-600 bg-gray-900 p-4 text-gray-100;
  width: min(26rem, calc(100% - 2rem));
  box-shadow: 0 10px 30px rgb(0 0 0 / 0.5);
}
.unsaved-dialog__title {
  @apply mb-2 flex items-center gap-2 text-lg;
}
.unsaved-dialog__dot {
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 9999px;
  background: #fb923c; /* orange-400, o mesmo do pontinho dos campos */
}
.unsaved-dialog__body {
  @apply mb-4 text-gray-400;
}
.unsaved-dialog__actions {
  @apply flex justify-end gap-2;
}
.unsaved-btn {
  @apply rounded px-3 py-1 text-gray-300;

  &:hover {
    @apply bg-gray-800 text-gray-100;
  }
}
.unsaved-btn--danger:hover {
  @apply bg-red-900 text-red-100;
}
.unsaved-btn--primary {
  @apply bg-gray-700 text-gray-100;

  &:hover {
    @apply bg-gray-600;
  }
}
.unsaved-btn:focus-visible {
  @apply outline outline-2 outline-offset-2 outline-orange-400;
}
</style>
