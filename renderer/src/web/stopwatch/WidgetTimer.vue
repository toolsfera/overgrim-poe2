<template>
  <widget
    :config="config"
    move-handles="center"
    v-slot="{ isMoving }"
    edit-mode="settings"
    :hideable="false"
  >
    <!-- [ext] no visual do addon; no jogo fica só o tempo -->
    <AppWindowFrame corners-only>
      <div class="ext-theme ext-timer" :data-paused="!isRunning || undefined">
        <span>{{ formatted.h }}:{{ formatted.m }}:{{ formatted.s }}</span>
        <template v-if="overlayOpen && !isMoving">
          <AppButton
            icon-only
            :icon="isRunning ? 'pause' : 'play'"
            :label="
              t(
                isRunning
                  ? 'ext.floating.timer.pause'
                  : 'ext.floating.timer.start',
              )
            "
            @click="isRunning ? stop() : start()"
          />
          <AppButton
            icon-only
            variant="ghost"
            icon="undo"
            :label="t('ext.floating.timer.reset')"
            @click="reset"
          />
        </template>
        <small v-else-if="!isRunning">{{ t("stopwatch.paused") }}</small>
      </div>
    </AppWindowFrame>
  </widget>
</template>

<script lang="ts">
import {
  defineComponent,
  PropType,
  inject,
  ref,
  onUnmounted,
  computed,
} from "vue";
import { useI18n } from "vue-i18n";
import Widget from "../overlay/Widget.vue";
import { AppButton, AppWindowFrame } from "@/ext/ui/components"; // [ext]
import { MainProcess } from "@/web/background/IPC";
import { Duration } from "luxon";
import {
  WidgetManager,
  StopwatchWidget,
  WidgetSpec,
} from "../overlay/interfaces";

export default defineComponent({
  widget: {
    type: "timer",
    instances: "multi",
    trNameKey: "stopwatch.name",
  } satisfies WidgetSpec,
  components: { Widget, AppButton, AppWindowFrame },
  props: {
    config: {
      type: Object as PropType<StopwatchWidget>,
      required: true,
    },
  },
  setup(props) {
    const wm = inject<WidgetManager>("wm")!;

    if (props.config.wmFlags[0] === "uninitialized") {
      props.config.anchor = {
        pos: "cc",
        x: Math.random() * (60 - 40) + 40,
        y: Math.random() * (60 - 40) + 40,
      };
      props.config.toggleKey = null;
      props.config.resetKey = null;
      wm.show(props.config.wmId);
    }
    props.config.wmFlags = ["invisible-on-blur"];

    const hotkeyController = MainProcess.onEvent(
      "MAIN->CLIENT::widget-action",
      (e) => {
        if (e.target === `stopwatch-start-stop:${props.config.wmId}`) {
          if (isRunning.value) {
            stop();
          } else {
            start();
          }
        } else if (e.target === `stopwatch-reset:${props.config.wmId}`) {
          reset();
        }
      },
    );
    onUnmounted(() => {
      hotkeyController.abort();
    });

    const isRunning = ref(false);
    const millis = ref(0);
    const prevTick = ref(0);

    const timerId = setInterval(updateTime, 1000);
    onUnmounted(() => {
      clearInterval(timerId);
    });

    const formatted = computed(() => {
      const dur = Duration.fromMillis(millis.value).shiftTo(
        "hours",
        "minutes",
        "seconds",
      );

      return {
        h: String(dur.hours).padStart(2, "0"),
        m: String(dur.minutes).padStart(2, "0"),
        s: String(Math.floor(dur.seconds)).padStart(2, "0"),
      };
    });

    function start() {
      isRunning.value = true;
      prevTick.value = Date.now();
      wm.setFlag(props.config.wmId, "invisible-on-blur", false);
    }
    function stop() {
      updateTime();
      isRunning.value = false;
      if (millis.value < 1000) {
        wm.setFlag(props.config.wmId, "invisible-on-blur", true);
      }
    }
    function reset() {
      prevTick.value = Date.now();
      millis.value = isRunning.value ? 1000 : 0;
      if (!isRunning.value) {
        wm.setFlag(props.config.wmId, "invisible-on-blur", true);
      }
    }
    function updateTime() {
      if (isRunning.value) {
        const now = Date.now();
        millis.value += now - prevTick.value;
        prevTick.value = now;
      }
    }

    const { t } = useI18n();

    return {
      t,
      formatted,
      isRunning,
      overlayOpen: wm.active, // [ext]
      start,
      stop,
      reset,
    };
  },
});
</script>

<style scoped>
.ext-timer {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  padding: var(--ext-space-2) var(--ext-space-3);
  background: var(--ext-panel-surface);
  color: var(--ext-ink);
}
.ext-timer > span {
  color: var(--ext-gold);
  font: normal 2rem/1 var(--ext-font-display);
  font-variant-numeric: tabular-nums;
}
.ext-timer[data-paused] > span {
  color: var(--ext-muted);
}
.ext-timer > small {
  color: var(--ext-verdict-caution);
}
</style>
