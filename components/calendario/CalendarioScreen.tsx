"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChecklistSheet } from "@/components/checklist/ChecklistSheet";
import { useGroupContext } from "@/components/groups/GroupProvider";
import { AppBar } from "@/components/ui/AppBar";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Fab } from "@/components/ui/Fab";
import { Icon } from "@/components/ui/Icon";
import { IconButton } from "@/components/ui/IconButton";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { SegmentedButton } from "@/components/ui/SegmentedButton";
import { Skeleton } from "@/components/ui/Skeleton";
import { Snackbar } from "@/components/ui/Snackbar";
import { MovementFormSheet, type MovementFormInput } from "@/components/finanzas/MovementFormSheet";
import { TaskFormSheet, type TaskFormInput } from "@/components/tareas/TaskFormSheet";
import {
  eventsToCalendarItems,
  groupCalendarItemsByDate,
  movementsToCalendarItems,
  tasksToCalendarItems,
} from "@/lib/calendario/calendar-items";
import { addDays, formatMonthYear, formatWeekRange, getToday, parseISODate, toISODate } from "@/lib/format";
import { getWeekDays } from "@/lib/calendario/calendar-grid";
import { calendarEventsRepository, type CreateCalendarEventInput } from "@/lib/repositories/calendar-events-repository";
import { categoriesRepository, type CreateCategoryInput } from "@/lib/repositories/categories-repository";
import { financeRepository } from "@/lib/repositories/finance-repository";
import { tasksRepository } from "@/lib/repositories/tasks-repository";
import { useBaseCurrency } from "@/lib/hooks/useBaseCurrency";
import { useLatestLoad } from "@/lib/hooks/useLatestLoad";
import type { CalendarEventEntry, Movement, Task } from "@/lib/types";
import type { Category } from "@/types/category";
import { CalendarMonth } from "./CalendarMonth";
import { CalendarWeek } from "./CalendarWeek";
import { CreateChooserSheet, type CreateKind } from "./CreateChooserSheet";
import { DayAgenda } from "./DayAgenda";
import { EventFormSheet, eventToFormInitial } from "./EventFormSheet";
import { UpcomingDaysList } from "./UpcomingDaysList";

const TODAY = getToday();
const VIEW_OPTIONS = [
  { value: "mes", label: "Mes" },
  { value: "semana", label: "Semana" },
  { value: "agenda", label: "Agenda" },
];

type CalendarView = "mes" | "semana" | "agenda";
/** Flujo del "+": primero el selector, después el formulario elegido (nunca dos hojas a la vez). */
type CreateStep = "closed" | "chooser" | CreateKind;
type SnackbarState = { message: string; actionLabel?: string; onAction?: () => void };

