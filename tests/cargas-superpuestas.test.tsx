import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { cloneElement, type ReactElement } from "react";
import { beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import { FinanzasScreen } from "@/components/finanzas/FinanzasScreen";
import { MovementsScreen } from "@/components/finanzas/MovementsScreen";
import { HoyScreen } from "@/components/hoy/HoyScreen";
import { GoalDetailScreen } from "@/components/metas/GoalDetailScreen";
import { MetasScreen } from "@/components/metas/MetasScreen";
import { TareasScreen } from "@/components/tareas/TareasScreen";
import { TaskDetailScreen } from "@/components/tareas/TaskDetailScreen";
import { getToday, toISODate } from "@/lib/format";
import { financeRepository } from "@/lib/repositories/finance-repository";
import { savingsGoalsRepository } from "@/lib/repositories/savings-goals-repository";
import { tasksRepository } from "@/lib/repositories/tasks-repository";
import type { FinanceData, Movement, SavingsGoal, Task } from "@/lib/types";

const env = vi.hoisted(() => ({ groupId: null as string | null, expanded: false }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), back: vi.fn() }) }));
vi.mock("@/components/groups/GroupProvider", () => ({ useGroupContext: () => ({ activeGroupId: env.groupId, activeGroup: null }) }));
vi.mock("@/lib/hooks", () => ({ useIsExpanded: () => env.expanded }));
vi.mock("@/lib/hooks/useBaseCurrency", () => ({ useBaseCurrency: () => ({ currency: "ARS", ready: true }) }));
vi.mock("@/lib/repositories/categories-repository", () => ({ categoriesRepository: { listCategories: async () => [] } }));
vi.mock("@/lib/repositories/calendar-events-repository", () => ({ calendarEventsRepository: { listEvents: async () => [] } }));
vi.mock("@/lib/repositories/tasks-repository", () => ({ tasksRepository: { listTasks: vi.fn(), getTask: vi.fn() } }));
vi.mock("@/lib/repositories/finance-repository", () => ({
  financeRepository: { getMonthData: vi.fn(), listMovements: vi.fn(), listMovementsForDate: async () => [] },
}));
vi.mock("@/lib/repositories/savings-goals-repository", () => ({
  savingsGoalsRepository: { listGoals: vi.fn(), getGoal: vi.fn(), createDeposit: vi.fn() },
}));

const TODAY = toISODate(getToday());
const task = (title: string): Task => ({ id: title, title, dueDate: TODAY, priority: "medium", done: false });
const movement = (note: string): Movement => ({ id: note, note, amount: 100, currency: "ARS", date: TODAY, showInCalendar: false });
const goal = (name: string): SavingsGoal => ({ id: name, name, icon: "savings", targetAmount: 1000, savedAmount: 100, currency: "ARS", deposits: [] });
const finance = (name: string): FinanceData => ({
  summary: { month: TODAY.slice(0, 7), income: 0, expenses: 100, budget: 0 },
  upcomingPayments: [],
  categories: [{ id: name, name, icon: "label", colorVar: "#112233", amount: 100 }],
});

interface Pending {
  args: unknown[];
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
}

/** Hace que cada llamada quede pendiente: el test decide cuándo y en qué orden responden. */
function hold(repositoryMethod: unknown): Pending[] {
  const calls: Pending[] = [];
  (repositoryMethod as Mock).mockImplementation((...args) => new Promise((resolve, reject) => calls.push({ args, resolve, reject })));
  return calls;
}

const isShown = (text: string) => screen.queryAllByText(text).length > 0;

beforeEach(() => {
  env.groupId = null;
  env.expanded = false;
  vi.mocked(tasksRepository.listTasks).mockResolvedValue([]);
  vi.mocked(financeRepository.getMonthData).mockResolvedValue(finance("Base"));
});

/** `first` y `second` son la misma pantalla antes y después de cambiar de mes o de registro; si no, cambia el grupo. */
const CASES: { name: string; method: () => unknown; data: (label: string) => unknown; first: ReactElement; second?: ReactElement }[] = [
  { name: "Hoy", method: () => tasksRepository.listTasks, data: (l) => [task(l)], first: <HoyScreen /> },
  { name: "Tareas", method: () => tasksRepository.listTasks, data: (l) => [task(l)], first: <TareasScreen /> },
  { name: "Finanzas", method: () => financeRepository.getMonthData, data: finance, first: <FinanzasScreen /> },
  {
    name: "Movimientos",
    method: () => financeRepository.listMovements,
    data: (l) => [movement(l)],
    first: <MovementsScreen month="2026-11" />,
    second: <MovementsScreen month="2026-12" />,
  },
  { name: "Metas", method: () => savingsGoalsRepository.listGoals, data: (l) => [goal(l)], first: <MetasScreen /> },
  { name: "Detalle de tarea", method: () => tasksRepository.getTask, data: task, first: <TaskDetailScreen id="a" />, second: <TaskDetailScreen id="b" /> },
  {
    name: "Detalle de meta",
    method: () => savingsGoalsRepository.getGoal,
    data: goal,
    first: <GoalDetailScreen id="a" />,
    second: <GoalDetailScreen id="b" />,
  },
];

