<script lang="ts">
import CurrencyExchange from "./CurrencyExchange.vue";
import { createToolWidget } from "./create-tool-widget";

export default createToolWidget(
  "ext-currency-exchange",
  "tools_new.exchange.title",
  CurrencyExchange,
);
</script>