export function CalendarioScreen() {
  const { activeGroupId } = useGroupContext();
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [movements, setMovements] = useState<Movement[] | null>(null);
  const [events, setEvents] = useState<CalendarEventEntry[] | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [createStep, setCreateStep] = useState<CreateStep>("closed");
  const [editingEvent, setEditingEvent] = useState<CalendarEventEntry | null>(null);
  const [checklistEvent, setChecklistEvent] = useState<CalendarEventEntry | null>(null);
  const [snackbar, setSnackbar] = useState<SnackbarState | null>(null);
  const [error, setError] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(() => new Date(TODAY.getFullYear(), TODAY.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(() => toISODate(TODAY));
  const { currency: baseCurrency } = useBaseCurrency();
  const [view, setView] = useState<CalendarView>("mes");

  const startLoad = useLatestLoad();

  const load = useCallback(async () => {
    const isLatest = startLoad();
    setError(false);
    setTasks(null);
    setMovements(null);
    setEvents(null);
    try {
      const [taskData, movementData, eventData] = await Promise.all([
        tasksRepository.listTasks(),
        financeRepository.listCalendarMovements(),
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
    // `activeGroupId` fuerza la recarga al cambiar de contexto en el switcher de navegación
    // (`apiFetch` ya scopea la llamada sola).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load, activeGroupId]);

  useEffect(() => {
    categoriesRepository.listCategories().then(setCategories);
  }, [activeGroupId]);

  const loaded = tasks !== null && movements !== null && events !== null;

  const calendarItems = useMemo(
    () => [
      ...tasksToCalendarItems(tasks ?? []),
      ...movementsToCalendarItems(movements ?? [], toISODate(TODAY)),
      ...eventsToCalendarItems(events ?? [], toISODate(TODAY)),
    ],
    [tasks, movements, events],
  );
  const itemsByDate = useMemo(() => groupCalendarItemsByDate(calendarItems), [calendarItems]);
  const selectedDayItems = itemsByDate.get(selectedDate) ?? [];

  const upcomingItems = useMemo(() => {
    if (!loaded) return [];
    return calendarItems
      .filter((item) => item.date > selectedDate)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 4);
  }, [loaded, calendarItems, selectedDate]);

  function handleSelectDate(iso: string) {
    setSelectedDate(iso);
    const date = parseISODate(iso);
    setVisibleMonth(new Date(date.getFullYear(), date.getMonth(), 1));
  }

  function goToday() {
    setVisibleMonth(new Date(TODAY.getFullYear(), TODAY.getMonth(), 1));
    setSelectedDate(toISODate(TODAY));
  }

  function shiftVisibleMonth(delta: number) {
    setVisibleMonth((month) => new Date(month.getFullYear(), month.getMonth() + delta, 1));
  }

  /** "Mes anterior/siguiente" en vista mes; en vista semana desplaza 7 días en vez de un mes. */
  function shiftView(delta: number) {
    if (view !== "semana") {
      shiftVisibleMonth(delta);
      return;
    }
    const nextDate = addDays(selectedDate, delta * 7);
    setSelectedDate(nextDate);
    const parsed = parseISODate(nextDate);
    setVisibleMonth(new Date(parsed.getFullYear(), parsed.getMonth(), 1));
  }

  const handleToggleTask = useCallback(async (id: string, done: boolean) => {
    setTasks((prev) => (prev ? prev.map((task) => (task.id === id ? { ...task, done } : task)) : prev));
    await tasksRepository.setTaskDone(id, done);
  }, []);

  const closeCreate = useCallback(() => setCreateStep("closed"), []);
  const closeSnackbar = useCallback(() => setSnackbar(null), []);

  async function handleCreateTask(input: TaskFormInput) {
    const created = await tasksRepository.createTask(input);
    setTasks((prev) => (prev ? [...prev, created] : [created]));
    setCreateStep("closed");
    setSnackbar({ message: "Tarea añadida" });
  }

  async function handleCreateMovement(input: MovementFormInput) {
    await financeRepository.createMovement(input);
    setCreateStep("closed");
    setSnackbar({ message: input.type === "ingreso" ? "Ingreso añadido" : "Gasto añadido" });
    // `createMovement` no devuelve el movimiento: se recargan solo los que van al calendario.
    if (input.showInCalendar) setMovements(await financeRepository.listCalendarMovements());
  }

  async function handleCreateEvent(input: CreateCalendarEventInput) {
    const created = await calendarEventsRepository.createEvent(input);
    setEvents((prev) => (prev ? [...prev, created] : [created]));
    setCreateStep("closed");
    setSnackbar({ message: created.date ? "Evento añadido" : "Evento añadido: sin fecha, se ve solo en el Mapa" });
  }

  function handleEditEvent(id: string) {
    setEditingEvent(events?.find((event) => event.id === id) ?? null);
  }

  function handleChecklistEvent(id: string) {
    setChecklistEvent(events?.find((event) => event.id === id) ?? null);
  }

  async function handleUpdateEvent(input: CreateCalendarEventInput) {
    if (!editingEvent) return;
    const updated = await calendarEventsRepository.updateEvent(editingEvent.id, input);
    setEvents((prev) => (prev ? prev.map((event) => (event.id === updated.id ? updated : event)) : prev));
    setEditingEvent(null);
    setSnackbar({ message: updated.date ? "Evento actualizado" : "Evento actualizado: sin fecha, se ve solo en el Mapa" });
  }

  async function handleDeleteEvent(id: string) {
    const removed = events?.find((event) => event.id === id);
    if (!removed) return;
    setEvents((prev) => (prev ? prev.filter((event) => event.id !== id) : prev));
    await calendarEventsRepository.deleteEvent(id);
    setSnackbar({
      message: "Evento eliminado",
      actionLabel: "Deshacer",
      // Borrado lógico: deshacer vuelve a poner `eliminado = false` sobre la misma fila.
      onAction: async () => {
        const restored = await calendarEventsRepository.restoreEvent(id);
        setEvents((prev) => (prev ? [...prev, restored] : [restored]));
      },
    });
  }

  async function handleCreateCategory(input: CreateCategoryInput) {
    const created = await categoriesRepository.createCategory(input);
    setCategories((prev) => [...prev, created]);
    return created;
  }

  return (
    <>
      <AppBar
        overline="Calendario"
        title={view === "semana" ? formatWeekRange(getWeekDays(parseISODate(selectedDate))) : formatMonthYear(visibleMonth)}
      >
        <Button variant="text" onClick={goToday}>
          Hoy
        </Button>
        <IconButton
          icon="chevron_left"
          ariaLabel={view === "semana" ? "Semana anterior" : "Mes anterior"}
          onClick={() => shiftView(-1)}
        />
        <IconButton
          icon="chevron_right"
          ariaLabel={view === "semana" ? "Semana siguiente" : "Mes siguiente"}
          onClick={() => shiftView(1)}
        />
        <Button variant="filled" icon="add" className="gp-desk-only" style={{ marginLeft: 8 }} onClick={() => setCreateStep("chooser")}>
          Nuevo evento
        </Button>
      </AppBar>

      {error && <ErrorState onRetry={load} />}

      {!error && !loaded && <Skeleton variant="card" count={1} />}

      {!error && loaded && (
        <div className="gp-cols gp-cols--wide">
          <div style={{ display: "grid", gap: "var(--space-3)", alignContent: "start" }}>
            <div className="gp-toolbar">
              <SegmentedButton
                ariaLabel="Vista"
                value={view}
                onChange={(value) => setView(value as CalendarView)}
                options={VIEW_OPTIONS}
              />
            </div>

            {view === "mes" && (
              <CalendarMonth
                monthDate={visibleMonth}
                selectedDate={selectedDate}
                today={TODAY}
                itemsByDate={itemsByDate}
                onSelectDate={handleSelectDate}
                onCreateOnDate={(iso) => {
                  handleSelectDate(iso);
                  setCreateStep("chooser");
                }}
              />
            )}

            {view === "semana" && (
              <CalendarWeek
                weekDate={parseISODate(selectedDate)}
                selectedDate={selectedDate}
                today={TODAY}
                itemsByDate={itemsByDate}
                onSelectDate={handleSelectDate}
                onCreateOnDate={(iso) => {
                  handleSelectDate(iso);
                  setCreateStep("chooser");
                }}
              />
            )}

            {view === "agenda" && (
              <div className="gp-empty">
                <span className="gp-empty__icon">
                  <Icon name="calendar_month" size="lg" />
                </span>
                <p className="gp-empty__text">Próximamente.</p>
              </div>
            )}
          </div>

          <div style={{ display: "grid", gap: "var(--space-6)", alignContent: "start" }}>
            <DayAgenda
              selectedDate={selectedDate}
              items={selectedDayItems}
              today={TODAY}
              onToggleTask={handleToggleTask}
              onEditEvent={handleEditEvent}
              onDeleteEvent={handleDeleteEvent}
              onChecklistEvent={handleChecklistEvent}
            />

            <section className="gp-section gp-next" aria-label="Próximos días">
              <SectionHeader title="Próximos días" actionLabel="Ver agenda" onAction={() => setView("agenda")} />
              {upcomingItems.length === 0 ? (
                <EmptyState icon="event_available" text="No hay más elementos próximos." />
              ) : (
                <UpcomingDaysList items={upcomingItems} today={TODAY} onSelectDate={handleSelectDate} />
              )}
            </section>
          </div>
        </div>
      )}

      <Fab icon="add" ariaLabel="Nuevo evento" className="gp-screen__fab" onClick={() => setCreateStep("chooser")} />

      {createStep === "chooser" && <CreateChooserSheet onClose={closeCreate} onChoose={setCreateStep} />}

      {createStep === "task" && (
        <TaskFormSheet
          categories={categories}
          defaultDate={selectedDate}
          onClose={closeCreate}
          onSubmit={handleCreateTask}
          onCreateCategory={handleCreateCategory}
        />
      )}

      {createStep === "movement" && (
        <MovementFormSheet
          categories={categories}
          defaultDate={selectedDate}
          defaultCurrency={baseCurrency}
          defaultShowInCalendar
          onClose={closeCreate}
          onSubmit={handleCreateMovement}
          onCreateCategory={handleCreateCategory}
        />
      )}

      {createStep === "event" && (
        <EventFormSheet
          categories={categories}
          defaultDate={selectedDate}
          onClose={closeCreate}
          onSubmit={handleCreateEvent}
          onCreateCategory={handleCreateCategory}
        />
      )}

      {editingEvent && (
        <EventFormSheet
          categories={categories}
          initial={eventToFormInitial(editingEvent)}
          onClose={() => setEditingEvent(null)}
          onSubmit={handleUpdateEvent}
          onCreateCategory={handleCreateCategory}
        />
      )}

      {checklistEvent && (
        <ChecklistSheet
          parent={{ type: "event", id: checklistEvent.id }}
          parentTitle={checklistEvent.title}
          onClose={() => setChecklistEvent(null)}
        />
      )}

      {snackbar && (
        <Snackbar
          key={snackbar.message}
          message={snackbar.message}
          actionLabel={snackbar.actionLabel}
          onAction={snackbar.onAction}
          onClose={closeSnackbar}
        />
      )}
    </>
  );
}
