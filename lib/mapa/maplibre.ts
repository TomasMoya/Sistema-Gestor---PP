import type * as MapLibre from "maplibre-gl";

export type MapLibreModule = typeof MapLibre;

let modulePromise: Promise<MapLibreModule> | undefined;

/**
 * Descarga MapLibre (pesado: ~1 MB sin comprimir) la primera vez que se pide y reutiliza la misma
 * promesa después. Se llama al entrar a Mapa, al abrir el minimapa de un formulario, o antes, al
 * pasar por el botón "Mapa" de la navegación. Ninguna otra pantalla lo incluye en su bundle.
 */
export function loadMapLibre(): Promise<MapLibreModule> {
  modulePromise ??= import("maplibre-gl")
    .then((module) => {
      // Con un bundler, MapLibre no puede deducir dónde quedó su worker: se le pasa la URL del archivo emitido.
      module.setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);
      return module;
    })
    .catch((error) => {
      // Un fallo de red no debe dejar el mapa roto hasta recargar la página.
      modulePromise = undefined;
      throw error;
    });
  return modulePromise;
}
