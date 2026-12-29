import { describe, expect, it } from "vitest";
import { eventsToCalendarItems } from "../calendario/calendar-items";
import type { CalendarEventEntry } from "../types";
import { readLocationFields } from "./location";
import { eventToMapPoint, groupMapPoints, NO_CATEGORY, toMapPoints } from "./map-items";
import type { Category } from "@/types/category";

const TODAY = "2026-12-29";
const LOCATION = { label: "Buenos Aires", lat: -34.6, lng: -58.4 };

function category(id: string, nombre: string, color: string): Category {
  return { id, user_id: "u1", nombre, tipo: "gasto", icono: null, color, savings_goal_id: null, group_id: null, created_at: "2026-01-01" };
}

describe("dónde aparece un evento según fecha y ubicación", () => {
  const base = { id: "e1", title: "Entrevista" };
  const cases: [string, CalendarEventEntry, boolean, boolean][] = [
    ["fecha y ubicación: en ambos", { ...base, date: "2026-12-30", location: LOCATION }, true, true],
    ["solo fecha: calendario", { ...base, date: "2026-12-30" }, true, false],
    ["solo ubicación: mapa", { ...base, location: LOCATION }, false, true],
    ["ninguna: en ningún lado", base, false, false],
  ];
  it.each(cases)("%s", (_name, event, inCalendar, inMap) => {
    expect(eventsToCalendarItems([event], TODAY)).toHaveLength(inCalendar ? 1 : 0);
    expect(eventToMapPoint(event, TODAY) !== null).toBe(inMap);
  });
});

describe("toMapPoints", () => {
  it("no mezcla ids de tareas y eventos, y resuelve qué está completado", () => {
    const row = { id: "1", titulo: "X", latitud: 1, longitud: 2, category_id: null };
    const points = toMapPoints(
      { tasks: [{ ...row, fecha: "2020-01-01", estado: "pendiente" }], events: [{ ...row, fecha: "2020-01-01" }, { ...row, id: "2", fecha: null }] },
      TODAY,
    );
    expect(points.map((p) => [p.key, p.done])).toEqual([["task:1", false], ["event:1", true], ["event:2", false]]);
  });
});

describe("groupMapPoints", () => {
  const point = (id: string, categoryId?: string, done = false) => ({ key: `task:${id}`, id, kind: "task" as const, title: id, lat: 0, lng: 0, categoryId, done });

  it("agrupa por categoría con su color y deja 'Sin categoría' al final", () => {
    const groups = groupMapPoints(
      [point("sin"), point("b", "c1"), point("hecho", "c1", true), point("a", "c1"), point("huerfano", "borrada")],
      [category("c1", "Trabajo", "#a04a2c"), category("c2", "Vacía", "#000000")],
    );
    expect(groups.map((g) => g.key)).toEqual(["c1", NO_CATEGORY]);
    expect(groups[0].color).toBe("#a04a2c");
    expect(groups[0].points.map((p) => p.id)).toEqual(["a", "b", "hecho"]);
    expect(groups[1].points.map((p) => p.id)).toEqual(["huerfano", "sin"]);
  });
});

describe("readLocationFields", () => {
  it("un PATCH que no habla de ubicación no la toca", () => {
    expect(readLocationFields({ estado: "hecho" })).toEqual({ fields: {} });
  });
  it("null quita la ubicación completa", () => {
    expect(readLocationFields({ ubicacion: "algo", latitud: null, longitud: null })).toEqual({ fields: { ubicacion: null, latitud: null, longitud: null } });
  });
  it.each([{ latitud: 1 }, { latitud: 91, longitud: 0 }, { latitud: "1", longitud: "2" }, { latitud: 0, longitud: 181 }])("rechaza %o", (body) => {
    expect(readLocationFields(body)).toHaveProperty("error");
  });
  it("acepta el cero como coordenada", () => {
    expect(readLocationFields({ latitud: 0, longitud: 0 })).toEqual({ fields: { ubicacion: null, latitud: 0, longitud: 0 } });
  });
});
