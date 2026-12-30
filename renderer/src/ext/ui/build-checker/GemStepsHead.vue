<template>
  <header class="ext-gemw__head">
    <h3>
      {{
        t(
          mode === "cut"
            ? "build_checker.gems.cut_name"
            : "build_checker.gems.pinned_name",
        )
      }}
    </h3>
    <div class="ext-gemw__head-acts">
      <AppButton
        small
        variant="ghost"
        icon="swap"
        :label="
          t(
            mode === 'cut'
              ? 'build_checker.gems.mode_skills'
              : 'build_checker.gems.mode_cut',
          )
        "
        data-hud-act="mode"
        @click="emit('mode')"
      />
      <!-- Só abre: ao voltar para o jogo, a build que você salvou entra sozinha. -->
      <AppButton
        v-if="hasPob"
        small
        icon-only
        variant="ghost"
        icon="refresh"
        :loading="updating"
        :label="t('build_checker.gems.open_pob')"
        :data-alert="t('build_checker.gems.open_pob')"
        data-hud-act="open-pob"
        @click="emit('open-pob')"
      />
      <button
        type="button"
        class="ext-gemw__eye"
        :title="t('hud.hide_in_game')"
        :aria-label="t('hud.hide_in_game')"
        data-hud-act="corner"
        @click="emit('hide')"
      >
        <img
          v-if="art"
          :src="art"
          class="ext-gemw__eye-art"
          alt=""
          draggable="false"
        />
        <AppIcon name="eye" />
      </button>
    </div>
  </header>
</template>

<script setup lang="ts">
import { AppButton, AppIcon } from "../components";
import { useExtI18n } from "../i18n";

/** O título e os botões da janela. `data-hud-act` diz ao jogo onde pôr cada botão por cima. */
defineProps<{
  mode: "skills" | "cut";
  art?: string;
  hasPob: boolean;
  updating: boolean;
}>();
const emit = defineEmits<{
  (event: "mode" | "open-pob" | "hide"): void;
}>();
const { t } = useExtI18n();
</script>

<style scoped>
.ext-gemw__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-2);
  margin-bottom: var(--ext-space-3);
}
.ext-gemw__head-acts {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-1);
}
.ext-gemw__eye {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--ext-space-2);
  width: 50px;
  height: var(--ext-control-sm);
  color: var(--ext-gold);
  opacity: 0.85;
  cursor: pointer;
  transition:
    opacity 120ms,
    filter 120ms;
}
.ext-gemw__eye:hover {
  opacity: 1;
  filter: brightness(1.25);
}
.ext-gemw__eye-art {
  display: block;
  flex: none;
  width: 1rem;
  height: 1rem;
  object-fit: contain;
  -webkit-user-drag: none;
}
.ext-gemw__head h3 {
  margin: 0;
  color: var(--ext-gold);
  font: normal var(--ext-text-lg) var(--ext-font-display);
  letter-spacing: 0.04em;
  white-space: nowrap;
}
</style>
