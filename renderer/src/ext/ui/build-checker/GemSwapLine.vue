<template>
  <component
    :is="hit ? 'button' : 'div'"
    :type="hit ? 'button' : undefined"
    class="ext-gemline"
    :data-size="size"
    :data-leaving="leaving || undefined"
    :data-alert="(hit && alert) || undefined"
  >
    <span class="ext-gemline__grid" :data-pair="Boolean(pair)">
      <span v-if="pair && size === 'duel'" class="ext-gemline__from">{{
        pair.take?.name ?? t("build_checker.gems.free_slot")
      }}</span>
      <span v-if="pair" class="ext-gemline__pair">
        <img
          v-if="pair.take"
          :src="pair.take.icon"
          alt=""
          class="ext-gemline__out"
          draggable="false"
        />
        <span v-else class="ext-gemline__hole"><ExtIcon name="plus" /></span>
        <ExtIcon name="arrow-right" class="ext-gemline__arrow" />
        <img v-if="pair.put" :src="pair.put.icon" alt="" draggable="false" />
        <span v-else class="ext-gemline__hole"><ExtIcon name="close" /></span>
      </span>
      <img
        v-else-if="icon"
        :src="icon"
        alt=""
        class="ext-gemline__icon"
        draggable="false"
      />
      <span class="ext-gemline__name">
        <button
          v-if="openHint && !hit"
          type="button"
          :title="openHint"
          @click="emit('open')"
        >
          {{ name }}
        </button>
        <span v-else :title="english">{{
          size === "duel" && leaving
            ? t("build_checker.gems.leave_empty")
            : name
        }}</span>
      </span>
      <span class="ext-gemline__why">
        <template v-if="$slots.before"><slot name="before" /> · </template>
        <span
          class="ext-gemline__action"
          :data-swap="Boolean(pair?.take && pair.put) || undefined"
          >{{ why }}</span
        >
        <template v-if="$slots.meta"> · <slot name="meta" /></template>
        <small v-if="$slots.about" class="ext-gemline__about"
          ><slot name="about"
        /></small>
      </span>
      <span class="ext-gemline__end">
        <ExtAlertIcon
          v-if="alert"
          :text="alert"
          :data-hud-act="hit ? undefined : `alert:${alert}`"
        />
        <span
          v-if="gain?.way === 'up'"
          class="ext-gemline__gain"
          :title="gain.hint"
          >{{ gain.text }}</span
        >
        <span
          v-else-if="role && !gain"
          class="ext-gemline__role"
          :title="roleHint"
          >{{ role }}</span
        >
      </span>
    </span>
  </component>
</template>

<script lang="ts">
export default { name: "ExtGemSwapLine" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import { ExtAlertIcon, ExtIcon } from "../components";
import { useExtI18n } from "../i18n";
import { useGemLine, type GemLine } from "./use-gem-line";

/**
 * Uma troca de gema: a que sai aponta para a que entra, e o nome forte é o da que se procura no jogo.
 * Encaixe tracejado com "+" é lugar livre; com "×", lugar que fica vazio. O que pede cuidado vira um
 * ícone de alerta com o motivo na dica.
 */
const props = withDefaults(
  defineProps<
    GemLine & {
      /** Com a dica, o nome abre a gema no guia. */
      openHint?: string;
      /** A linha inteira é clicável. */
      hit?: boolean;
      /** `big`, a troca de agora; `duel`, com largura, o nome de quem sai do outro lado. */
      size?: "big" | "duel";
    }
  >(),
  {
    english: undefined,
    icon: undefined,
    pair: undefined,
    gain: undefined,
    role: undefined,
    roleHint: undefined,
    openHint: undefined,
    size: undefined,
  },
);
const emit = defineEmits<{ (e: "open"): void }>();
const { t } = useExtI18n();
const { alertOf } = useGemLine();
const alert = computed(() => alertOf(props));
</script>

<style scoped>
.ext-gemline {
  --art: 1.75rem;
  container: gem-line / inline-size;
  display: block;
  flex: 1;
  min-width: 0;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-align: start;
}
.ext-gemline[data-size="big"] {
  --art: 2.5rem;
}
button.ext-gemline {
  cursor: pointer;
}
.ext-gemline__grid {
  display: grid;
  grid-template:
    "art name end" auto
    "art why end" auto / auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 0 var(--ext-space-2);
  line-height: 1.3;
}
.ext-gemline__icon,
.ext-gemline__pair {
  grid-area: art;
}
.ext-gemline__icon,
.ext-gemline__pair img {
  width: var(--art);
  height: var(--art);
  object-fit: contain;
}
.ext-gemline__pair {
  display: flex;
  align-items: center;
  gap: var(--ext-space-1);
}
.ext-gemline__pair .ext-gemline__out {
  opacity: 0.6;
}
.ext-gemline__arrow {
  color: var(--ext-gold);
  font-size: var(--ext-text-sm);
}
.ext-gemline__hole {
  display: grid;
  place-items: center;
  width: var(--art);
  height: var(--art);
  border: 1px dashed var(--ext-field-line);
  border-radius: 50%;
  color: var(--ext-muted);
  font-size: var(--ext-text-xs);
}
.ext-gemline__name {
  grid-area: name;
  align-self: end;
  min-width: 0;
  overflow-wrap: anywhere;
  color: var(--ext-ink);
  font-size: var(--ext-text-md);
  font-weight: 600;
}
.ext-gemline[data-size] .ext-gemline__name {
  font-size: var(--ext-text-lg);
}
.ext-gemline__name button {
  text-align: start;
}
.ext-gemline__name button:hover {
  color: var(--ext-gold);
}
.ext-gemline__why {
  grid-area: why;
  align-self: start;
  min-width: 0;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
/* Com descrição, ela usa a largura toda embaixo do nome. */
.ext-gemline[data-size="duel"] .ext-gemline__grid {
  grid-template:
    "art name end" auto
    "art why why" auto / auto minmax(0, 1fr) auto;
}
.ext-gemline__about {
  display: block;
  font-size: inherit;
  text-wrap: pretty;
}
.ext-gemline__end {
  grid-area: end;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--ext-space-1);
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
  white-space: nowrap;
}
.ext-gemline__gain {
  color: var(--ext-verdict-run);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.ext-gemline[data-size] .ext-gemline__gain {
  font-size: var(--ext-text-lg);
}
.ext-gemline__from {
  display: none;
}
/* Frente a frente: a mesma linha do meio em todas, e o texto não repete quem sai. */
@container gem-line (min-width: 34rem) {
  .ext-gemline[data-size="duel"] .ext-gemline__grid[data-pair="true"] {
    --art: 2.5rem;
    grid-template:
      "from art name end" auto
      "from art why why" auto / 26% auto minmax(0, 1fr) auto;
    gap: 0 var(--ext-space-3);
  }
  .ext-gemline[data-size="duel"] .ext-gemline__from {
    grid-area: from;
    display: block;
    color: var(--ext-muted);
    text-align: end;
  }
  .ext-gemline[data-size="duel"] .ext-gemline__pair {
    gap: var(--ext-space-2);
  }
  .ext-gemline[data-size="duel"] .ext-gemline__action[data-swap] {
    display: none;
  }
}
</style>
