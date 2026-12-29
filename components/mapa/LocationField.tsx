"use client";

import dynamic from "next/dynamic";
import { useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { geocodeRepository, type GeocodeResult } from "@/lib/repositories/geocode-repository";
import type { LocationDraft } from "@/lib/mapa/location-draft";

// Fuera del bundle de los formularios: MapLibre y su CSS se bajan recién al abrir el minimapa.
const LocationMiniMap = dynamic(() => import("./LocationMiniMap"), {
  ssr: false,
  loading: () => <div className="gp-minimap gp-skeleton" />,
});

interface LocationFieldProps {
  draft: LocationDraft;
  onChange: (draft: LocationDraft) => void;
  /** Explica para qué sirve la ubicación en este formulario. */
  hint: string;
  /** Error que detecta el formulario al guardar. */
  error?: string;
}

type SearchState = { status: "idle" | "loading" | "error" } | { status: "done"; results: GeocodeResult[] };

/** Ubicación opcional: se busca por texto o se marca en el mapa, y el punto se puede corregir a mano. */
export function LocationField({ draft, onChange, hint, error }: LocationFieldProps) {
  const id = useId();
  const [search, setSearch] = useState<SearchState>({ status: "idle" });
  const [mapOpen, setMapOpen] = useState(draft.point !== null);

  const query = draft.label.trim();
  const canSearch = query.length >= 3 && search.status !== "loading";

  async function handleSearch() {
    if (!canSearch) return;
    setSearch({ status: "loading" });
    try {
      setSearch({ status: "done", results: await geocodeRepository.search(query) });
    } catch {
      setSearch({ status: "error" });
    }
  }

  function handlePick(result: GeocodeResult) {
    // Si no se encontró la altura, se conserva lo escrito: el nombre del resultado la perdería.
    onChange({ label: result.approximate ? query : result.label, point: { lat: result.lat, lng: result.lng } });
    setSearch({ status: "idle" });
    setMapOpen(true);
  }

  function handleClear() {
    onChange({ label: "", point: null });
    setSearch({ status: "idle" });
    setMapOpen(false);
  }

  return (
    <div className="gp-field gp-location">
      <label className="gp-field__label" htmlFor={id}>
        Ubicación (opcional)
      </label>
      <div className="gp-location__search">
        <input
          id={id}
          className="gp-field__control"
          value={draft.label}
          maxLength={200}
          autoComplete="off"
          placeholder="Dirección o lugar"
          aria-describedby={error ? `${id}-hint ${id}-error` : `${id}-hint`}
          aria-invalid={error ? true : undefined}
          onChange={(event) => onChange({ ...draft, label: event.target.value })}
          onKeyDown={(event) => {
            // Enter busca; sin esto enviaría el formulario entero.
            if (event.key !== "Enter") return;
            event.preventDefault();
            handleSearch();
          }}
        />
        <Button variant="tonal" icon="search" onClick={handleSearch} disabled={!canSearch} loading={search.status === "loading"}>
          Buscar
        </Button>
      </div>
      <p className="gp-field__hint" id={`${id}-hint`}>
        {hint}
      </p>

      <div aria-live="polite">
        {search.status === "error" && (
          <p className="gp-location__msg">No se pudo buscar. Probá de nuevo o marcá el punto en el mapa.</p>
        )}
        {search.status === "done" && search.results.length === 0 && (
          <p className="gp-location__msg">Sin resultados. Probá con calle, número y ciudad, o marcá el punto en el mapa.</p>
        )}
        {search.status === "done" && search.results.length > 0 && search.results.every((result) => result.approximate) && (
          <p className="gp-location__msg">
            No encontramos esa altura exacta. Elegí la calle y después arrastrá el punto hasta el lugar.
          </p>
        )}
        {search.status === "done" && search.results.length > 0 && (
          <ul className="gp-location__results" aria-label="Resultados de la búsqueda">
            {search.results.map((result) => (
              <li key={`${result.lat},${result.lng}`}>
                <button type="button" onClick={() => handlePick(result)}>
                  <b>{result.label}</b>
                  <span>{result.detail}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {error && (
        <p className="gp-location__msg gp-location__msg--error" id={`${id}-error`} role="alert">
          {error}
        </p>
      )}

      {mapOpen && (
        <>
          <LocationMiniMap point={draft.point} onChange={(point) => onChange({ ...draft, point })} />
          <p className="gp-field__hint">
            {draft.point ? "Arrastrá el punto o tocá el mapa para corregirlo. Cambiar el texto solo cambia el nombre." : "Tocá el mapa para marcar el punto."}
          </p>
        </>
      )}

      <div className="gp-actions">
        {!mapOpen && (
          <Button variant="text" icon="add_location_alt" onClick={() => setMapOpen(true)}>
            Marcar en el mapa
          </Button>
        )}
        {(draft.point || draft.label) && (
          <Button variant="text" icon="location_off" onClick={handleClear}>
            Quitar ubicación
          </Button>
        )}
      </div>
    </div>
  );
}
