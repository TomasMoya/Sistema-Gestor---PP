import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CalendarioScreen } from "@/components/calendario/CalendarioScreen";
import { getToday, toISODate } from "@/lib/format";
import { calendarEventsRepository } from "@/lib/repositories/calendar-events-repository";
import type { CalendarEventEntry } from "@/lib/types";

const group = vi.hoisted(() => ({ id: null as string | null }));
vi.mock("@/components/groups/GroupProvider", () => ({ useGroupContext: () => ({ activeGroupId: group.id }) }));
vi.mock("@/lib/hooks/useBaseCurrency", () => ({ useBaseCurrency: () => ({ currency: "ARS" }) }));
vi.mock("@/lib/repositories/tasks-repository", () => ({ tasksRepository: { listTasks: async () => [] } }));
vi.mock("@/lib/repositories/finance-repository", () => ({ financeRepository: { listCalendarMovements: async () => [] } }));
vi.mock("@/lib/repositories/categories-repository", () => ({ categoriesRepository: { listCategories: async () => [] } }));
vi.mock("@/lib/repositories/calendar-events-repository", () => ({
  calendarEventsRepository: { listEvents: vi.fn(), deleteEvent: vi.fn(async () => {}) },
}));

const event = (title: string): CalendarEventEntry => ({ id: title, title, date: toISODate(getToday()) });

describe("CalendarioScreen — cargas superpuestas", () => {
  /** Una por cada carga pedida, en orden: el test decide cuándo responde cada una. */
  let responses: { resolve: (events: CalendarEventEntry[]) => void; reject: (error: Error) => void }[];

  beforeEach(() => {
    responses = [];
    group.id = null;
    vi.mocked(calendarEventsRepository.listEvents).mockImplementation(
      () => new Promise((resolve, reject) => responses.push({ resolve, reject })),
    );
  });

  /** Monta la pantalla y cambia de contexto antes de que responda la primera carga. */
  async function renderWithTwoLoads() {
    const view = render(<CalendarioScreen />);
    group.id = "grupo";
    view.rerender(<CalendarioScreen />);
    await waitFor(() => expect(responses).toHaveLength(2));
  }

  it("un evento borrado no reaparece cuando llega la respuesta de una carga anterior", async () => {
    await renderWithTwoLoads();
    await act(async () => responses[1].resolve([event("Entrevista")]));
    await userEvent.click(await screen.findByRole("button", { name: /Más opciones: Entrevista/ }));
    await userEvent.click(await screen.findByRole("menuitem", { name: /Eliminar/ }));
    expect(screen.queryAllByText("Entrevista")).toHaveLength(0);

    await act(async () => responses[0].resolve([event("Entrevista")]));
    expect(screen.queryAllByText("Entrevista")).toHaveLength(0);
  });

  it("al cambiar de grupo no muestra los eventos del contexto anterior", async () => {
    await renderWithTwoLoads();
    await act(async () => responses[0].resolve([event("Personal")]));
    expect(screen.queryAllByText("Personal")).toHaveLength(0);
    await act(async () => responses[1].resolve([event("Del grupo")]));
    expect(screen.queryAllByText("Del grupo").length).toBeGreaterThan(0);
  });

  it("el error de una carga anterior no tapa la lista ya cargada", async () => {
    await renderWithTwoLoads();
    await act(async () => responses[1].resolve([event("Entrevista")]));
    await act(async () => responses[0].reject(new Error("sin red")));
    expect(screen.queryAllByText("Entrevista").length).toBeGreaterThan(0);
  });
});
