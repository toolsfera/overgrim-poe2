<template>
  <!-- [ext] cada grupo numa caixa; atalhos sem grupo dividem uma só -->
  <ExtSection
    v-for="group of groups"
    :key="group.title"
    :title="t(group.title)"
  >
    <SettingsHotkey
      v-for="item in group.items"
      :key="item.label ?? item.translationKey"
      :schema="item"
      :repeated="repeated"
    />
  </ExtSection>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { ExtSection } from "@/ext/ui/components"; // [ext]

import SettingsHotkey, {
  HotkeySchema as SingleHotkey,
} from "../settings/SettingsHotkey.vue";

export type HotkeySchema = SingleHotkey | HotkeyGroup;

interface HotkeyGroup {
  readonly translationKey: string;
  readonly items: SingleHotkey[];
}

const props = defineProps<{
  hotkeys: readonly HotkeySchema[];
  repeated?: ReadonlySet<string>; // [ext]
}>();

// [ext] atalhos seguidos sem grupo ficam juntos
const groups = computed(() => {
  const out: Array<{ title: string; items: SingleHotkey[]; loose?: boolean }> =
    [];
  for (const entry of props.hotkeys) {
    const last = out[out.length - 1];
    if ("items" in entry)
      out.push({ title: entry.translationKey, items: entry.items });
    else if (last?.loose) last.items.push(entry);
    else
      out.push({
        title: "ext.settings.page.windows",
        items: [entry],
        loose: true,
      });
  }
  return out;
});

const { t } = useI18n();
</script>
