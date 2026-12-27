<template>
  <section
    v-if="guide && dismissed !== mark"
    class="ext-followed"
    role="status"
  >
    <ExtIcon name="check" />
    <div>
      <strong>{{
        t(`build_checker.following.${guide.kind}`, { name: guide.name })
      }}</strong>
      <p>{{ t(`build_checker.following.${guide.kind}_text`) }}</p>
    </div>
    <ExtButton
      v-if="guide.kind === 'template'"
      small
      :label="t('build_checker.following.stop')"
      @click="stop"
    />
    <ExtButton
      small
      variant="ghost"
      icon="close"
      :hint="t('build_checker.following.dismiss')"
      :aria-label="t('build_checker.following.dismiss')"
      @click="dismissed = mark"
    />
  </section>
</template>

<script lang="ts">
export default { name: "ExtFollowedGuide" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import { saveConfig } from "@/web/Config";
import { useToolStorage } from "../../adapters/host/tool-storage";
import { ExtButton, ExtIcon } from "../components";
import { useExtI18n } from "../i18n";
import { useModGuide } from "./mod-guide";

/** Sem build carregada, diz no alto do Verificador qual guia ou modelo está valendo no app. */
const { t } = useExtI18n();
const { guide, pickTemplate } = useModGuide(() => undefined);
/** Dispensado para este guia; ao trocar de guia ou modelo, avisa de novo. */
const dismissed = useToolStorage<string>("followed-notice", "");
const mark = computed(() =>
  guide.value ? `${guide.value.kind}:${guide.value.name}` : "",
);
function stop() {
  pickTemplate("");
  saveConfig();
}
</script>

<style scoped>
.ext-followed {
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
  margin-top: var(--ext-space-3);
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-bronze);
  border-inline-start: 4px solid var(--ext-verdict-run);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-followed > .ext-icon {
  color: var(--ext-verdict-run);
  font-size: 1.25rem;
}
.ext-followed > div {
  flex: 1;
  min-width: 0;
}
.ext-followed strong {
  font: normal 1.125rem/1.3 var(--ext-font-display);
}
.ext-followed p {
  margin: 0;
  color: var(--ext-muted);
}
</style>
