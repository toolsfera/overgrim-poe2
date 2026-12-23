<script lang="ts">
import { createToolWidget } from "../tools/create-tool-widget";
import LeagueMechanicsPanel from "./LeagueMechanicsPanel.vue";

export default createToolWidget(
  "ext-league-mechanics",
  "league_mechanics.title",
  LeagueMechanicsPanel,
);
</script>
