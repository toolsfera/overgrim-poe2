<template>
  <div class="flex items-center gap-1">
    <template v-if="builtin">
      <AppButton
        small
        variant="ghost"
        icon="external"
        :label="t(text)"
        @click="open(false)"
      />
      <AppButton
        small
        variant="ghost"
        icon-only
        icon="external"
        :hint="t('ext.tooltips.open_external')"
        :label="t('ext.tooltips.open_external')"
        @click="open(true)"
      />
    </template>
    <AppButton
      v-else
      small
      variant="ghost"
      icon="external"
      :label="t(text)"
      @click="open(true)"
    />
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType, inject, computed } from "vue";
import { useI18n } from "vue-i18n";
import { Host } from "@/web/background/IPC";
import { AppConfig } from "@/web/Config";
import { PriceCheckWidget } from "@/web/overlay/widgets";
import { AppButton } from "@/ext/ui/components";

export default defineComponent({
  components: { AppButton },
  props: {
    getLink: {
      type: Function as PropType<() => string>,
      required: true,
    },
    text: {
      type: String,
      default: "Trade",
    },
  },
  setup(props) {
    const showBrowser = inject<(url: string) => void>("builtin-browser")!;
    const { t } = useI18n();

    return {
      t,
      builtin: computed(() => {
        if (!Host.isElectron) return false;
        const priceCheck = AppConfig("price-check") as PriceCheckWidget;
        return priceCheck.builtinBrowser;
      }),
      open(isExternal: boolean) {
        const link = props.getLink();
        if (isExternal) {
          window.open(link);
        } else {
          showBrowser(link);
        }
      },
    };
  },
});
</script>
