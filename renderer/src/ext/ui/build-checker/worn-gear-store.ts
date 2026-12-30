import { parseClipboard, type ParsedItem } from "@/parser";
import { wornPiece } from "../../adapters/ee2-item/worn-item";
import { isSimpleCopy } from "../../adapters/ee2-item/snapshot-input";
import { useToolStorage } from "../../adapters/host/tool-storage";
import { placeWorn, type WornItem } from "../../core/build-checker/worn-gear";
import type { EquipmentSlot } from "../../core/build-checker/types";
import { offerUndo, showToast } from "../toast/toast-store";
import { selectedBuild, selectedBuildKey } from "./selected-build";
import { defineExtStore } from "../stores/define-ext-store";

/** Peças trocadas de cada build (arquivo do PoB, link ou código colado). */
const stored = useToolStorage<Record<string, WornItem[]>>("worn-gear", {});
defineExtStore("worn-gear", {
  scope: "build",
  state: () => ({}),
  stored: ["worn-gear"],
});

function isWorn(value: unknown): value is WornItem {
  const partial = value as Partial<WornItem> | null;
  return (
    typeof partial?.item?.slot === "string" &&
    typeof partial.pob === "string" &&
    typeof partial.at === "number"
  );
}

export function wornGearOf(key: string): WornItem[] {
  const list: unknown = stored.value?.[key];
  return Array.isArray(list) ? list.filter(isWorn) : [];
}

function save(key: string, worn: WornItem[]) {
  const next = { ...stored.value, [key]: worn };

  if (!worn.length) {
    Reflect.deleteProperty(next, key);
  }

  stored.value = next;
}

export function undoWorn(key: string, slot: EquipmentSlot): void {
  const before = wornGearOf(key);
  save(
    key,
    before.filter((item) => item.item.slot !== slot),
  );
  offerUndo("worn", () => save(key, before));
}

const LIFE_MS = 5000;

type Translate = (key: string, ...args: unknown[]) => string;

/** Põe a peça na build carregada; `slot` quando já se sabe em qual lugar ela está. */
export function wearItem(
  item: ParsedItem,
  t: Translate,
  slot?: EquipmentSlot,
): void {
  const build = selectedBuild.value;
  const key = selectedBuildKey.value;
  const warn = (message: string) =>
    showToast({ severity: "warn", summary: t(message), life: LIFE_MS });

  if (!build || !key) {
    warn("build_checker.worn.no_build");
    return;
  }

  const piece = wornPiece(item, build.character);

  if (!piece) {
    warn("build_checker.worn.not_gear");
    return;
  }

  const { worn, placed } = placeWorn(
    wornGearOf(key),
    build.pobItems,
    slot ? [slot] : piece.slots,
    {
      item: piece.item,
      label: piece.label,
      clearsOffhand: piece.clearsOffhand || undefined,
      at: Date.now(),
    },
  );
  save(key, worn);
  showToast({
    summary: t("build_checker.worn.done", [
      t(`build_checker.slot.${placed.item.slot}`),
      piece.label,
    ]),
    detail:
      !slot && piece.slots.length > 1
        ? t("build_checker.worn.again")
        : undefined,
    life: LIFE_MS,
  });
}

/** "Estou usando esta peça": o item copiado pelo atalho entra na build carregada. */
export function captureWornItem(text: string, t: Translate): void {
  const item = isSimpleCopy(text)
    ? undefined
    : parseClipboard(text).unwrapOr(undefined);

  if (item) {
    return wearItem(item, t);
  }

  showToast({
    severity: "warn",
    summary: t(
      isSimpleCopy(text)
        ? "craft_log.simple_copy"
        : "build_checker.worn.not_gear",
    ),
    life: LIFE_MS,
  });
}
