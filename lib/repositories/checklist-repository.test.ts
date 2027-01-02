import { afterEach, describe, expect, it, vi } from "vitest";
import { calendarEventsRepository } from "./calendar-events-repository";
import { checklistRepository } from "./checklist-repository";
import { tasksRepository } from "./tasks-repository";

vi.mock("../supabase-browser", () => ({
  apiFetch: (url: string, init?: RequestInit) => fetch(url, init),
}));

function dbItem(id: string, texto: string, hecho = false) {
  return { id, user_id: "u1", task_id: "t1", event_id: null, texto, hecho, orden: 0, created_at: "2027-01-01" };
}

function jsonResponse(body: unknown, status = 200): Response {
  return { ok: status < 300, status, json: async () => body } as Response;
}

/** API falsa: categorías vacías, tarea/evento creados con id fijo y checklist que devuelve lo recibido. */
function stubApi(options: { checklistFails?: boolean } = {}) {
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    const method = init?.method ?? "GET";
    const body = init?.body ? JSON.parse(init.body as string) : undefined;
    if (url.startsWith("/api/categories")) return jsonResponse([]);
    if (url.startsWith("/api/checklist-items")) {
      if (options.checklistFails) return jsonResponse({ error: "x" }, 500);
      if (method === "POST") return jsonResponse(body.items.map((t: string, i: number) => dbItem(`i${i}`, t)), 201);
      if (method === "PATCH") return jsonResponse(dbItem("i1", body.texto ?? "Valija", body.hecho ?? false));
      if (method === "DELETE") return jsonResponse(null, 204);
      return jsonResponse([dbItem("i1", "Valija", true), dbItem("i2", "Pasaporte")]);
    }
    if (url === "/api/tasks") {
      return jsonResponse({ id: "t1", titulo: body.titulo, prioridad: "media", estado: "pendiente", es_pago: false }, 201);
    }
    if (url === "/api/calendar-events") return jsonResponse({ id: "e1", ...body }, 201);
    throw new Error(`Llamada inesperada: ${method} ${url}`);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function checklistCalls(fetchMock: ReturnType<typeof stubApi>) {
  return fetchMock.mock.calls.filter(([url]) => url.startsWith("/api/checklist-items"));
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("checklistRepository", () => {
  it("listItems pide por el padre correcto y mapea texto/hecho", async () => {
    const fetchMock = stubApi();
    const items = await checklistRepository.listItems({ type: "event", id: "e1" });
    expect(fetchMock).toHaveBeenCalledWith("/api/checklist-items?event_id=e1", undefined);
    expect(items).toEqual([
      { id: "i1", text: "Valija", done: true },
      { id: "i2", text: "Pasaporte", done: false },
    ]);
  });

  it("addItems recorta, descarta vacíos y manda el campo del padre", async () => {
    const fetchMock = stubApi();
    const items = await checklistRepository.addItems({ type: "task", id: "t1" }, ["  Documentación ", "", "Dinero"]);
    const [, init] = checklistCalls(fetchMock)[0];
    expect(JSON.parse(init!.body as string)).toEqual({ task_id: "t1", items: ["Documentación", "Dinero"] });
    expect(items.map((i) => i.text)).toEqual(["Documentación", "Dinero"]);
  });

  it("addItems sin textos no llama a la API", async () => {
    const fetchMock = stubApi();
    expect(await checklistRepository.addItems({ type: "task", id: "t1" }, ["  "])).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("setDone manda solo `hecho`", async () => {
    const fetchMock = stubApi();
    await checklistRepository.setDone("i1", true);
    const [url, init] = checklistCalls(fetchMock)[0];
    expect(url).toBe("/api/checklist-items/i1");
    expect(JSON.parse(init!.body as string)).toEqual({ hecho: true });
  });
});

describe("crear con checklist", () => {
  it("createTask con ítems guarda la checklist de esa tarea", async () => {
    const fetchMock = stubApi();
    await tasksRepository.createTask({ title: "Ir al banco", priority: "medium", checklist: ["Documentación"] });
    const calls = checklistCalls(fetchMock);
    expect(calls).toHaveLength(1);
    expect(JSON.parse(calls[0][1]!.body as string)).toEqual({ task_id: "t1", items: ["Documentación"] });
    // `checklist` no viaja en el body de la tarea.
    const taskPost = fetchMock.mock.calls.find(([url]) => url === "/api/tasks")!;
    expect(JSON.parse(taskPost[1]!.body as string)).not.toHaveProperty("checklist");
  });

  it("createEvent con ítems guarda la checklist del evento; sin ítems no la toca", async () => {
    const fetchMock = stubApi();
    await calendarEventsRepository.createEvent({ title: "Vuelo a Madrid", date: "2027-02-01", checklist: ["Valija"] });
    expect(JSON.parse(checklistCalls(fetchMock)[0][1]!.body as string)).toEqual({ event_id: "e1", items: ["Valija"] });

    fetchMock.mockClear();
    await calendarEventsRepository.createEvent({ title: "Otro", date: "2027-02-02" });
    expect(checklistCalls(fetchMock)).toHaveLength(0);
  });

  it("si falla la checklist, la tarea igual se crea (no se duplica al reintentar)", async () => {
    stubApi({ checklistFails: true });
    vi.spyOn(console, "error").mockImplementation(() => {});
    const task = await tasksRepository.createTask({ title: "Ir al banco", priority: "medium", checklist: ["Dinero"] });
    expect(task.id).toBe("t1");
  });
});
