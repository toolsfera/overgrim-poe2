import { computed, ref, shallowRef, watch, type Ref } from "vue";
import type {
  EngineBuild,
  EngineModGain,
  EngineOptions,
  EngineQuery,
  EngineResults,
  EngineSkills,
} from "@ipc/ext/pob-engine";
import {
  askPobEngine,
  type PobEngineFailure,
} from "../../adapters/host/pob-engine-client";
import { isKnownGem } from "../../adapters/ee2-data/gem-text";
import {
  modProbes,
  sortSkills,
  weakestSlot,
  type ModProbe,
} from "../../core/build-checker/impact";
import { gemDisplayName } from "../../core/build-checker/gem-names";
import type { ModTierData } from "../../core/crafting/mod-tiers";

/** Uma resposta do motor: a anterior fica na tela enquanto a nova não chega. */
interface Answer<T> {
  data: T | null;
  loading: boolean;
  error: PobEngineFailure | null;
}

/** "Summon Spectre" no PoB, "Spectre" no jogo: vale o nome do jogo. */
export function gameSkillName(skill: { name: string; id?: string }): string {
  const name = skill.id && gemDisplayName(skill.id);
  return name && isKnownGem(name) ? name : skill.name;
}

/**
 * As três perguntas de "O que ajuda", encadeadas: as habilidades da build, as trocas do reforço
 * escolhido e os mods da habilidade. Só pergunta com a tela à vista (`active`).
 */
export function useImpactQueries(
  build: Ref<EngineBuild | null>,
  active: Ref<boolean>,
  tiers: Ref<ModTierData | null>,
) {
  const blank = { data: null, loading: false, error: null };
  const skills = shallowRef<Answer<EngineSkills>>({ ...blank });
  const options = shallowRef<Answer<EngineOptions>>({ ...blank });
  const mods = shallowRef<
    Answer<{ probes: ModProbe[]; gains: EngineModGain[] }>
  >({ ...blank });

  /** Pergunta e guarda, a menos que outra mais nova já tenha saído para o mesmo lugar. */
  function asker<Q extends EngineQuery, T>(
    target: Ref<Answer<T>>,
    read: (result: EngineResults[Q["op"]]) => T,
  ) {
    let last = 0;
    return {
      ask(source: EngineBuild, query: Q) {
        const id = ++last;
        target.value = { ...target.value, loading: true, error: null };
        askPobEngine(source, query)
          .then((answer) => {
            if (id !== last) {
              return;
            }

            target.value = answer.match(
              (result) => ({ data: read(result), loading: false, error: null }),
              (error) => ({ data: null, loading: false, error }),
            );
          })
          .catch((error: unknown) => {
            if (id !== last) {
              return;
            }

            target.value = {
              data: null,
              loading: false,
              error: {
                kind: "failed",
                detail: error instanceof Error ? error.message : undefined,
              },
            };
          });
      },
      clear() {
        last++;
        target.value = { ...blank };
      },
    };
  }

  const list = computed(() => sortSkills(skills.value.data?.skills ?? []));
  /** A habilidade escolhida continua escolhida quando a build muda, pelo nome. */
  const chosen = ref<string | null>(null);
  const skill = computed(
    () =>
      list.value.find((skill) => skill.name === chosen.value) ?? list.value[0],
  );
  /** O reforço que sai; 0 é "pôr a mais". `null` fica com o que menos rende. */
  const leaving = ref<number | null>(null);
  const slot = computed(() => {
    const current = skill.value;

    if (!current) {
      return 0;
    }

    const known = current.supports.some(
      (support) => support.slot === leaving.value,
    );
    return known || leaving.value === 0
      ? leaving.value!
      : (weakestSlot(current) ?? 0);
  });
  watch(
    () => skill.value?.name,
    () => (leaving.value = null),
  );

  const skillsAsker = asker<{ op: "skills" }, EngineSkills>(
    skills,
    (skills) => {
      if (!Array.isArray(skills?.skills)) {
        throw new Error("Invalid PoB skills response");
      }

      return {
        ...skills,
        skills: skills.skills.map((skill) => ({
          ...skill,
          name: gameSkillName(skill),
        })),
      };
    },
  );
  const optionsAsker = asker<
    Extract<EngineQuery, { op: "supports" }>,
    EngineOptions
  >(options, (options) => {
    if (!Array.isArray(options?.options)) {
      throw new Error("Invalid PoB supports response");
    }

    return options;
  });

  let probes: ModProbe[] = [];
  const modsAsker = asker<
    Extract<EngineQuery, { op: "mods" }>,
    { probes: ModProbe[]; gains: EngineModGain[] }
  >(mods, (gains) => {
    if (!Array.isArray(gains)) {
      throw new Error("Invalid PoB mods response");
    }

    return { probes, gains };
  });

  let measured: EngineBuild | null = null;
  watch(
    [build, active],
    ([source, enabled]) => {
      if (!source) {
        measured = null;
        skillsAsker.clear();
        return;
      }

      if (!enabled || source === measured) {
        return;
      }

      measured = source;
      skillsAsker.ask(source, { op: "skills" });
    },
    { immediate: true },
  );

  /** Tenta de novo depois de uma falha. */
  function retry() {
    if (build.value) {
      skillsAsker.ask(build.value, { op: "skills" });
    }
  }

  watch([skill, slot], ([current, out], [before]) => {
    if (!current || current.damage <= 0 || !build.value) {
      optionsAsker.clear();
      return;
    }

    if (current.name !== before?.name) {
      optionsAsker.clear();
    }

    optionsAsker.ask(build.value, {
      op: "supports",
      index: current.index,
      slot: out || undefined,
    });
  });
  watch([skill, tiers], ([current, data], [before]) => {
    const level = skills.value.data?.level;

    if (!current || !data || !level || !build.value) {
      modsAsker.clear();
      return;
    }

    if (current.name !== before?.name) {
      modsAsker.clear();
    }

    probes = modProbes(data, level);
    modsAsker.ask(build.value, {
      op: "mods",
      index: current.index,
      mods: probes.map((probe) => probe.lines),
    });
  });

  return {
    skills,
    options,
    mods,
    list,
    skill,
    slot,
    retry,
    choose: (name: string) => (chosen.value = name),
    leave: (out: number) => (leaving.value = out),
  };
}
