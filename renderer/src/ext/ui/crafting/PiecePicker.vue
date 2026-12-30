<template>
  <div
    ref="root"
    class="ext-slots"
    :data-wrap="wraps || undefined"
    :data-over="over || undefined"
    role="group"
    :aria-label="t('guides.slot.label')"
    @mouseenter="hover(true)"
    @mouseleave="hover(false)"
    @focusin="hover(true)"
    @focusout="hover(false)"
  >
    <button
      v-if="all"
      type="button"
      class="ext-piece ext-slots__all"
      :aria-pressed="!selected.length"
      @click="pick('')"
    >
      <AppItemSlot size="2.75rem" icon="layers" :active="!selected.length" />
      <span>{{ all }}</span>
    </button>
    <section
      v-for="group in cards"
      :key="group.label"
      class="ext-slots__group"
      :data-open="(open && !wraps && group.rest.length > 0) || undefined"
      :style="{ flexGrow: group.face.length }"
    >
      <h4>
        {{ group.label }}
        <small v-if="group.rest.length">{{
          t("guides.slot.more", { n: group.rest.length })
        }}</small>
      </h4>
      <div class="ext-slots__row" :style="{ '--cols': group.face.length }">
        <button
          v-for="slot in group.face"
          :key="slot.id"
          type="button"
          class="ext-piece"
          :aria-pressed="selected.includes(slot.id)"
          :data-worn="slot.worn || undefined"
          :title="slot.hint ?? (slot.worn ? t('guides.slot.worn') : undefined)"
          @click="pick(slot.id)"
        >
          <AppItemSlot size="2.75rem" :image="slot.art" icon="weapon" />
          <span>{{ slot.label }}</span>
          <small v-if="slot.worn" class="ext-slots__worn">{{
            t("guides.slot.in_use")
          }}</small>
        </button>
      </div>
    </section>
    <!-- O que não coube, cada peça embaixo do cartão do grupo dela, por cima da tabela. -->
    <div
      v-if="over"
      class="ext-slots__pop ext-appear"
      :style="wraps ? undefined : { gridTemplateColumns: columns }"
    >
      <template v-for="(group, i) in cards" :key="group.label">
        <section
          v-if="group.rest.length"
          :aria-label="group.label"
          :data-on="
            [...group.face, ...group.rest].some(({ id }) =>
              selected.includes(id),
            ) || undefined
          "
          :style="wraps ? undefined : { gridColumn: i + (all ? 2 : 1) }"
        >
          <h4 v-if="wraps">{{ group.label }}</h4>
          <div class="ext-slots__row" :style="{ '--cols': group.face.length }">
            <button
              v-for="slot in group.rest"
              :key="slot.id"
              type="button"
              class="ext-piece"
              :aria-pressed="selected.includes(slot.id)"
              @click="pick(slot.id)"
            >
              <AppItemSlot size="2.75rem" :image="slot.art" icon="weapon" />
              <span>{{ slot.label }}</span>
            </button>
          </div>
        </section>
      </template>
    </div>
  </div>
</template>

<script lang="ts">
export default { name: "ExtPiecePicker" };
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { AppItemSlot } from "../components";
import { useExtI18n } from "../i18n";
import { fitPieces, type PieceGroup } from "../../core/layout/fit-pieces";

/**
 * Escolher peças pela arte: um cartão por grupo, com as que couberem na largura, as que a pessoa
 * veste primeiro. Com o mouse em cima, as que sobraram abrem embaixo do cartão do grupo delas, por
 * cima do conteúdo: a fileira não se mexe, e o clique não cai na peça errada.
 */
const props = defineProps<{
  groups: readonly PieceGroup[];
  selected: readonly string[];
  /** Nome da opção que tira a escolha; sem ele, sempre há uma peça escolhida. */
  all?: string;
  /** Dá para marcar várias: o clique não fecha. */
  multi?: boolean;
}>();
/** O id clicado; vazio é a opção `all`. */
const emit = defineEmits<{ (event: "pick", id: string): void }>();
const { t } = useExtI18n();

/** Só passar o mouse a caminho da tabela não abre; ao sair das peças, fecha na hora. */
const OPEN_MS = 120;
/** O bastante para cruzar o vão entre dois cartões. */
const CLOSE_MS = 40;
const open = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;

function hover(enabled: boolean) {
  clearTimeout(timer);
  timer = setTimeout(
    () => {
      if (enabled) {
        measure();
      }

      open.value = enabled;
    },
    enabled ? OPEN_MS : CLOSE_MS,
  );
}

/** Medidas do estilo abaixo, em rem: cada peça com o vão, a de "Todas" e as bordas do cartão. */
const PIECE_REM = 4.5;
const ALL_REM = 6.5;
const CARD_REM = 1.6;
const root = ref<HTMLElement | null>(null);
const widthRem = ref(0);
/** As larguras de "Todas" e de cada cartão: o painel aberto usa as mesmas colunas. */
const columns = ref("");

function measure() {
  columns.value = [...(root.value?.children ?? [])]
    .filter((el) => !el.matches(".ext-slots__pop"))
    .map((el) => `${el.getBoundingClientRect().width}px`)
    .join(" ");
}

