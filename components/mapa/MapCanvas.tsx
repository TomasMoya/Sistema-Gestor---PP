"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";
import type { GeoJSONSource, Map as MapLibreMap } from "maplibre-gl";
import { currentMapStyle, DEFAULT_CENTER, DEFAULT_ZOOM, MAP_LOCALE, PLACE_ZOOM } from "@/lib/mapa/constants";
import { transformMapStyle } from "@/lib/mapa/dark-palette";
import { loadMapLibre } from "@/lib/mapa/maplibre";
import type { MapPoint } from "@/lib/mapa/map-items";

export interface CanvasPoint extends MapPoint {
  /** Color CSS; admite variables (`var(--…)`), que se resuelven según el tema. */
  color: string;
}

interface MapCanvasProps {
  points: CanvasPoint[];
  selectedKey?: string;
  /** Lugar a centrar; un objeto nuevo vuelve a centrar aunque sea el mismo punto. */
  focus: { lat: number; lng: number } | null;
  /** Cambia con el contexto (personal/grupo): cada uno se encuadra una vez, al llegar sus puntos. */
  scope: string;
  /** Recibe varios puntos si están uno encima del otro. */
  onSelect: (keys: string[]) => void;
}

const SOURCE = "points";
/** Por encima de este zoom los puntos ya no se agrupan. */
const CLUSTER_MAX_ZOOM = 13;

function resolveColor(color: string): string {
  const variable = /^var\((--[\w-]+)\)$/.exec(color)?.[1];
  return variable ? getComputedStyle(document.documentElement).getPropertyValue(variable).trim() : color;
}

function toGeoJson(points: CanvasPoint[]): GeoJSON.FeatureCollection {
  // Pocos colores distintos para muchos puntos: cada variable CSS se resuelve una sola vez.
  const resolved = new Map<string, string>();
  return {
    type: "FeatureCollection",
    features: points.map((point) => {
      let color = resolved.get(point.color);
      if (color === undefined) resolved.set(point.color, (color = resolveColor(point.color)));
      return {
        type: "Feature",
        properties: { key: point.key, color, done: point.done },
        geometry: { type: "Point", coordinates: [point.lng, point.lat] },
      };
    }),
  };
}

function addPointLayers(map: MapLibreMap, points: CanvasPoint[], selectedKey: string | undefined) {
  const surface = resolveColor("var(--surface-raised)");
  const ink = resolveColor("var(--ink)");

  map.addSource(SOURCE, { type: "geojson", data: toGeoJson(points), cluster: true, clusterMaxZoom: CLUSTER_MAX_ZOOM, clusterRadius: 44 });
  map.addLayer({
    id: "clusters",
    type: "circle",
    source: SOURCE,
    filter: ["has", "point_count"],
    paint: {
      "circle-color": surface,
      "circle-radius": ["step", ["get", "point_count"], 16, 25, 20, 100, 25, 1000, 31],
      "circle-stroke-width": 2,
      "circle-stroke-color": ink,
    },
  });
  map.addLayer({
    id: "cluster-count",
    type: "symbol",
    source: SOURCE,
    filter: ["has", "point_count"],
    layout: { "text-field": ["get", "point_count_abbreviated"], "text-font": ["Noto Sans Regular"], "text-size": 13, "text-allow-overlap": true },
    paint: { "text-color": ink },
  });
  map.addLayer({
    id: "points",
    type: "circle",
    source: SOURCE,
    filter: ["!", ["has", "point_count"]],
    paint: {
      "circle-color": ["get", "color"],
      "circle-radius": 9,
      "circle-opacity": ["case", ["get", "done"], 0.45, 1],
      "circle-stroke-width": 2,
      "circle-stroke-color": surface,
      "circle-stroke-opacity": ["case", ["get", "done"], 0.6, 1],
    },
  });
  map.addLayer({
    id: "selected",
    type: "circle",
    source: SOURCE,
    filter: ["==", ["get", "key"], selectedKey ?? ""],
    paint: { "circle-color": "transparent", "circle-radius": 14, "circle-stroke-width": 3, "circle-stroke-color": ink },
  });
}

