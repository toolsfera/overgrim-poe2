<template>
  <section class="hl">
    <header>
      <h3 class="hl-title">
        {{ t("loot_filter.resale.title")
        }}<span class="hl-count">{{ resaleBases.length }}</span>
      </h3>
      <p class="hl-note">{{ t("loot_filter.resale.intro") }}</p>
    </header>
    <div v-for="group in groups" :key="group.id" class="lf-resale__group">
      <div class="lf-resale__head">
        <h4>
          {{ t(`loot_filter.resale.group.${group.id}`)
          }}<span class="hl-count">{{ group.bases.length }}</span>
        </h4>
        <button
          v-if="group.sound"
          type="button"
          class="ext-link"
          @click="
            playAlertPreview(group.sound.id, group.sound.volume, group.type)
          "
        >
          <AppIcon name="sound" />{{ t("loot_filter.resale.play") }}
        </button>
        <p class="hl-note">
          {{ t(`loot_filter.resale.group_note.${group.id}`) }}
        </p>
      </div>
      <ul class="hl-grid">
        <li v-for="base in group.bases" :key="base.baseType">
          <div
            class="hl-item"
            :class="{ 'hl-item--plain': !itemIcon(base.baseType) }"
          >
            <img
              v-if="itemIcon(base.baseType)"
              class="hl-icon"
              :src="itemIcon(base.baseType)"
              alt=""
              loading="lazy"
            />
            <div class="hl-body">
              <ItemLabel
                :text="localizedBaseName(base.baseType)"
                :visuals="base.visuals"
                ground
              />
              <span v-if="base.minItemLevel > 1" class="hl-detail">
                {{
                  t("loot_filter.highlights.level_display", {
                    level: base.minItemLevel,
                  })
                }}
                <template v-if="base.alsoFrom">
                  ·
                  {{
                    t("loot_filter.resale.also_from", { level: base.alsoFrom })
                  }}
                </template>
              </span>
            </div>
          </div>
        </li>
      </ul>
    </div>
  </section>
</template>

<script setup lang="ts">
import AppIcon from "../components/ui/AppIcon.vue";
import { computed } from "vue";
import { itemIcon } from "../../adapters/ee2-data/crafting-text";
import { localizedBaseName } from "../../adapters/ee2-data/weapon-class";
import { RESALE_GROUPS } from "../../core/loot-filter/resale-bases";
import { useExtI18n } from "../i18n";
import ItemLabel from "./ItemLabel.vue";
import { resaleBases } from "./loot-filter-store";
import { playAlertPreview } from "./sound-preview";

const { t } = useExtI18n();
const groups = computed(() =>
  RESALE_GROUPS.flatMap((id) => {
    const bases = resaleBases.value.filter((base) => base.group === id);

    if (!bases.length) {
      return [];
    }

    const { visuals, type } = bases[0];
    return [{ id, bases, sound: visuals.sound, type }];
  }),
);
</script>

<style scoped src="./highlights.css"></style>
<style scoped>
.lf-resale__group {
  display: grid;
  gap: var(--ext-space-2);
}
.lf-resale__head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 var(--ext-space-3);
}
.lf-resale__head h4 {
  margin: 0;
  color: var(--ext-ink);
  font: 0.9rem var(--ext-font-body);
}
.lf-resale__head .ext-link i {
  margin-inline-end: var(--ext-space-2);
}
.lf-resale__head .hl-note {
  flex: 1 1 100%;
  margin: 0;
}
</style>
