import { describe, expect, it, vi } from "vitest";
import { calendarEventsRepository } from "./calendar-events-repository";

vi.mock("../supabase-browser", () => ({
  apiFetch: (url: string, init?: RequestInit) => fetch(url, init),
}));

function stubApi() {
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    const body = url.startsWith("/api/categories")
      ? [{ id: "c1", nombre: "Trabajo", icono: null, color: "#a04a2c", savings_goal_id: null }]
      : { id: "e1", ...JSON.parse(init!.body as string) };
    return { ok: true, status: 200, json: async () => body } as Response;
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("calendarEventsRepository — mapeo DB ↔ UI", () => {
  it("un evento puede tener fecha, ubicación y categoría a la vez", async () => {
    stubApi();
    const input = { title: "Entrevista", date: "2026-12-30", category: "c1", location: { label: "Obelisco", lat: -34.6, lng: -58.38 } };
    const event = await calendarEventsRepository.createEvent(input);
    expect(event).toMatchObject({ title: "Entrevista", date: "2026-12-30", location: input.location });
    expect(event.category).toMatchObject({ id: "c1", name: "Trabajo", colorVar: "#a04a2c" });
  });

  it("sin fecha manda null y la deja indefinida al leer", async () => {
    const fetchMock = stubApi();
    const event = await calendarEventsRepository.createEvent({ title: "Mirador", location: { label: "", lat: 0, lng: 0 } });
    expect(event.date).toBeUndefined();
    expect(event.location).toEqual({ label: "", lat: 0, lng: 0 });
    const post = fetchMock.mock.calls.find(([, init]) => init?.method === "POST")!;
    expect(JSON.parse(post[1]!.body as string)).toMatchObject({ fecha: null, category_id: null, ubicacion: null });
  });
});
