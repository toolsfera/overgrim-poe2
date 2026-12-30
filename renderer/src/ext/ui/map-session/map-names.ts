import { shallowRef } from "vue";
import { loadMapNames } from "../../adapters/ext-data/load-crafting-data";
import { mapIdLabel, type MapNames } from "../../core/reference/map-names";
import { gameName } from "../game-names";

const names = shallowRef<MapNames>(new Map());

/** Nome do mapa no idioma do jogo; sem a tabela, o id do log legível. */
export function useMapNames() {
  loadMapNames()
    .then((result) => {
      if (result.isOk()) {
        names.value = result.value;
      }
    })
    .catch(() => undefined);
  return (area: string) => {
    const known = names.value.get(area);
    return known ? gameName(known) : mapIdLabel(area);
  };
}
