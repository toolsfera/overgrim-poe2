<script lang="ts">
import EndgameCastles from "./EndgameCastles.vue";
import { createToolWidget } from "./create-tool-widget";

export default createToolWidget(
  "ext-endgame-castles",
  "tools_new.castles.title",
  EndgameCastles,
);
</script>
