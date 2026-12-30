<template>
  <AppCallout
    v-if="staleGameData"
    class="ext-gdata-stale"
    tone="warn"
    :text="t('game_data.stale', [staleGameData.game, staleGameData.data])"
  />
</template>

<script lang="ts">
export default { name: "ExtGameDataStale" };
</script>

<script setup lang="ts">
import { AppCallout } from "../components";
import { useExtI18n } from "../i18n";
import { staleGameData } from "./game-data-store";

/**
 * No alto das telas que ajudam a gastar: os dados são de antes do último patch. Com a faixa do painel logo
 * acima, não repete.
 */
const { t } = useExtI18n();
</script>

<style>
.ext-gdata ~ * .ext-gdata-stale {
  display: none;
}
</style>