/**
 * Mapa con los puntos dibujados por la placa de video (capa GeoJSON, no un elemento HTML por punto) y
 * agrupados de lejos: aguanta miles sin trabarse. La lista del panel es su equivalente por teclado.
 */
export function MapCanvas({ points, selectedKey, focus, scope, onSelect }: MapCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  // Lo último recibido, para los eventos de MapLibre (que se registran una sola vez).
  const latestRef = useRef({ points, selectedKey, onSelect });
  const fittedScopeRef = useRef<string | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    latestRef.current = { points, selectedKey, onSelect };
  });

  useEffect(() => {
    let cancelled = false;
    let themeObserver: MutationObserver | undefined;

    loadMapLibre()
      .then((maplibre) => {
        if (cancelled || !containerRef.current) return;
        const map = new maplibre.Map({
          container: containerRef.current,
          style: currentMapStyle(),
          transformStyle: transformMapStyle,
          center: DEFAULT_CENTER,
          zoom: DEFAULT_ZOOM,
          maxPitch: 0,
          dragRotate: false,
          locale: MAP_LOCALE,
        });
        map.touchZoomRotate.disableRotation();
        map.addControl(new maplibre.NavigationControl({ showCompass: false }));
        mapRef.current = map;

        // También se dispara al cambiar de tema: el estilo nuevo llega sin nuestras capas.
        map.on("style.load", () => {
          addPointLayers(map, latestRef.current.points, latestRef.current.selectedKey);
          setReady(true);
        });

        map.on("click", "clusters", async (event) => {
          const feature = event.features?.[0];
          if (!feature) return;
          const zoom = await map.getSource<GeoJSONSource>(SOURCE)!.getClusterExpansionZoom(feature.properties.cluster_id);
          map.easeTo({ center: (feature.geometry as GeoJSON.Point).coordinates as [number, number], zoom });
        });
        map.on("click", "points", (event) => {
          latestRef.current.onSelect([...new Set((event.features ?? []).map((feature) => feature.properties.key as string))]);
        });
        for (const layer of ["clusters", "points"]) {
          map.on("mouseenter", layer, () => (map.getCanvas().style.cursor = "pointer"));
          map.on("mouseleave", layer, () => (map.getCanvas().style.cursor = ""));
        }

        let style = currentMapStyle();
        themeObserver = new MutationObserver(() => {
          if (currentMapStyle() === style) return;
          style = currentMapStyle();
          setReady(false);
          map.setStyle(style, { diff: false });
        });
        themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
      })
      .catch(() => {
        // Sin conexión o sin WebGL: la lista del panel sigue sirviendo.
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      themeObserver?.disconnect();
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (ready) mapRef.current?.getSource<GeoJSONSource>(SOURCE)?.setData(toGeoJson(points));
  }, [ready, points]);

  useEffect(() => {
    if (ready) mapRef.current?.setFilter("selected", ["==", ["get", "key"], selectedKey ?? ""]);
  }, [ready, selectedKey]);

  // Encuadra todos los puntos la primera vez que hay datos; después respeta lo que mueva el usuario.
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || points.length === 0 || fittedScopeRef.current === scope) return;
    fittedScopeRef.current = scope;
    let [west, south, east, north] = [180, 90, -180, -90];
    for (const { lat, lng } of points) {
      west = Math.min(west, lng);
      east = Math.max(east, lng);
      south = Math.min(south, lat);
      north = Math.max(north, lat);
    }
    map.fitBounds([west, south, east, north], { padding: 48, maxZoom: PLACE_ZOOM, animate: false });
  }, [ready, points, scope]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focus) return;
    // Más cerca que el zoom de agrupación, así el punto se ve suelto.
    map.flyTo({ center: [focus.lng, focus.lat], zoom: Math.max(map.getZoom(), PLACE_ZOOM), duration: 900 });
  }, [focus]);

  if (failed) {
    return (
      <div className="gp-map gp-map--failed" role="status">
        No se pudo cargar el mapa. Revisá tu conexión; tus lugares siguen en la lista.
      </div>
    );
  }
  return <div ref={containerRef} className="gp-map" />;
}
