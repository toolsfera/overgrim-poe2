import type { Yield } from "../../core/pricing/item-destination";

type Translate = (key: string, ...args: unknown[]) => string;

/** "Lascas Reais e 2 Sucatas do Armeiro": o que sobra de uma peça desfeita. */
export function yieldsText(yields: readonly Yield[], t: Translate): string {
  const one = (output: Yield): string => {
    switch (output.kind) {
      case "artificer-shard":
        return t("destination.yield.artificer", output.count);
      case "quality-currency":
        return t(
          `destination.yield.quality_${output.salvageClass}`,
          output.count,
        );
      case "transmutation-shard":
        return t("destination.yield.transmutation");
      case "regal-shard":
        return t("destination.yield.regal");
      case "chance-shard":
        return t("destination.yield.chance");
      case "gold":
        return t("destination.yield.gold");
    }
  };
  return yields.map(one).join(t("destination.and"));
}
