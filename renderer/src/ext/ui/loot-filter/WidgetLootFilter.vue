<script lang="ts">
import { createToolWidget } from "../tools/create-tool-widget";
import LootFilterPanel from "./LootFilterPanel.vue";

export default createToolWidget(
  "ext-loot-filter",
  "loot_filter.title",
  LootFilterPanel,
);
</script>
