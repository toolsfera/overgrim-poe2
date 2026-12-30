import { computed, type Ref } from "vue";
import { uniquesOfBuild } from "../../adapters/ee2-data/build-filter";
import { useToolStorage } from "../../adapters/host/tool-storage";
import { LOOKUP_KINDS } from "../../core/lookup/lookup";
import { selectedBuild } from "../build-checker/selected-build";
import { widgetImage } from "../dock/widget-icons";
import { useExtI18n } from "../i18n";
import { GUIDE_WIDGET } from "./open-in-guide";
import type { LookupRow } from "./use-lookup-index";

const MAX_RECENT = 8;
const MAX_FROM_BUILD = 12;

/** O que a busca mostra antes de digitar: os recentes, o que a build usa e os guias. */
export function useLookupHome(rows: Readonly<Ref<LookupRow[]>>) {
  const { t } = useExtI18n();
  const byKey = computed(
    () => new Map(rows.value.map((row) => [`${row.kind}:${row.id}`, row])),
  );
  const pick = (keys: readonly string[]) =>
    keys.flatMap((key) => byKey.value.get(key) ?? []);

  const recentKeys = useToolStorage<string[]>("lookup-recent", []);
  /** O arquivo do perfil pode ter vindo estragado ou de outra versão. */
  const savedKeys = (): string[] =>
    Array.isArray(recentKeys.value) ? recentKeys.value : [];
  const recent = computed(() => pick(savedKeys()));
  const fromBuild = computed(() => {
    const build = selectedBuild.value;

    if (!build) {
      return [];
    }

    const skills = build.character.skills
      .filter((group) => group.enabled)
      .flatMap((group) => group.gems.find((gem) => !gem.isSupport) ?? []);
    return pick([
      ...new Set([
        ...uniquesOfBuild(build).map((name) => `unique:${name}`),
        ...skills.map((gem) => `gem:${gem.name.split(": ")[0]}`),
      ]),
    ]).slice(0, MAX_FROM_BUILD);
  });
  const guides = computed(() =>
    LOOKUP_KINDS.map((id) => ({
      widget: GUIDE_WIDGET[id],
      label: t(`lookup.kinds_plural.${id}`),
      image: widgetImage(GUIDE_WIDGET[id]),
      // A arte da faixa de cada guia tem o nome do tipo da janela.
      art: GUIDE_WIDGET[id].replace("ext-", ""),
      count: rows.value.filter((row) => row.kind === id).length,
    })),
  );

  /** Põe o que acabou de ser aberto na frente dos recentes. */
  function remember(row: LookupRow) {
    const key = `${row.kind}:${row.id}`;
    recentKeys.value = [
      key,
      ...savedKeys().filter((other) => other !== key),
    ].slice(0, MAX_RECENT);
  }

  return { recent, fromBuild, guides, remember };
}

export type LookupGuide = ReturnType<
  typeof useLookupHome
>["guides"]["value"][number];
