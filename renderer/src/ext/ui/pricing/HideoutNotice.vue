<template>
  <div
    v-if="travelEnabled && (needsLogin || travelError)"
    class="ext-theme ext-hideout-notice"
    role="status"
  >
    <span>{{ message }}</span>
    <ExtButton
      v-if="needsLogin || travelError?.kind === 'login'"
      :disabled="loginOpen"
      @click="login"
      :label="t(loginOpen ? 'next_upgrade.login_open' : 'next_upgrade.login')"
    />
  </div>
</template>

<script lang="ts">
export default { name: "ExtHideoutNotice" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import { useExtI18n } from "../i18n";
import { login, loginOpen, travelEnabled, travelError } from "./hideout-travel";
import { ExtButton } from "../components";

/** Acima dos anúncios: pede o login que a viagem exige ou diz por que ela falhou. */
const props = defineProps<{
  /** Há anúncios na tela, e nenhum trouxe o código da viagem. */
  needsLogin: boolean;
}>();
const { t } = useExtI18n();
const message = computed(() => {
  const error = travelError.value;
  if (!error || props.needsLogin) return t("next_upgrade.travel_login");
  return t(`next_upgrade.travel_error.${error.kind}`, {
    detail: error.kind === "failed" ? error.detail : "",
  });
});
</script>

<style scoped>
.ext-hideout-notice {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-3);
  flex-wrap: wrap;
  margin-bottom: var(--ext-space-2);
  padding: var(--ext-pad-row);
  border: 1px solid var(--ext-bronze);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-raised);
  font-size: 0.875rem;
  line-height: 1.4;
}
.ext-hideout-notice span {
  flex: 1 1 17rem;
}
.ext-hideout-notice button {
  flex: none;
}
</style>
