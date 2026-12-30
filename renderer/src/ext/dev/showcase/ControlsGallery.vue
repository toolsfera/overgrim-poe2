<template>
  <div class="ext-theme gallery">
    <AppWindowBanner
      art="mods-by-base"
      title="Controles"
      intro="Todos os componentes, em todos os estados"
    />
    <AppInsetGroup title="Botões">
      <div class="gallery__row">
        <AppButton icon="search" label="Buscar" />
        <AppButton label="Desligado" disabled />
        <AppButton label="Carregando" loading />
        <AppButton variant="ghost" icon="refresh" label="Secundário" />
        <AppButton variant="danger" icon="trash" label="Apagar" />
        <AppButton small label="Pequeno" />
        <AppButton icon-only icon="settings" label="Opções" />
        <a class="ext-link">Link em texto</a>
      </div>
    </AppInsetGroup>
    <AppInsetGroup title="Campos">
      <div class="gallery__row">
        <AppInput v-model="text" placeholder="Texto" />
        <AppInput v-model="text" icon="search" clearable placeholder="Busca" />
        <AppInput v-model.number="num" type="number" width="4rem" />
        <AppSelect v-model="choice" :options="options" />
        <input type="range" />
      </div>
    </AppInsetGroup>
    <AppInsetGroup title="Marcar e ligar">
      <div class="gallery__row">
        <AppSwitch v-model="enabled" label="Chave" />
        <AppSwitch label="Desligada" />
        <AppCheckbox v-model="enabled" label="Caixa" />
        <AppCheckbox label="Vazia" />
        <UiToggle v-model="enabled">Chave do EE2</UiToggle>
        <UiCheckbox v-model="enabled">Caixa do EE2</UiCheckbox>
        <UiRadio v-model="choice" value="a">Opção A</UiRadio>
        <UiRadio v-model="choice" value="b">Opção B</UiRadio>
      </div>
    </AppInsetGroup>
    <AppInsetGroup title="Abas, ordenação e selos">
      <AppTabs v-model="choice" :tabs="options" />
      <AppSort
        :sort="{ key: 'price', direction: 'asc' }"
        :options="[
          { key: 'price', label: 'Preço' },
          { key: 'fit', label: 'Serve na build' },
        ]"
      />
      <div class="gallery__row">
        <AppBadge label="Neutro" />
        <AppBadge tone="gold" label="Prioridade 1" />
        <AppBadge tone="good" label="4 servem" />
        <AppBadge tone="warn" label="Atenção" />
        <AppBadge tone="bad" label="Ruim" />
        <AppItemSlot :image="widgetImage('ext-gems')" />
        <AppItemSlot :image="widgetImage('ext-bases')" active :mark="2" />
      </div>
    </AppInsetGroup>
    <AppCallout text="Recado neutro" />
    <AppCallout tone="bad" text="Recado de erro" />
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import UiCheckbox from "@/web/ui/UiCheckbox.vue";
import UiRadio from "@/web/ui/UiRadio.vue";
import UiToggle from "@/web/ui/UiToggle.vue";
import {
  AppBadge,
  AppWindowBanner,
  AppButton,
  AppCheckbox,
  AppInput,
  AppCallout,
  AppSelect,
  AppItemSlot,
  AppSort,
  AppSwitch,
  AppTabs,
  AppInsetGroup,
} from "../../ui/components";
import { widgetImage } from "../../ui/dock/widget-icons";

/** Cena "controls": galeria dos componentes, para conferir cada skin de uma vez. */
const text = ref("");
const num = ref(27);
const enabled = ref(true);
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
