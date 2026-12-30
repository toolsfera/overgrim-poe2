<template>
  <table class="ext-table">
    <thead>
      <tr>
        <th>Store</th>
        <th>Zera com</th>
        <th>No perfil</th>
        <th>Agora</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="store in stores" :key="store.id">
        <td>{{ store.id }}</td>
        <td>{{ SCOPES[store.scope] }}</td>
        <td>{{ store.stored.join(", ") }}</td>
        <td class="ext-stores__state">{{ store.now }}</td>
      </tr>
    </tbody>
  </table>
  <AppButton icon="refresh" label="Ler de novo" @click="read" />
</template>

<script setup lang="ts">
import { shallowRef } from "vue";
import { AppButton } from "@/ext/ui/components";
import {
  listExtStores,
  type ExtStoreInfo,
  type ExtStoreScope,
} from "@/ext/ui/stores/define-ext-store";

/** Retrato das stores, só leitura. Não acompanha sozinho: há estado que muda a cada segundo. */
const SCOPES: Record<ExtStoreScope, string> = {
  character: "Personagem",
  league: "Liga",
  build: "Build",
  session: "Fechar o app",
  app: "Fechar o app",
};
const MAX_LENGTH = 160;

const stores = shallowRef<Array<ExtStoreInfo & { now: string }>>([]);

/** Há elementos da página e listas enormes no meio do estado: mostra só o que cabe numa linha. */
function describe(value: unknown): string {
  if (value instanceof Element) {
    return "elemento da página";
  }

  if (value instanceof Map) {
    return `${value.size} itens`;
  }

  if (Array.isArray(value)) {
    return `${value.length} itens`;
  }

  if (typeof value === "object" && value !== null) {
    return `{${Object.keys(value).slice(0, 6).join(", ")}}`;
  }

  return typeof value === "string" ? `"${value}"` : String(value);
}

function read() {
  stores.value = listExtStores().map((store) => ({
    ...store,
    now: Object.entries(store.state)
      .map(([key, value]) => `${key}: ${describe(value)}`)
      .join(" · ")
      .slice(0, MAX_LENGTH),
  }));
}

read();
</script>

<style scoped>
.ext-stores__state {
  color: var(--ext-dim);
  overflow-wrap: anywhere;
}
</style>
