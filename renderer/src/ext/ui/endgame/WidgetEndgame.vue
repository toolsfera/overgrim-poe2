<script lang="ts">
import { createToolWidget } from "../tools/create-tool-widget";
import EndgamePanel from "./EndgamePanel.vue";

export default createToolWidget("ext-endgame", "endgame.title", EndgamePanel);
</script>
