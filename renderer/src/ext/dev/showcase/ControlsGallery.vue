<template>
  <div class="ext-theme gallery">
    <ExtBanner
      art="mods-by-base"
      title="Controles"
      intro="Todos os componentes, em todos os estados"
    />
    <ExtWell title="Botões">
      <div class="gallery__row">
        <ExtButton icon="search" label="Buscar" />
        <ExtButton label="Desligado" disabled />
        <ExtButton label="Carregando" loading />
        <ExtButton variant="ghost" icon="refresh" label="Secundário" />
        <ExtButton variant="danger" icon="trash" label="Apagar" />
        <ExtButton small label="Pequeno" />
        <ExtButton icon-only icon="settings" label="Opções" />
        <a class="ext-link">Link em texto</a>
      </div>
    </ExtWell>
    <ExtWell title="Campos">
      <div class="gallery__row">
        <ExtInput v-model="text" placeholder="Texto" />
        <ExtInput v-model="text" icon="search" clearable placeholder="Busca" />
        <ExtInput v-model.number="num" type="number" width="4rem" />
        <ExtSelect v-model="choice" :options="options" />
        <input type="range" />
      </div>
    </ExtWell>
    <ExtWell title="Marcar e ligar">
      <div class="gallery__row">
        <ExtSwitch v-model="on" label="Chave" />
        <ExtSwitch label="Desligada" />
        <ExtCheckbox v-model="on" label="Caixa" />
        <ExtCheckbox label="Vazia" />
        <UiToggle v-model="on">Chave do EE2</UiToggle>
        <UiCheckbox v-model="on">Caixa do EE2</UiCheckbox>
        <UiRadio v-model="choice" value="a">Opção A</UiRadio>
        <UiRadio v-model="choice" value="b">Opção B</UiRadio>
      </div>
    </ExtWell>
    <ExtWell title="Abas, ordenação e selos">
      <ExtTabs v-model="choice" :tabs="options" />
      <ExtSort
        :sort="{ key: 'price', direction: 'asc' }"
        :options="[
          { key: 'price', label: 'Preço' },
          { key: 'fit', label: 'Serve na build' },
        ]"
      />
      <div class="gallery__row">
        <ExtBadge label="Neutro" />
        <ExtBadge tone="gold" label="Prioridade 1" />
        <ExtBadge tone="good" label="4 servem" />
        <ExtBadge tone="warn" label="Atenção" />
        <ExtBadge tone="bad" label="Ruim" />
        <ExtSlot :image="widgetImage('ext-gems')" />
        <ExtSlot :image="widgetImage('ext-bases')" active :mark="2" />
      </div>
    </ExtWell>
    <ExtNote text="Recado neutro" />
    <ExtNote tone="bad" text="Recado de erro" />
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import UiCheckbox from "@/web/ui/UiCheckbox.vue";
import UiRadio from "@/web/ui/UiRadio.vue";
import UiToggle from "@/web/ui/UiToggle.vue";
import {
  ExtBadge,
  ExtBanner,
  ExtButton,
  ExtCheckbox,
  ExtInput,
  ExtNote,
  ExtSelect,
  ExtSlot,
  ExtSort,
  ExtSwitch,
  ExtTabs,
  ExtWell,
} from "../../ui/components";
import { widgetImage } from "../../ui/dock/widget-icons";

/** Cena "controls": galeria dos componentes, para conferir cada skin de uma vez. */
const text = ref("");
const num = ref(27);
const on = ref(true);
const choice = ref("a");
const options = [
  { value: "a", label: "Primeira" },
  { value: "b", label: "Segunda", count: 3 },
  { value: "c", label: "Terceira" },
];
</script>

<style scoped>
.gallery {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-3);
  width: 60rem;
  padding: var(--ext-space-3);
  border: var(--ext-frame);
  background: var(--ext-panel-surface);
}
.gallery__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-3);
}
</style>
