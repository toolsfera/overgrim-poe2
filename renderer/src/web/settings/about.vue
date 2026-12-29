<template>
  <!-- [ext] uma faixa por assunto, como nas outras páginas -->
  <div class="ext-theme ext-settings">
    <AppNextActionBanner
      :image="APP_ICON"
      :title="APP_TITLE"
      :note="t('app.version', [version])"
    >
      <template v-if="info">
        <p>{{ info.str1 }}</p>
        <p>{{ info.str2 }}</p>
      </template>
      <template v-if="info?.action" #actions>
        <AppButton
          variant="primary"
          icon="refresh"
          :label="info.actionText"
          @click="info.action"
        />
      </template>
    </AppNextActionBanner>
    <AppSection :title="t('ext.settings.page.contact')">
      <ul class="ext-settings__links">
        <li>
          <a class="ext-link" :href="APP_SITE_URL" target="_blank">{{
            t("ext.about.site")
          }}</a>
        </li>
        <li>
          <a class="ext-link" :href="APP_RELEASES_URL" target="_blank">{{
            t("app.release_notes")
          }}</a>
        </li>
        <li>
          <a
            class="ext-link"
            href="https://old.reddit.com/r/pathofexile2"
            target="_blank"
            >r/pathofexile2</a
          >
        </li>
        <li>
          <a
            class="ext-link"
            href="https://discord.gg/pathofexile"
            target="_blank"
            >Discord: pathofexile</a
          >
        </li>
      </ul>
      <AppButton
        v-if="FEEDBACK_ON"
        class="ext-settings__action"
        icon="chat"
        :label="t('ext.feedback.open')"
        @click="talking = true"
      />
      <a v-else class="ext-link" :href="APP_ISSUES_URL" target="_blank">{{
        t("app.report_bug")
      }}</a>
      <FeedbackDialog v-if="talking" @close="talking = false" />
    </AppSection>
    <DiskUsage class="ext-part" />
    <AppSection :title="t('ext.about.title')">
      <AboutAddon />
      <p>
        {{ t("ext.about.based_on") }}
        <a class="ext-link" :href="UPSTREAM_URL" target="_blank">{{
          UPSTREAM_NAME
        }}</a>
        (MIT)
      </p>
      <AppCollapsible :label="t('ext.about.patrons')">
        <p class="ext-settings__hint">
          {{ patronNames }}
        </p>
      </AppCollapsible>
    </AppSection>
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
import AboutAddon from "@/ext/ui/about/AboutAddon.vue";
import { AppButton, AppCollapsible, AppNextActionBanner, AppSection } from "@/ext/ui/components";
import FeedbackDialog from "@/ext/ui/feedback/FeedbackDialog.vue";
import { FEEDBACK_ON } from "@/ext/ui/feedback/feedback-open";
import { APP_PATRONS } from "@/assets/data";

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
  components: {
    AboutAddon,
    DiskUsage,
    AppButton,
    AppCollapsible,
    AppNextActionBanner,
    AppSection,
    FeedbackDialog,
  }, // [ext]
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
      APP_ICON: "/images/ext/app-icon.webp",
      APP_TITLE,
      APP_SITE_URL,
      APP_RELEASES_URL,
      APP_ISSUES_URL,
      UPSTREAM_NAME,
      UPSTREAM_URL,
      patronNames: APP_PATRONS.map((p) => p.from).join(" · "),
    };
  },
});
</script>
