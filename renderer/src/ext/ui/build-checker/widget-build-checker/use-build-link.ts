import { computed, ref, watch, type Ref } from "vue";
import { saveConfig } from "../../../adapters/ee2/config";
import { offerUndo } from "../../toast/toast-store";
import { buildLinkUrl, type BuildCheckerWidget } from "../widget";

/** A referência web guardada para o guia (ou arquivo do PoB) escolhido. */
export function useBuildLink(
  props: { readonly config: BuildCheckerWidget },
  pastedXml: Ref<string | null>,
) {
  const linkKey = computed(() => {
    if (props.config.planFile) {
      return `guide:${props.config.planFile}`;
    }

    if (!pastedXml.value && props.config.pobFile) {
      return `pob:${props.config.pobFile}`;
    }

    return "manual";
  });
  const buildUrl = computed(() =>
    buildLinkUrl(props.config.buildLinks?.[linkKey.value] ?? ""),
  );
  const linkDraft = ref("");
  const editingLink = ref(false);
  const linkError = ref(false);
  watch(linkKey, () => (editingLink.value = false));

  function toggleBuildLink() {
    editingLink.value = !editingLink.value;
    linkDraft.value = buildUrl.value ?? "";
    linkError.value = false;
  }

  function saveBuildLink() {
    const url = buildLinkUrl(linkDraft.value);

    if (!url) {
      linkError.value = true;
      return;
    }

    props.config.buildLinks = {
      ...props.config.buildLinks,
      [linkKey.value]: url,
    };
    editingLink.value = false;
    saveConfig();
  }

  function removeBuildLink() {
    const before = props.config.buildLinks;
    const links = { ...before };
    Reflect.deleteProperty(links, linkKey.value);
    props.config.buildLinks = links;
    editingLink.value = false;
    saveConfig();
    offerUndo("link", () => {
      props.config.buildLinks = before;
      saveConfig();
    });
  }

  return {
    buildUrl,
    linkDraft,
    editingLink,
    linkError,
    toggleBuildLink,
    saveBuildLink,
    removeBuildLink,
  };
}
