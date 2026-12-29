import type { StyleSpecification } from "maplibre-gl";

const LAND = "#4a4b4d";
const LAND_SOFT = "#525355";
const GREEN = "#4b554b";
const WATER = "#2f3b47";
const BUILDING = "#5a5b5e";
const ROAD_MINOR = "#6d6e72";
const ROAD_MAJOR = "#86878b";
const ROAD_CASING = "#3a3b3d";
const RAIL = "#7a7b7f";
const BORDER = "#a5a6aa";
const LABEL = "#f1f1f1";
const LABEL_SOFT = "#dcdcdc";
const LABEL_HALO = "#2b2c2e";

type Paint = Record<string, string>;

const label = (color: string): Paint => ({ "text-color": color, "text-halo-color": LABEL_HALO });

/** Capas del estilo "dark" de OpenFreeMap → colores propios. */
const PALETTE: [layers: string[], paint: Paint][] = [
  [["background"], { "background-color": LAND }],
  [["water"], { "fill-color": WATER }],
  [["waterway"], { "line-color": WATER }],
  [["landcover_ice_shelf", "landcover_glacier", "landuse_residential"], { "fill-color": LAND_SOFT }],
  [["landcover_wood", "landuse_park"], { "fill-color": GREEN }],
  [["building"], { "fill-color": BUILDING, "fill-outline-color": ROAD_MINOR }],
  [["road_area_pier"], { "fill-color": LAND }],
  [["road_pier"], { "line-color": LAND }],
  [["aeroway-area"], { "fill-color": LAND_SOFT }],
  [["aeroway-taxiway", "aeroway-runway", "highway_path", "highway_minor"], { "line-color": ROAD_MINOR }],
  [["highway_major_inner", "highway_major_subtle", "highway_motorway_inner", "highway_motorway_subtle"], { "line-color": ROAD_MAJOR }],
  [["aeroway-runway-casing", "highway_major_casing", "highway_motorway_casing"], { "line-color": ROAD_CASING }],
  [["railway_transit", "railway_minor", "railway"], { "line-color": RAIL }],
  [["railway_transit_dashline", "railway_minor_dashline", "railway_dashline"], { "line-color": LAND }],
  [["boundary_state", "boundary_country_z0-4", "boundary_country_z5-"], { "line-color": BORDER }],
  [["water_name", "highway_name_other", "highway_name_motorway"], label(LABEL_SOFT)],
  [
    [
      "place_other",
      "place_suburb",
      "place_village",
      "place_town",
      "place_city",
      "place_city_large",
      "place_state",
      "place_country_other",
      "place_country_minor",
      "place_country_major",
    ],
    label(LABEL),
  ],
];

const PAINT_BY_LAYER = new Map(PALETTE.flatMap(([layers, paint]) => layers.map((id) => [id, paint] as const)));

/**
 * El estilo oscuro de OpenFreeMap es casi negro y no se distinguen calles ni nombres: lo aclara a grises.
 * Va como `transformStyle` del mapa, así se aplica antes de dibujar (también al cambiar de tema) y no parpadea.
 * Si OpenFreeMap renombra una capa, esa queda con su color original. El tema claro no se toca.
 */
export function transformMapStyle(_previous: StyleSpecification | undefined, next: StyleSpecification): StyleSpecification {
  if (document.documentElement.dataset.theme !== "dark") return next;
  return {
    ...next,
    layers: next.layers.map((layer) => {
      const colors = PAINT_BY_LAYER.get(layer.id);
      if (!colors) return layer;
      const paint: Record<string, unknown> = { ...layer.paint, ...colors };
      // La trama de los bosques es casi negra y taparía el color.
      delete paint["fill-pattern"];
      return { ...layer, paint } as typeof layer;
    }),
  };
}
