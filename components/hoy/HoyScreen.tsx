"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChecklistSheet } from "@/components/checklist/ChecklistSheet";
import { useGroupContext } from "@/components/groups/GroupProvider";
import { GroupMembersSheet } from "@/components/groups/GroupMembersSheet";
import { InviteMemberSheet } from "@/components/groups/InviteMemberSheet";
import { ProfileSheet } from "@/components/perfil/ProfileSheet";
import { AppBar } from "@/components/ui/AppBar";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Fab } from "@/components/ui/Fab";
import { GroupedList } from "@/components/ui/GroupedList";
import { IconButton } from "@/components/ui/IconButton";
import { Sheet } from "@/components/ui/Sheet";
import { Skeleton } from "@/components/ui/Skeleton";
import { Snackbar } from "@/components/ui/Snackbar";
import { SummaryCard } from "@/components/ui/SummaryCard";
import { MovementFormSheet, type MovementFormInput } from "@/components/finanzas/MovementFormSheet";
import { MovementDetailContent } from "@/components/finanzas/MovementDetailContent";
import { TaskFormSheet, type TaskFormInput } from "@/components/tareas/TaskFormSheet";
import { TaskDetailContent } from "@/components/tareas/TaskDetailContent";
import { CreateChooserSheet, type CreateKind } from "@/components/calendario/CreateChooserSheet";
import { EventFormSheet } from "@/components/calendario/EventFormSheet";
import { EventDetailContent } from "@/components/calendario/EventDetailContent";
import { HoyItemRow } from "./HoyItemRow";
import {
  eventsToCalendarItems,
  movementsToCalendarItems,
  tasksToCalendarItems,
  type CalendarItem,
} from "@/lib/calendario/calendar-items";
import { dateToMonthKey, formatHeadlineDate, formatMonthName, formatMonthYear, getToday, monthKeyToDate, shiftMonth, toISODate } from "@/lib/format";
import { calendarEventsRepository, type CreateCalendarEventInput } from "@/lib/repositories/calendar-events-repository";
import { categoriesRepository, type CreateCategoryInput } from "@/lib/repositories/categories-repository";
import { financeRepository } from "@/lib/repositories/finance-repository";
import { groupsRepository } from "@/lib/repositories/groups-repository";
import { tasksRepository } from "@/lib/repositories/tasks-repository";
import { useBaseCurrency } from "@/lib/hooks/useBaseCurrency";
import { useLatestLoad } from "@/lib/hooks/useLatestLoad";
import type { CalendarEventEntry, ChecklistParent, FinanceData, Movement, Task } from "@/lib/types";
import type { Category } from "@/types/category";

const TODAY = getToday();
const TODAY_ISO = toISODate(TODAY);

type CreateStep = "closed" | "chooser" | CreateKind;
type SnackbarState = { message: string };