const observer = new ResizeObserver(([entry]) => {
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);

  // Janela escondida mede zero: vale a última largura.
  if (!entry.contentRect.width) {
    return;
  }

  widthRem.value = entry.contentRect.width / rem;
  // As peças da fileira mudam com a largura: aberto, o painel ficaria fora do lugar.
  open.value = false;
});
onMounted(() => root.value && observer.observe(root.value));
onBeforeUnmount(() => {
  clearTimeout(timer);
  observer.disconnect();
});

function pick(id: string) {
  if (!props.multi) {
    clearTimeout(timer);
    open.value = false;
  }

  emit("pick", id);
}

/** A escolha que decide quem aparece na fileira: marcando várias, ela só muda ao fechar. */
const settled = ref<readonly string[]>(props.selected);
watch([open, () => props.selected], ([isOpen, selected]) => {
  if (!isOpen) {
    settled.value = selected;
  }
});

/** Quantas peças cabem numa fileira só. */
const room = computed(() =>
  Math.floor(
    (widthRem.value -
      (props.all ? ALL_REM : 0) -
      props.groups.length * CARD_REM) /
      PIECE_REM,
  ),
);
const cards = computed(() => {
  const fitted = fitPieces(
    props.groups.map((group) => group.slots),
    room.value,
    settled.value,
  );
  return props.groups.map(({ label }, i) => ({ label, ...fitted[i] }));
});
/** Há peças abertas por cima da tela. */
const over = computed(
  () => open.value && cards.value.some(({ rest }) => rest.length),
);
/** Janela tão estreita que nem as vestidas cabem: aí os cartões descem, inteiros. */
const wraps = computed(
  () =>
    cards.value.reduce((total, { face }) => total + face.length, 0) >
    room.value,
);
</script>

<style scoped>
/* Acima do cabeçalho preso da tabela, que o painel aberto cobre. */
.ext-slots {
  position: relative;
  z-index: 6;
  display: flex;
  gap: var(--ext-space-2);
  margin: var(--ext-space-2) 0;
}
.ext-slots[data-over]::before {
  position: absolute;
  inset: 0;
  z-index: -1;
  box-shadow: var(--ext-scrim);
  content: "";
  pointer-events: none;
}
.ext-slots[data-wrap] {
  flex-wrap: wrap;
}
.ext-slots__all {
  flex: 0 0 6rem;
  align-content: center;
}
.ext-slots__group {
  flex: 1 1 auto;
  padding: var(--ext-space-1) var(--ext-space-2);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-slots__group:has([aria-pressed="true"]) {
  border-color: var(--ext-gold);
}
.ext-slots h4 {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--ext-space-2);
  margin: 0;
  color: var(--ext-gold);
  font: normal var(--ext-text-md) / 1.3 var(--ext-font-display);
}
.ext-slots h4 small {
  white-space: nowrap;
  color: var(--ext-muted);
  font: var(--ext-text-xs) var(--ext-font-body);
}
.ext-slots__row {
  display: grid;
  grid-template-columns: repeat(var(--cols), minmax(4rem, 1fr));
  gap: var(--ext-space-1);
}
.ext-slots__row .ext-piece {
  gap: 0;
  padding: 0 var(--ext-space-1) var(--ext-space-1);
}
.ext-slots__row .ext-piece:not(:hover, [aria-pressed="true"]) {
  border-color: transparent;
  background: none;
}
/* As que ela veste dizem isso por escrito: fundo ou visto pareciam escolha. */
.ext-slots__row .ext-piece[data-worn] {
  color: var(--ext-ink);
}
.ext-slots__row .ext-piece[aria-pressed="true"] {
  color: var(--ext-gold);
}
.ext-slots__worn {
  color: var(--ext-verdict-run);
  font-size: var(--ext-text-xs);
  line-height: 1.2;
}
/*
 * Cada cartão com mais peças cresce para baixo e continua uma caixa só: sem linha no meio, e a
 * borda mais grossa só embaixo. Entre eles a tabela continua à vista.
 */
.ext-slots__group[data-open] {
  background: var(--ext-panel);
}
.ext-slots__pop {
  position: absolute;
  /* Por cima da borda de baixo do cartão. */
  top: calc(100% - 1px);
  right: 0;
  left: 0;
  display: grid;
  align-items: start;
  column-gap: var(--ext-space-2);
  /* O vazio embaixo de um grupo curto não segura o menu aberto. */
  pointer-events: none;
}
.ext-slots__pop > section {
  pointer-events: auto;
  padding: var(--ext-space-1) var(--ext-space-2);
  border: 1px solid var(--ext-line);
  border-top: none;
  border-bottom: 2px solid var(--ext-edge);
  border-radius: 0 0 var(--ext-radius) var(--ext-radius);
  background: var(--ext-panel);
  box-shadow: 0 10px 14px rgb(0 0 0 / calc(0.6 * var(--ext-shade)));
}
.ext-slots__pop > section[data-on] {
  border-color: var(--ext-gold);
}
/* Janela estreita: o grupo não fica embaixo do cartão, então a caixa é inteira. */
.ext-slots[data-wrap] .ext-slots__pop > section {
  border-top: 1px solid var(--ext-line);
}
.ext-slots[data-wrap] .ext-slots__pop {
  display: flex;
  flex-wrap: wrap;
  row-gap: var(--ext-space-2);
}
</style>
