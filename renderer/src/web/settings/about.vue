<template>
  <div class="flex h-full flex-col items-center p-2">
    <div class="mb-4 flex flex-col items-center p-2">
      <!-- [ext] emblema do addon -->
      <img class="h-16 w-16" src="/images/ext/app-icon.webp" alt="" />
      <!-- [ext] nome, links e crédito do addon (ipc/ext/brand.ts) -->
      <p class="text-base">{{ APP_TITLE }}</p>
      <p class="">{{ t("app.version", [version]) }}</p>
      <div class="flex gap-3">
        <a class="border-b" :href="APP_SITE_URL" target="_blank">{{
          t("ext.about.site")
        }}</a>
        <a class="border-b" :href="APP_RELEASES_URL" target="_blank">{{
          t("app.release_notes")
        }}</a>
        <button
          v-if="FEEDBACK_ON"
          type="button"
          class="border-b"
          @click="talking = true"
        >
          {{ t("ext.feedback.open") }}
        </button>
        <a v-else class="border-b" :href="APP_ISSUES_URL" target="_blank">{{
          t("app.report_bug")
        }}</a>
        <FeedbackDialog v-if="talking" @close="talking = false" />
      </div>
    </div>
    <div
      class="w-72 min-w-min whitespace-nowrap rounded border border-gray-600 p-2"
    >
      <p>{{ info.str1 }}</p>
      <p>{{ info.str2 }}</p>
      <button v-if="info.action" @click="info.action" class="btn mt-1 w-full">
        {{ info.actionText }}
      </button>
    </div>
    <!-- [ext] quanto o app ocupa no computador -->
    <DiskUsage />
    <div class="mt-auto py-8 text-center">
      <!-- [ext] o contato do mantenedor do EE2 vira o crédito ao upstream -->
      <p class="mb-2">
        {{ t("ext.about.based_on") }}
        <a class="border-b" :href="UPSTREAM_URL" target="_blank">{{
          UPSTREAM_NAME
        }}</a>
        (MIT)
      </p>
      <!-- [ext] aviso de que o addon não é da GGG; fontes na página do addon -->
      <p class="mb-2 max-w-md text-sm text-gray-400">
        {{ t("ext.about.disclaimer") }}
      </p>
      <!-- [ext] ícone e texto com espaço entre si e no mesmo tamanho -->
      <ul class="flex items-center gap-6">
        <li class="flex items-center gap-2">
          <img class="h-6 w-6 rounded" src="/images/dc_reddit.png" alt="" />
          <a
            class="border-b"
            href="https://old.reddit.com/r/pathofexile2"
            target="_blank"
            >r/pathofexile2</a
          >
        </li>
        <li class="flex items-center gap-2">
          <img class="h-6 w-6 rounded-full" src="/images/discord.png" alt="" />
          <a
            class="border-b"
            href="https://discord.gg/pathofexile"
            target="_blank"
            >pathofexile</a
          >
        </li>
      </ul>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import { Host } from "@/web/background/IPC";
import { DateTime } from "luxon";
// [ext]
import {
  APP_ISSUES_URL,
  APP_RELEASES_URL,
  APP_SITE_URL,
  APP_TITLE,
  UPSTREAM_NAME,
  UPSTREAM_URL,
} from "@ipc/ext/brand";
import DiskUsage from "@/ext/ui/about/DiskUsage.vue";
import FeedbackDialog from "@/ext/ui/feedback/FeedbackDialog.vue";
import { FEEDBACK_ON } from "@/ext/ui/feedback/feedback-open";

function checkForUpdates() {
  Host.sendEvent({
    name: "CLIENT->MAIN::user-action",
    payload: { action: "check-for-update" },
  });
}

function openDownloadPage() {
  window.open(APP_RELEASES_URL); // [ext]
}

function quitAndInstall() {
  Host.sendEvent({
    name: "CLIENT->MAIN::user-action",
    payload: { action: "update-and-restart" },
  });
}

function fmtTime(millis: number) {
  return DateTime.fromMillis(millis).toRelative({ style: "long" }) ?? "n/a";
}

export default defineComponent({
  name: "settings.about",
  components: { DiskUsage, FeedbackDialog }, // [ext]
  inheritAttrs: false,
  setup() {
    const { t } = useI18n();

    const info = computed(() => {
      const rawInfo = Host.updateInfo.value;
      switch (rawInfo.state) {
        case "initial":
          return {
            str1: t("updates.maybe_outdated"),
            str2: t("updates.never_checked"),
            action: checkForUpdates,
            actionText: t("updates.check_now"),
          };
        case "checking-for-update":
          return { str1: t("updates.checking"), str2: t("please_wait") };
        case "update-not-available":
          return {
            str1: t("updates.latest"),
            str2: t("updates.last_checked", [fmtTime(rawInfo.checkedAt)]),
            action: checkForUpdates,
            actionText: t("updates.check_now"),
          };
        case "error":
          return {
            str1: t("updates.maybe_outdated"),
            str2: t("updates.error"),
            action: openDownloadPage,
            actionText: t("updates.downloads_page"),
          };
        case "update-downloaded":
          return {
            str1: t("updates.available", [rawInfo.version]),
            str2: t("updates.installed_on_exit"),
            action: quitAndInstall,
            actionText: t("updates.install_now"),
          };
        case "update-available":
          return rawInfo.noDownloadReason
            ? {
                str1: t("updates.available", [rawInfo.version]),
                str2:
                  rawInfo.noDownloadReason === "not-supported"
                    ? t("updates.download_manually")
                    : t("updates.download_disabled"),
                action: openDownloadPage,
                actionText: t("updates.downloads_page"),
              }
            : {
                str1: t("updates.available", [rawInfo.version]),
                str2: t("updates.downloading"),
              };
      }
    });

    return {
      t,
      info,
      version: Host.version,
      // [ext]
      FEEDBACK_ON,
      talking: ref(false),
      APP_TITLE,
      APP_SITE_URL,
      APP_RELEASES_URL,
      APP_ISSUES_URL,
      UPSTREAM_NAME,
      UPSTREAM_URL,
    };
  },
});
</script>
