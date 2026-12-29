import {
  inject,
  onScopeDispose,
  shallowRef,
  watchEffect,
  type InjectionKey,
  type Ref,
  type ShallowRef,
} from "vue";
import type { AnswerKey, SwapLevel } from "../../core/crafting/item-answer";
import type { OrbAdvice } from "../../core/crafting/orb-advice";
import type { Destination } from "../../core/pricing/item-destination";

/**
 * As telas do item abertas juntas. Cada uma publica a sua conclusão, a faixa do topo as
 * junta, e o que se repetiria some. Aberta sozinha, a tela não acha este contexto (ou o
 * acha desligado) e continua completa.
 */
export interface JointView {
  /** Preço e build estão abertos juntos. */
  active: Readonly<Ref<boolean>>;
  /** Estão lado a lado, e não em abas. */
  sideBySide: Readonly<Ref<boolean>>;
  answer: ShallowRef<
    | {
        key: AnswerKey;
        swap?: SwapLevel;
        /** É uma das peças que o personagem já usa. */
        worn?: boolean;
        /** Qual peça sai, quando ela cabe em mais de um lugar. */
        replaces?: string;
        /** Explicação detalhada do cálculo para o ícone de informação. */
        explain?: { title: string; body: string };
      }
    | undefined
  >;
  orb: ShallowRef<OrbAdvice | undefined>;
  destination: ShallowRef<Destination | undefined>;
  /** A busca está recolhida: sobra lugar embaixo do preço, e o craft vai para lá. */
  searchHidden: ShallowRef<boolean | undefined>;
}

export const JOINT_VIEW: InjectionKey<JointView> = Symbol("ext-joint-view");

export function createJointView(
  active: JointView["active"],
  sideBySide: JointView["sideBySide"],
): JointView {
  return {
    active,
    sideBySide,
    answer: shallowRef(),
    orb: shallowRef(),
    destination: shallowRef(),
    searchHidden: shallowRef(),
  };
}

export const useJointView = () => inject(JOINT_VIEW, null);

/** Quem publicou por último em cada campo: ao mudar de coluna, a tela que sai não apaga a que entrou. */
const owners = new WeakMap<object, symbol>();

/** Publica a conclusão de uma tela enquanto ela existir. */
export function publishTo<
  K extends "answer" | "orb" | "destination" | "searchHidden",
>(key: K, value: () => JointView[K]["value"]): void {
  const joint = useJointView();
  if (!joint) return;
  const target = joint[key] as ShallowRef<JointView[K]["value"]>;
  const me = Symbol(key);
  watchEffect(() => {
    owners.set(target, me);
    target.value = value();
  });
  onScopeDispose(() => {
    if (owners.get(target) === me) target.value = undefined;
  });
}
