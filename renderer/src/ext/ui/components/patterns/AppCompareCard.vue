<template>
  <div class="ext-duel">
    <div class="ext-duel__row">
      <section
        v-for="side in sides"
        :key="side.id"
        class="ext-duel__side"
        :data-side="side.id"
      >
        <div class="ext-duel__piece">
          <img v-if="side.piece.image" :src="side.piece.image" alt="" />
          <span v-else class="ext-duel__hole"><AppIcon :name="icon" /></span>
          <div class="ext-duel__text">
            <h4>{{ side.piece.label }}</h4>
            <strong :data-unique="side.piece.unique || undefined">{{
              side.piece.name
            }}</strong>
            <small v-if="side.piece.note">{{ side.piece.note }}</small>
            <slot :name="`${side.id}-note`" />
          </div>
          <slot :name="`${side.id}-end`" />
        </div>
        <slot :name="side.id" />
      </section>
      <span class="ext-duel__seam" :data-same="same || undefined">
        <AppIcon :name="same ? 'check' : 'arrow-right'" />
      </span>
    </div>
  </div>
</template>

<script lang="ts">
export interface DuelPiece {
  /** "Estou usando", "Sai". */
  label: string;
  name: string;
  /** Sem arte, o lugar aparece vazio. */
  image?: string;
  note?: string;
  unique?: boolean;
}
</script>

<script setup lang="ts">
import { computed } from "vue";
import type { IconName } from "../../icons/icons";
import AppIcon from "../ui/AppIcon.vue";

/**
 * Uma coisa contra a outra: a que se tem de um lado, a que se quer do outro, e a seta no encontro.
 * `mine` e `goal` levam embaixo o que é de cada uma; `*-note` fica junto do nome e `*-end`, na ponta.
 */
const props = withDefaults(
  defineProps<{
    mine: DuelPiece;
    goal: DuelPiece;
    /** As duas são a mesma: a seta vira um visto. */
    same?: boolean;
    /** O desenho do lugar vazio. */
    icon?: IconName;
  }>(),
  { icon: "armour" },
);
const sides = computed(() => [
  { id: "mine" as const, piece: props.mine },
  { id: "goal" as const, piece: props.goal },
]);
</script>

<style scoped>
.ext-duel {
  container-type: inline-size;
}
.ext-duel__row {
  position: relative;
  display: grid;
}
.ext-duel :is(h4, strong, small) {
  display: block;
  margin: 0;
}
.ext-duel h4 {
  color: var(--ext-muted);
  font: normal var(--ext-text-sm) var(--ext-font-body);
}
.ext-duel strong {
  color: var(--ext-ink);
  font-size: var(--ext-text-box);
  line-height: 1.3;
}
.ext-duel strong[data-unique] {
  color: var(--ext-rarity-unique);
}
.ext-duel__text > small {
  color: var(--ext-muted);
  font-size: var(--ext-text-md);
  line-height: 1.5;
  text-wrap: pretty;
}
.ext-duel__side {
  display: grid;
  align-content: start;
  gap: var(--ext-space-2);
  min-width: 0;
  padding: var(--ext-pad-box);
}
/* Empilhado, a emenda cai no eixo das artes: cada lado abre espaço para ela não cobrir texto. */
.ext-duel__side[data-side="mine"] {
  --seam-room: 1.75rem;
  padding-block-end: var(--seam-room);
}
.ext-duel__side[data-side="goal"] {
  --seam-room: 1.75rem;
  padding-block-start: var(--seam-room);
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--ext-bronze) 20%, transparent),
    transparent 85%
  );
}
.ext-duel__piece {
  display: flex;
  align-items: center;
  gap: var(--ext-space-4);
}
.ext-duel__text {
  flex: 1;
  min-width: 0;
}
.ext-duel__text :deep(.ext-buy) {
  margin-top: var(--ext-space-1);
}
/* As artes do jogo são escuras: clareia para a peça sair do fundo. */
.ext-duel__piece > img,
.ext-duel__hole {
  flex: none;
  width: var(--ext-duel-art, 5rem);
  height: var(--ext-duel-art, 5rem);
}
.ext-duel__piece > img {
  object-fit: contain;
  filter: brightness(1.35)
    drop-shadow(0 4px 10px rgb(0 0 0 / calc(0.8 * var(--ext-shade))));
}
.ext-duel__hole {
  display: grid;
  place-items: center;
  border: 1px dashed var(--ext-field-line);
  border-radius: var(--ext-radius);
  color: var(--ext-muted);
  font-size: var(--ext-text-hero);
}
/* A emenda vem depois dos lados no texto, mas fica entre eles. */
.ext-duel__seam {
  grid-row: 2;
  z-index: 1;
  display: grid;
  place-items: center;
  --seam: 2.5rem;
  --seam-half: calc(var(--seam) / 2);
  --art-half: calc(var(--ext-duel-art, 5rem) / 2);
  width: var(--seam);
  height: var(--seam);
  margin: calc(-1 * var(--seam-half)) 0 calc(-1 * var(--seam-half))
    calc(var(--ext-space-4) + var(--art-half) - var(--seam-half));
  border: 1px solid var(--ext-edge);
  border-radius: 50%;
  background: var(--ext-bg);
  color: var(--ext-gold);
}
.ext-duel__side[data-side="mine"] {
  grid-row: 1;
}
.ext-duel__side[data-side="goal"] {
  grid-row: 3;
}
.ext-duel__seam:not([data-same]) .ext-icon {
  transform: rotate(90deg);
}
.ext-duel__seam[data-same] {
  border-color: var(--ext-verdict-run);
  color: var(--ext-verdict-run);
}
/* Com largura, frente a frente: a minha se lê de fora para dentro e as artes se encontram no meio. */
@container (min-width: 44rem) {
  .ext-duel__row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .ext-duel__side[data-side] {
    grid-row: 1;
  }
  .ext-duel__side[data-side="mine"] {
    --seam-room: 2.75rem;
    padding: var(--ext-space-4) var(--seam-room) var(--ext-space-4)
      var(--ext-space-4);
    background: linear-gradient(
      90deg,
      transparent 40%,
      color-mix(in srgb, var(--ext-ink) 5%, transparent)
    );
    text-align: end;
  }
  .ext-duel__side[data-side="mine"] > .ext-duel__piece,
  .ext-duel__side[data-side="mine"] :deep(li) {
    flex-direction: row-reverse;
  }
  .ext-duel__side[data-side="goal"] {
    --seam-room: 2.75rem;
    padding: var(--ext-space-4) var(--ext-space-4) var(--ext-space-4)
      var(--seam-room);
    background: linear-gradient(
      90deg,
      color-mix(in srgb, var(--ext-bronze) 22%, transparent),
      transparent 75%
    );
  }
  .ext-duel__piece {
    min-height: var(--ext-duel-art-wide, 6.5rem);
  }
  .ext-duel__piece > img,
  .ext-duel__hole {
    width: var(--ext-duel-art-wide, 6.5rem);
    height: var(--ext-duel-art-wide, 6.5rem);
  }
  .ext-duel__seam {
    position: absolute;
    grid-row: auto;
    top: calc(var(--ext-space-4) + var(--ext-duel-art-wide, 6.5rem) / 2);
    left: 50%;
    margin: 0;
    transform: translate(-50%, -50%);
  }
  .ext-duel__seam:not([data-same]) .ext-icon {
    transform: none;
  }
}
</style>
