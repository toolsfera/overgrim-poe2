import type { CampaignArea, CampaignData } from "./areas";
import type { CampaignStatus, PendingReward } from "./campaign-progress";

type RouteNote = "redVale" | "cemetery" | "islands" | "dreams" | "refuge";

interface CampaignStop {
  area: CampaignArea;
  reason: "route" | "reward" | "objective";
  note?: RouteNote;
  rewards: PendingReward[];
}

/**
 * Trechos da rota 1.0, conferidos nos guias citados em campaign-release.mjs.
 * Separar os trechos evita fazer a ordem de nível passar por uma conexão do
 * jogo.
 */
const routeSections = [
  ["G1_1", "G1_town", "G1_2", "G1_4", "G1_6", "G1_7"],
  ["G1_5", "G1_4"],
  ["G1_11", "G1_13_1", "G1_13_2", "G1_14", "G1_15", "G2_1", "G2_town"],
  ["G2_10_1", "G2_10_2"],
  ["G2_4_1", "G2_4_2", "G2_4_3"],
  ["G2_5_1", "G2_5_2"],
  ["G2_6", "G2_7"],
  ["G2_8", "G2_9_1", "G2_9_2", "G2_11", "G2_12", "G3_1", "G3_town"],
  [
    "G3_3",
    "G3_2_1",
    "G3_5",
    "G3_6_1",
    "G3_6_2",
    "G3_2_2",
    "G3_8",
    "G3_11",
    "G3_12",
    "G3_14",
    "G3_16",
    "G3_17",
    "G4_town",
  ],
  ["G4_3_1", "G4_3_2"],
  ["G4_5_1", "G4_5_2"],
  ["G4_8a", "G4_10", "G4_11_1a", "G4_11_2", "G5_1"],
  [
    "G5_1",
    "G5_town",
    "G5_2",
    "G5_3_1",
    "G5_5",
    "G5_7",
    "G5_8_1",
    "G5_9",
    "G5_10",
    "G5_11",
    "G5_12",
    "G5_13",
    "G5_14",
    "G5_15",
    "G5_16",
    "G6_town",
    "G6_1",
  ],
  ["G5_6", "G5_town"],
  ["G5_8_2", "G5_8_1"],
  ["G6_2", "G6_1"],
  ["G6_3", "G6_1"],
  ["G6_4", "G6_1"],
  ["G6_5", "G6_6_1", "G6_6_2", "G_Endgame_Town"],
];

const route = new Map<string, string>(
  routeSections.flatMap((section) =>
    section.slice(0, -1).map((area, index) => [area, section[index + 1]]),
  ),
);

const notes: Readonly<Record<string, RouteNote>> = {
  G1_4: "redVale",
  G1_7: "cemetery",
  G4_town: "islands",
  G6_1: "dreams",
  G6_6_2: "refuge",
};

export function nextCampaignStop(
  data: CampaignData,
  status: CampaignStatus,
): CampaignStop | undefined {
  const here = status.area;
  const note = notes[here.id];
  const next = route.get(here.id);
  const destination = next
    ? data.areas.find((area) => area.id === next)
    : undefined;

  if (destination) {
    return {
      area: destination,
      reason: "route",
      note,
      rewards: status.pending.filter(
        ({ area }) => area.id === here.id || area.id === destination.id,
      ),
    };
  }

  if (note) {
    return {
      area: here,
      reason: "objective",
      note,
      rewards: status.pending.filter(({ area }) => area.id === here.id),
    };
  }

  const reward =
    status.pending.find(({ area }) => area.id === here.id) ??
    status.pending.find((pending) => !pending.behind) ??
    status.pending[0];

  if (!reward) {
    return undefined;
  }

  return {
    area: reward.area,
    reason: "reward",
    rewards: status.pending.filter(({ area }) => area.id === reward.area.id),
  };
}
