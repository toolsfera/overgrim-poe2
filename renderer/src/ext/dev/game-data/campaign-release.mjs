// Áreas e recompensas verificadas na campanha 1.0. O Refúgio faz parte do
// endgame nos dados do jogo, mas a última recompensa da campanha é entregue lá.
const refuge = {
  id: "G_Endgame_Town",
  name: "The Ziggurat Refuge",
  act: 6,
  level: 65,
  town: true,
  waypoint: true,
};

export const campaignSources = [
  "https://guidesofexile.com/poe2/kampagne",
  "https://pathofexile2guide.com/campaign-walkthrough/",
  "https://poe2db.tw/The_Edge_of_Oblivion",
];

const twoPoints = (area, quest) => ({
  area,
  quest,
  stats: ["+2 Weapon Set Passive Skill Points"],
  points: 2,
});

const releaseRewards = [
  {
    area: "G5_3_1",
    quest: "Restoring the Supply",
    stats: ["5% increased maximum Life"],
  },
  twoPoints("G5_6", "Dear Veronica"),
  { area: "G5_8_2", quest: "Gemcrust Skull", stats: ["+40 to Spirit"] },
  twoPoints("G5_4", "Pleasure and Pain"),
  twoPoints("G6_5", "Oriana, the Fractured"),
  twoPoints(refuge.id, "The Edge of Oblivion"),
];

const normalStat = (stat) => stat.trim().toLowerCase().replace(/^\+/, "");

export function campaignReleaseAreas(areas) {
  const playable = areas.filter(
    (area) => !/^\[DNT(?:[-\s\]])/i.test(area.name) && area.id !== refuge.id,
  );
  if (playable.some((area) => area.id === "G6_6_2")) playable.push(refuge);
  return playable;
}

export function completeCampaignRelease(areas, rewards) {
  const playable = campaignReleaseAreas(areas);
  const byId = new Set(playable.map((area) => area.id));
  const available = rewards.filter((reward) => byId.has(reward.area));
  for (const reward of releaseRewards) {
    if (!byId.has(reward.area)) continue;
    const stat = reward.stats[0];
    const alreadyIncluded = available.some(
      (entry) =>
        entry.area === reward.area &&
        (entry.quest === reward.quest ||
          entry.stats?.some((value) => normalStat(value) === normalStat(stat))),
    );
    if (!alreadyIncluded) available.push(reward);
  }
  return { areas: playable, rewards: available };
}
