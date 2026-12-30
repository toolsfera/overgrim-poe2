import { computed, ref, type Ref } from "vue";
import type {
  CurrentCharacter,
  CurrentCharacterResponse,
} from "@ipc/ext/current-character";
import { fetchCurrentCharacter } from "../../../adapters/host/build-files-client";
import type { BuildAnalysis } from "../../../core/build-checker/analyze-build";
import { compareWithLive } from "../../../core/build-checker/live-match";
import { useExtI18n } from "../../i18n";
import { campaignLive } from "../../reference/campaign-live";

/** O personagem em jogo e o quanto a build analisada se afastou dele. */
export function useLiveCharacter(analysis: Ref<BuildAnalysis | null>) {
  const { t } = useExtI18n();

  // Personagem em jogo: a subida de nível desta sessão, ou a última do log ao abrir.
  const liveFetched = ref<CurrentCharacterResponse | null>(null);

  async function refreshLive() {
    const res = await fetchCurrentCharacter();
    liveFetched.value = res.isOk()
      ? res.value
      : { ok: false, error: "read-failed" };
  }

  const liveChar = computed((): CurrentCharacter | null => {
    if (campaignLive.charLevel > 0) {
      return {
        name: campaignLive.charName,
        className: campaignLive.charClass,
        level: campaignLive.charLevel,
      };
    }

    const res = liveFetched.value;
    return res?.ok && res.enabled ? res.character : null;
  });
  const liveError = computed(() => {
    const res = liveFetched.value;
    return res && !res.ok ? res.error : null;
  });
  const mismatchText = computed(() => {
    if (!analysis.value) {
      return "";
    }

    const match = compareWithLive(analysis.value.character, liveChar.value);

    if (!match) {
      return "";
    }

    return match.kind === "other-class"
      ? t("build_checker.live.other_class", {
          buildClass: match.buildClass,
          buildLevel: match.buildLevel,
          ...match.live,
        })
      : t("build_checker.live.level_gap", {
          buildLevel: match.buildLevel,
          ...match.live,
        });
  });
  const who = computed(() => {
    const character = analysis.value?.character;
    return {
      cls: character?.ascendancy ?? character?.className ?? "?",
      level: character?.level ?? 0,
    };
  });
  /** O nível no jogo, quando já passou do da build importada (o aviso grande só vem depois). */
  const liveNote = computed(() => {
    const level = liveChar.value?.level;
    return level && level !== who.value.level && !mismatchText.value
      ? t("build_checker.live.now_at", { level })
      : "";
  });

  return { refreshLive, liveChar, liveError, mismatchText, who, liveNote };
}