/** Pantalla Hoy: todos los registros (tareas, finanzas, eventos) de la fecha de hoy, solo lectura (sin editar/completar). */
export function HoyScreen() {
  const { activeGroupId, activeGroup } = useGroupContext();
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [movements, setMovements] = useState<Movement[] | null>(null);
  const [events, setEvents] = useState<CalendarEventEntry[] | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState(false);

  const [month, setMonth] = useState(() => dateToMonthKey(TODAY));
  const [monthData, setMonthData] = useState<FinanceData | null>(null);
  const { currency: baseCurrency, ready: profileReady } = useBaseCurrency();

  const [createStep, setCreateStep] = useState<CreateStep>("closed");
  const [detailItem, setDetailItem] = useState<CalendarItem | null>(null);
  /** Checklist abierta desde un detalle (solo lectura en Hoy); al cerrarla se vuelve a ese detalle. */
  const [checklistFor, setChecklistFor] = useState<{ parent: ChecklistParent; title: string } | null>(null);
  const [membersOpen, setMembersOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [snackbar, setSnackbar] = useState<SnackbarState | null>(null);

  const startLoad = useLatestLoad();
  const startMonthLoad = useLatestLoad();

  const load = useCallback(async () => {
    const isLatest = startLoad();
    setError(false);
    setTasks(null);
    setMovements(null);
    setEvents(null);
    try {
      const [taskData, movementData, eventData] = await Promise.all([
        tasksRepository.listTasks(),
        financeRepository.listMovementsForDate(TODAY_ISO),
        calendarEventsRepository.listEvents(),
      ]);
      if (!isLatest()) return;
      setTasks(taskData);
      setMovements(movementData);
      setEvents(eventData);
    } catch {
      if (isLatest()) setError(true);
    }
  }, [startLoad]);

  useEffect(() => {
    // `activeGroupId` fuerza la recarga al cambiar de contexto (`apiFetch` ya scopea la llamada sola).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load, activeGroupId]);

  useEffect(() => {
    categoriesRepository.listCategories().then(setCategories);
  }, [activeGroupId]);

  const loadMonthSummary = useCallback(async (targetMonth: string) => {
    const isLatest = startMonthLoad();
    setMonthData(null);
    try {
      const summary = await financeRepository.getMonthData(targetMonth, baseCurrency);
      if (isLatest()) setMonthData(summary);
    } catch {
      if (isLatest()) setMonthData(null);
    }
  }, [baseCurrency, startMonthLoad]);

  useEffect(() => {
    if (!profileReady) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadMonthSummary(month);
  }, [month, profileReady, loadMonthSummary, activeGroupId]);

  const loaded = tasks !== null && movements !== null && events !== null;

  const todayItems = useMemo(() => {
    if (!loaded) return [] as CalendarItem[];
    const all = [
      ...tasksToCalendarItems(tasks ?? []),
      ...movementsToCalendarItems(movements ?? [], TODAY_ISO),
      ...eventsToCalendarItems(events ?? [], TODAY_ISO),
    ];
    return all.filter((item) => item.date === TODAY_ISO);
  }, [loaded, tasks, movements, events]);

  const taskItems = todayItems.filter((item) => item.type === "task");
  const paymentItems = todayItems.filter((item) => item.type === "payment");
  const eventItems = todayItems.filter((item) => item.type === "event");

  const closeCreate = useCallback(() => setCreateStep("closed"), []);

  async function handleCreateTask(input: TaskFormInput) {
    await tasksRepository.createTask(input);
    setCreateStep("closed");
    setSnackbar({ message: "Tarea añadida" });
    load();
  }

  async function handleCreateMovement(input: MovementFormInput) {
    await financeRepository.createMovement(input);
    setCreateStep("closed");
    setSnackbar({ message: input.type === "ingreso" ? "Ingreso añadido" : "Gasto añadido" });
    load();
    loadMonthSummary(month);
  }

  async function handleCreateEvent(input: CreateCalendarEventInput) {
    await calendarEventsRepository.createEvent(input);
    setCreateStep("closed");
    setSnackbar({ message: input.date ? "Evento añadido" : "Evento añadido: sin fecha, se ve solo en el Mapa" });
    load();
  }

  async function handleCreateCategory(input: CreateCategoryInput) {
    const created = await categoriesRepository.createCategory(input);
    setCategories((prev) => [...prev, created]);
    return created;
  }

  async function handleInvite(email: string) {
    if (!activeGroupId) return;
    await groupsRepository.inviteMember(activeGroupId, email);
    setInviteOpen(false);
    setSnackbar({ message: `Invitación enviada a ${email}` });
  }

  function closeDetail() {
    setDetailItem(null);
    setChecklistFor(null);
  }

  function renderDetail() {
    if (!detailItem) return null;

    // Reemplaza a la hoja de detalle (nunca encima); al cerrarla vuelve a ella.
    if (checklistFor) {
      return (
        <ChecklistSheet parent={checklistFor.parent} parentTitle={checklistFor.title} readOnly onClose={() => setChecklistFor(null)} />
      );
    }

    if (detailItem.type === "task") {
      return (
        <Sheet title="Detalle de tarea" onClose={closeDetail}>
          <div className="gp-detail" style={{ padding: 0 }}>
            <TaskDetailContent
              task={detailItem.task}
              today={TODAY}
              readOnly
              onChecklist={() => setChecklistFor({ parent: { type: "task", id: detailItem.task.id }, title: detailItem.task.title })}
            />
          </div>
        </Sheet>
      );
    }

    if (detailItem.type === "event") {
      const event = events?.find((e) => e.id === detailItem.id);
      if (!event) return null;
      return (
        <Sheet title="Detalle de evento" onClose={closeDetail}>
          <div className="gp-detail" style={{ padding: 0 }}>
            <EventDetailContent
              event={event}
              onChecklist={() => setChecklistFor({ parent: { type: "event", id: event.id }, title: event.title })}
            />
          </div>
        </Sheet>
      );
    }

    // "payment": puede ser una tarea-pago (es_pago) o un movimiento de Finanzas.
    const paymentTask = tasks?.find((task) => task.paymentId === detailItem.id);
    if (paymentTask) {
      return (
        <Sheet title="Detalle de pago" onClose={closeDetail}>
          <div className="gp-detail" style={{ padding: 0 }}>
            <TaskDetailContent
              task={paymentTask}
              today={TODAY}
              readOnly
              onChecklist={() => setChecklistFor({ parent: { type: "task", id: paymentTask.id }, title: paymentTask.title })}
            />
          </div>
        </Sheet>
      );
    }
    const movement = movements?.find((m) => m.id === detailItem.id);
    if (!movement) return null;
    return (
      <Sheet title="Detalle de pago" onClose={closeDetail}>
        <div className="gp-detail" style={{ padding: 0 }}>
          <MovementDetailContent movement={movement} />
        </div>
      </Sheet>
    );
  }

  return (
    <>
      <AppBar overline="Hoy" title={formatHeadlineDate(TODAY)}>
        <Button variant="filled" icon="add" className="gp-desk-only" style={{ marginRight: 8 }} onClick={() => setCreateStep("chooser")}>
          Nuevo evento
        </Button>
        {activeGroupId && activeGroup ? (
          <Button variant="tonal" icon="group" onClick={() => setMembersOpen(true)}>
            Miembros
          </Button>
        ) : (
          <IconButton icon="person" ariaLabel="Perfil" onClick={() => setProfileOpen(true)} />
        )}
      </AppBar>

      {error && <ErrorState onRetry={load} />}

      {!error && (
        <div style={{ display: "grid", gap: "var(--space-6)" }}>
          <div>
            <div className="gp-month" style={{ marginBottom: "var(--space-3)" }}>
              <IconButton icon="chevron_left" ariaLabel="Mes anterior" onClick={() => setMonth((m) => shiftMonth(m, -1))} />
              <span className="gp-month__label">{formatMonthYear(monthKeyToDate(month))}</span>
              <IconButton icon="chevron_right" ariaLabel="Mes siguiente" onClick={() => setMonth((m) => shiftMonth(m, 1))} />
            </div>
            {monthData === null ? (
              <Skeleton variant="card" count={1} />
            ) : (
              <SummaryCard
                available={monthData.summary.income - monthData.summary.expenses}
                income={monthData.summary.income}
                expenses={monthData.summary.expenses}
                budget={monthData.summary.budget}
                currency={baseCurrency}
                monthLabel={formatMonthName(monthKeyToDate(month))}
              />
            )}
          </div>

          {!loaded && <Skeleton count={4} />}

          {loaded && (
            <div className="gp-cols gp-cols--wide">
              <section className="gp-section">
                <div className="gp-section__head">
                  <h2 className="gp-section__title">Tareas</h2>
                  <span className="gp-section__meta">
                    {taskItems.length} {taskItems.length === 1 ? "tarea" : "tareas"}
                  </span>
                </div>
                {taskItems.length === 0 ? (
                  <EmptyState icon="task_alt" text="No hay tareas para hoy." />
                ) : (
                  <GroupedList aria-label="Tareas de hoy">
                    {taskItems.map((item) => (
                      <HoyItemRow key={item.id} item={item} onOpen={() => setDetailItem(item)} />
                    ))}
                  </GroupedList>
                )}
              </section>

              <section className="gp-section">
                <div className="gp-section__head">
                  <h2 className="gp-section__title">Pagos</h2>
                  <span className="gp-section__meta">
                    {paymentItems.length} {paymentItems.length === 1 ? "registro" : "registros"}
                  </span>
                </div>
                {paymentItems.length === 0 ? (
                  <EmptyState icon="payments" text="No hay pagos para hoy." />
                ) : (
                  <GroupedList aria-label="Pagos de hoy">
                    {paymentItems.map((item) => (
                      <HoyItemRow key={item.id} item={item} onOpen={() => setDetailItem(item)} />
                    ))}
                  </GroupedList>
                )}
              </section>
            </div>
          )}

          {loaded && eventItems.length > 0 && (
            <section className="gp-section">
              <div className="gp-section__head">
                <h2 className="gp-section__title">Eventos</h2>
                <span className="gp-section__meta">
                  {eventItems.length} {eventItems.length === 1 ? "evento" : "eventos"}
                </span>
              </div>
              <GroupedList aria-label="Eventos de hoy">
                {eventItems.map((item) => (
                  <HoyItemRow key={item.id} item={item} onOpen={() => setDetailItem(item)} />
                ))}
              </GroupedList>
            </section>
          )}
        </div>
      )}

      <Fab icon="add" ariaLabel="Añadir" className="gp-screen__fab" onClick={() => setCreateStep("chooser")} />

      {createStep === "chooser" && <CreateChooserSheet onClose={closeCreate} onChoose={setCreateStep} />}

      {createStep === "task" && (
        <TaskFormSheet categories={categories} defaultDate={TODAY_ISO} onClose={closeCreate} onSubmit={handleCreateTask} onCreateCategory={handleCreateCategory} />
      )}

      {createStep === "movement" && (
        <MovementFormSheet
          categories={categories}
          defaultDate={TODAY_ISO}
          defaultCurrency={baseCurrency}
          onClose={closeCreate}
          onSubmit={handleCreateMovement}
          onCreateCategory={handleCreateCategory}
        />
      )}

      {createStep === "event" && (
        <EventFormSheet
          categories={categories}
          defaultDate={TODAY_ISO}
          onClose={closeCreate}
          onSubmit={handleCreateEvent}
          onCreateCategory={handleCreateCategory}
        />
      )}

      {renderDetail()}

      {membersOpen && activeGroupId && activeGroup && (
        <GroupMembersSheet
          groupId={activeGroupId}
          groupName={activeGroup.nombre}
          onClose={() => setMembersOpen(false)}
          onInvite={() => {
            setMembersOpen(false);
            setInviteOpen(true);
          }}
        />
      )}

      {inviteOpen && <InviteMemberSheet onClose={() => setInviteOpen(false)} onSubmit={handleInvite} />}

      {profileOpen && <ProfileSheet onClose={() => setProfileOpen(false)} />}

      {snackbar && <Snackbar key={snackbar.message} message={snackbar.message} onClose={() => setSnackbar(null)} />}
    </>
  );
}