describe.each(CASES)("$name — cargas superpuestas", ({ method, data, first, second }) => {
  async function renderWithTwoLoads() {
    const calls = hold(method());
    const view = render(<div key="pantalla">{first}</div>);
    await waitFor(() => expect(calls).toHaveLength(1));
    if (!second) env.groupId = "grupo";
    // Se clona porque React no vuelve a dibujar si recibe exactamente el mismo elemento.
    view.rerender(<div key="pantalla">{cloneElement(second ?? first)}</div>);
    await waitFor(() => expect(calls).toHaveLength(2));
    return calls;
  }

  it("la respuesta de una carga anterior no pisa a la más nueva", async () => {
    const calls = await renderWithTwoLoads();
    await act(async () => calls[1].resolve(data("Nuevo")));
    expect(isShown("Nuevo")).toBe(true);
    await act(async () => calls[0].resolve(data("Viejo")));
    expect(isShown("Nuevo")).toBe(true);
    expect(isShown("Viejo")).toBe(false);
  });

  it("el error de una carga anterior no tapa lo ya cargado", async () => {
    const calls = await renderWithTwoLoads();
    await act(async () => calls[1].resolve(data("Nuevo")));
    await act(async () => calls[0].reject(new Error("sin red")));
    expect(isShown("Nuevo")).toBe(true);
  });
});

it("Movimientos: al cambiar de grupo recarga y deja de mostrar los gastos del anterior", async () => {
  const calls = hold(financeRepository.listMovements);
  const view = render(<MovementsScreen month="2026-12" />);
  await waitFor(() => expect(calls).toHaveLength(1));
  await act(async () => calls[0].resolve([movement("Personal")]));
  expect(isShown("Personal")).toBe(true);

  env.groupId = "grupo";
  view.rerender(<MovementsScreen month="2026-12" />);
  await waitFor(() => expect(calls).toHaveLength(2));
  expect(isShown("Personal")).toBe(false);
  await act(async () => calls[1].resolve([movement("Del grupo")]));
  expect(isShown("Del grupo")).toBe(true);
});

it("Hoy: al cambiar de mes, el resumen no muestra el de un mes anterior", async () => {
  const calls = hold(financeRepository.getMonthData);
  render(<HoyScreen />);
  await waitFor(() => expect(calls).toHaveLength(1));
  await userEvent.click(screen.getByRole("button", { name: "Mes siguiente" }));
  await waitFor(() => expect(calls).toHaveLength(2));
  const month = (expenses: number) => ({ ...finance("x"), summary: { ...finance("x").summary, expenses } });
  await act(async () => calls[1].resolve(month(77700)));
  await act(async () => calls[0].resolve(month(55500)));
  const summary = screen.getByRole("region", { name: "Resumen del mes" }).textContent;
  expect(summary).toMatch(/777/);
  expect(summary).not.toMatch(/555/);
});

describe("Metas en escritorio — panel de detalle", () => {
  async function selectSecondGoal() {
    env.expanded = true;
    vi.mocked(savingsGoalsRepository.listGoals).mockResolvedValue([goal("Auto"), goal("Viaje")]);
    const calls = hold(savingsGoalsRepository.getGoal);
    render(<MetasScreen />);
    await waitFor(() => expect(calls).toHaveLength(1));
    return calls;
  }
  const panel = () => within(screen.getByRole("complementary", { name: "Detalle de la meta" }));
  const choose = (name: string) => userEvent.click(within(screen.getByRole("list", { name: "Tus metas" })).getByText(name));

  it("al elegir otra meta, el panel y el depósito son de esa aunque su detalle no haya llegado", async () => {
    const calls = await selectSecondGoal();
    await act(async () => calls[0].resolve(goal("Auto")));
    await choose("Viaje");
    expect(panel().queryAllByText("Auto")).toHaveLength(0);
    expect(panel().queryAllByText("Viaje").length).toBeGreaterThan(0);

    vi.mocked(savingsGoalsRepository.createDeposit).mockResolvedValue({ goal: goal("Viaje"), depositId: "d" });
    await userEvent.click(panel().getByRole("button", { name: /Depositar/ }));
    const dialog = within(screen.getByRole("dialog"));
    await userEvent.type(dialog.getByRole("spinbutton"), "1");
    await userEvent.click(dialog.getAllByRole("button").find((button) => button.getAttribute("type") === "submit")!);
    expect(vi.mocked(savingsGoalsRepository.createDeposit).mock.calls[0][0]).toBe("Viaje");
  });

  it("el detalle que llega tarde no reemplaza al de la meta elegida", async () => {
    const calls = await selectSecondGoal();
    await choose("Viaje");
    await waitFor(() => expect(calls).toHaveLength(2));
    await act(async () => calls[1].resolve({ ...goal("Viaje"), savedAmount: 99900 }));
    await act(async () => calls[0].resolve(goal("Auto")));
    expect(screen.getByRole("complementary", { name: "Detalle de la meta" }).textContent).toMatch(/Viaje[\s\S]*999/);
  });
});
