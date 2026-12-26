<script lang="ts">
import { createToolWidget } from "../tools/create-tool-widget";
import StashGuidePanel from "./StashGuidePanel.vue";

export default createToolWidget(
  "ext-stash-guide",
  "stash_guide.title",
  StashGuidePanel,
);
</script>
