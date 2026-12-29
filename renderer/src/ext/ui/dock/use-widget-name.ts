import { useI18n } from "vue-i18n";
import { registry } from "../../adapters/ee2/widget-registry";
import type { Widget } from "../../adapters/ee2/overlay";
import { isDefaultTitle } from "./widget-icons";

/** O nome que a pessoa deu à janela ou, sem ele, o do tipo dela. */
export function useWidgetName(): (type: string, widget?: Widget) => string {
  const { t } = useI18n();
  return (type, widget) => {
    const spec = registry.widgets.find((entry) => entry.widget.type === type);
    const typeName = t(spec?.widget.trNameKey ?? type);
    const own = widget?.wmTitle.replace(/^\{icon=[^}]+\}\s*/, "");
    return own && !isDefaultTitle(type, own) ? own : typeName;
  };
}
