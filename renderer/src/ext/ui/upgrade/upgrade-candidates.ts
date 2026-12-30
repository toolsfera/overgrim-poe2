import { offerUndo } from "../toast/toast-store";
import { computed } from "vue";
import { ItemRarity, type ParsedItem } from "@/parser";
import type { ItemModForFit } from "../../core/build-checker/build-fit";
import { itemSlot } from "../../adapters/ee2-item/item-slot";
import { itemModsForFit } from "../../adapters/ee2-item/build-fit-input";
import { useToolStorage } from "../../adapters/host/tool-storage";
import { diagnosisItemOf } from "../../adapters/ee2-item/diagnosis-input";
import type { DiagnosisItem } from "../../core/crafting/item-diagnosis";
import type { ModTierData } from "../../core/crafting/mod-tiers";

export const MAX_CANDIDATES = 12;

export interface UpgradeCandidate {
  id: string;
  name: string;
  base?: string;
  category: string;
  level: number | null;
  requires: number | null;
  mods: ItemModForFit[];
  armour?: number;
  evasion?: number;
  energyShield?: number;
  weaponDps?: number;
  /** Dados para o diagnóstico da Oficina (raridade, lado e tier de cada mod). */
  diagnosis?: DiagnosisItem;
  /** Texto copiado do item, para simular runas/encaixes direto na Oficina. */
  rawText?: string;
}

function isMod(value: unknown): value is ItemModForFit {
  if (!value || typeof value !== "object") {
    return false;
  }

  const mod = value as Partial<ItemModForFit>;
  return (
    typeof mod.label === "string" &&
    Array.isArray(mod.refs) &&
    mod.refs.every((ref) => typeof ref === "string")
  );
}

function isDiagnosis(value: unknown): value is DiagnosisItem {
  if (!value || typeof value !== "object") {
    return false;
  }

  const item = value as Partial<DiagnosisItem>;
  return (
    typeof item.rarity === "string" &&
    Array.isArray(item.mods) &&
    item.mods.every(
      (mod) =>
        mod &&
        typeof mod.label === "string" &&
        Array.isArray(mod.refs) &&
        typeof mod.fractured === "boolean",
    )
  );
}

function isCandidate(value: unknown): value is UpgradeCandidate {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Partial<UpgradeCandidate>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.name === "string" &&
    typeof candidate.category === "string" &&
    Array.isArray(candidate.mods) &&
    candidate.mods.every(isMod) &&
    (candidate.diagnosis === undefined || isDiagnosis(candidate.diagnosis)) &&
    (candidate.rawText === undefined || typeof candidate.rawText === "string")
  );
}

const candidates = useToolStorage<UpgradeCandidate[]>("upgrade-candidates", []);
export const upgradeCandidates = computed(() =>
  Array.isArray(candidates.value)
    ? candidates.value.filter(isCandidate).slice(0, MAX_CANDIDATES)
    : [],
);

/** Candidato escolhido na Oficina (o último fixado, até o jogador trocar). */
export const selectedCandidateId = useToolStorage("workshop-selected", "");

export function makeUpgradeCandidate(
  item: ParsedItem,
  tiers?: ModTierData,
): UpgradeCandidate | null {
  if (item.isUnidentified || !item.category || !itemSlot(item)) {
    return null;
  }

  const mods = itemModsForFit(item)
    .filter((mod) => mod.label)
    .slice(0, 24);

  for (const mod of item.unknownModifiers.slice(0, 24 - mods.length)) {
    if (mod.text) {
      mods.push({ label: mod.text, refs: [] });
    }
  }

  const damage =
    (item.weaponPHYSICAL ?? 0) +
    (item.weaponELEMENTAL ?? 0) +
    (item.weaponCHAOS ?? 0);
  const name =
    item.rarity === ItemRarity.Rare &&
    "name" in item &&
    typeof item.name === "string"
      ? item.name
      : item.info.name;
  const candidate = {
    name,
    base: name !== item.info.name ? item.info.name : undefined,
    category: item.category,
    level: item.itemLevel ?? null,
    requires: item.requires?.level ?? null,
    mods,
    armour: item.armourAR,
    evasion: item.armourEV,
    energyShield: item.armourES,
    weaponDps:
      item.weaponAS && damage ? Math.round(item.weaponAS * damage) : undefined,
  };
  return {
    ...candidate,
    id: JSON.stringify(candidate),
    diagnosis: diagnosisItemOf(item, tiers),
    rawText: item.rawText,
  };
}

export function pinUpgradeCandidate(candidate: UpgradeCandidate) {
  selectedCandidateId.value = candidate.id;
  candidates.value = [
    candidate,
    ...upgradeCandidates.value.filter(({ id }) => id !== candidate.id),
  ].slice(0, MAX_CANDIDATES);
}

/**
 * Troca o diagnóstico guardado pelo de agora, no mesmo lugar da lista: um item
 * fixado antes de uma melhoria do diagnóstico ganha os passos novos no próximo Ctrl+D.
 */
export function refreshUpgradeCandidate(candidate: UpgradeCandidate) {
  const list = upgradeCandidates.value;
  const index = list.findIndex(({ id }) => id === candidate.id);

  if (index < 0) {
    return;
  }

  if (JSON.stringify(list[index]) === JSON.stringify(candidate)) {
    return;
  }

  candidates.value = list.map((entry, i) => (i === index ? candidate : entry));
}

export function removeUpgradeCandidate(id: string) {
  const before = candidates.value;
  candidates.value = upgradeCandidates.value.filter(
    (candidate) => candidate.id !== id,
  );
  offerUndo("item", () => (candidates.value = before));
}

export function clearUpgradeCandidates() {
  candidates.value = [];
}
