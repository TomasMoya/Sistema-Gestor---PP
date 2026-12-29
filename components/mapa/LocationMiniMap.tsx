"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";
import type { Map as MapLibreMap, Marker } from "maplibre-gl";
import { currentMapStyle, DEFAULT_CENTER, DEFAULT_ZOOM, MAP_LOCALE, PLACE_ZOOM } from "@/lib/mapa/constants";
import { transformMapStyle } from "@/lib/mapa/dark-palette";
import { loadMapLibre } from "@/lib/mapa/maplibre";

interface LocationMiniMapProps {
  point: { lat: number; lng: number } | null;
  onChange: (point: { lat: number; lng: number }) => void;
}

/** Mapa chico del formulario: tocar pone el punto, arrastrarlo lo corrige. */
export default function LocationMiniMap({ point, onChange }: LocationMiniMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const pointRef = useRef(point);
  const onChangeRef = useRef(onChange);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    pointRef.current = point;
    onChangeRef.current = onChange;
  });

  useEffect(() => {
    let cancelled = false;
    loadMapLibre()
      .then((maplibre) => {
        if (cancelled || !containerRef.current) return;
        const start = pointRef.current;
        const map = new maplibre.Map({
          container: containerRef.current,
          style: currentMapStyle(),
          transformStyle: transformMapStyle,
          center: start ? [start.lng, start.lat] : DEFAULT_CENTER,
          zoom: start ? PLACE_ZOOM : DEFAULT_ZOOM,
          locale: MAP_LOCALE,
          attributionControl: { compact: true },
        });
        map.addControl(new maplibre.NavigationControl({ showCompass: false }));
        mapRef.current = map;

        const color = getComputedStyle(document.documentElement).getPropertyValue("--primary").trim();
        const marker = new maplibre.Marker({ draggable: true, color });
        const report = () => {
          const { lat, lng } = marker.getLngLat().wrap();
          onChangeRef.current({ lat, lng });
        };
        marker.on("dragend", report);
        map.on("click", (event) => {
          marker.setLngLat(event.lngLat).addTo(map);
          report();
        });
        markerRef.current = marker;
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  const lat = point?.lat;
  const lng = point?.lng;
  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!ready || !map || !marker) return;
    if (lat === undefined || lng === undefined) {
      marker.remove();
      return;
    }
    marker.setLngLat([lng, lat]).addTo(map);
    // Al elegir un resultado de la búsqueda el punto queda fuera de la vista; al tocar o arrastrar, no.
    if (!map.getBounds().contains([lng, lat]) || map.getZoom() < 8) {
      map.jumpTo({ center: [lng, lat], zoom: Math.max(map.getZoom(), PLACE_ZOOM) });
    }
  }, [ready, lat, lng]);

  if (failed) return <p className="gp-field__hint">No se pudo cargar el mapa. Podés buscar la dirección igual.</p>;
  return <div ref={containerRef} className="gp-minimap" />;
}
