<template>
  <div
    v-if="travelEnabled && (needsLogin || travelError)"
    class="ext-theme ext-hideout-notice"
    :data-tone="isError ? 'bad' : 'info'"
    :role="isError ? 'alert' : 'status'"
  >
    <AppIcon
      :name="isError ? 'warning' : 'info'"
      class="ext-hideout-notice__icon"
    />
    <span>{{ message }}</span>
    <AppButton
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
import { AppButton, AppIcon } from "../components";

/** Acima dos anúncios: pede o login que a viagem exige ou diz por que ela falhou. */
const props = defineProps<{
  /** Há anúncios na tela, e nenhum trouxe o código da viagem. */
  needsLogin: boolean;
}>();
const { t } = useExtI18n();
const isError = computed(() =>
  Boolean(
    travelError.value &&
    !props.needsLogin &&
    travelError.value.kind !== "login",
  ),
);
const message = computed(() => {
  const error = travelError.value;

  if (!error || props.needsLogin) {
    return t("next_upgrade.travel_login");
  }

  return t(`next_upgrade.travel_error.${error.kind}`, {
    detail: error.kind === "failed" ? error.detail : "",
  });
});
</script>

<style scoped>
.ext-hideout-notice {
  --tone: var(--ext-verdict-info);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-2) var(--ext-space-3);
  flex-wrap: wrap;
  margin-bottom: var(--ext-space-2);
  padding: var(--ext-pad-row);
  border: 1px solid color-mix(in srgb, var(--tone) 50%, transparent);
  border-radius: var(--ext-radius);
  background: color-mix(
    in srgb,
    oklch(from var(--tone) var(--ext-tint)) 8%,
    var(--ext-well)
  );
  font-size: 0.875rem;
  line-height: 1.4;
}
.ext-hideout-notice[data-tone="bad"] {
  --tone: var(--ext-verdict-skip);
}
.ext-hideout-notice__icon {
  flex: none;
  color: var(--tone);
  font-size: 1rem;
}
.ext-hideout-notice span {
  flex: 1 1 17rem;
}
.ext-hideout-notice button {
  flex: none;
}
</style>
