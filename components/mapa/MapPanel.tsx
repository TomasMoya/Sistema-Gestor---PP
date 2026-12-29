"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { IconButton } from "@/components/ui/IconButton";
import { cn } from "@/lib/cn";
import { formatShortDate } from "@/lib/format";
import type { MapGroup, MapPoint } from "@/lib/mapa/map-items";

const INITIAL_ROWS = 5;
const MORE_ROWS = 50;

interface MapPanelProps {
  groups: MapGroup[];
  hidden: Set<string>;
  selectedKey?: string;
  onToggleGroup: (key: string) => void;
  onFocusPoint: (point: MapPoint) => void;
  onOpenPoint: (point: MapPoint) => void;
}

/** Categorías que se prenden y apagan, con sus lugares. Es también la forma de recorrer el mapa con teclado o lector de pantalla. */
export function MapPanel({ groups, ...rest }: MapPanelProps) {
  return (
    <ul className="gp-maplayers" aria-label="Categorías del mapa">
      {groups.map((group) => (
        <MapLayer key={group.key} group={group} {...rest} />
      ))}
    </ul>
  );
}

function MapLayer({ group, hidden, selectedKey, onToggleGroup, onFocusPoint, onOpenPoint }: Omit<MapPanelProps, "groups"> & { group: MapGroup }) {
  // Se agregan filas por tandas: con cientos de lugares, dibujar la lista entera haría lento cada filtro.
  const [limit, setLimit] = useState(INITIAL_ROWS);
  const visible = !hidden.has(group.key);
  const remaining = group.points.length - limit;

  return (
    <li className="gp-card gp-maplayer">
      <label className="gp-maplayer__head">
        <input type="checkbox" checked={visible} onChange={() => onToggleGroup(group.key)} />
        <span className="gp-maplayer__dot" style={{ background: group.color }} aria-hidden="true" />
        <span className="gp-maplayer__name">{group.name}</span>
        <span className="gp-maplayer__count">{group.points.length}</span>
      </label>
      {visible && (
        <ul className="gp-maplayer__list" aria-label={`Lugares de ${group.name}`}>
          {group.points.slice(0, limit).map((point) => (
            <li key={point.key} className={cn("gp-mapplace", point.done && "is-done")} aria-current={point.key === selectedKey || undefined}>
              <button type="button" className="gp-mapplace__main" onClick={() => onFocusPoint(point)}>
                <Icon name={point.kind === "task" ? "task_alt" : "event"} />
                <span className="gp-mapplace__title">{point.title}</span>
                {point.date && <span className="gp-mapplace__date">{formatShortDate(point.date)}</span>}
              </button>
              <IconButton icon="info" ariaLabel={`Ver detalle: ${point.title}`} onClick={() => onOpenPoint(point)} />
            </li>
          ))}
          {remaining > 0 && (
            <li>
              <button type="button" className="gp-maplayer__more" onClick={() => setLimit((n) => n + MORE_ROWS)}>
                Ver más ({remaining})
              </button>
            </li>
          )}
        </ul>
      )}
    </li>
  );
}
