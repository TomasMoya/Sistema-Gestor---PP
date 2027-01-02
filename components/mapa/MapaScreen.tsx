"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CreateChooserSheet, type CreateKind } from "@/components/calendario/CreateChooserSheet";
import { ChecklistSheet } from "@/components/checklist/ChecklistSheet";
import { EventDetailContent } from "@/components/calendario/EventDetailContent";
import { EventFormSheet, eventToFormInitial } from "@/components/calendario/EventFormSheet";
import { useGroupContext } from "@/components/groups/GroupProvider";
import { TaskDetailContent } from "@/components/tareas/TaskDetailContent";
import { TaskFormSheet, taskToFormInitial, type TaskFormInput } from "@/components/tareas/TaskFormSheet";
import { AppBar } from "@/components/ui/AppBar";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Fab } from "@/components/ui/Fab";
import { FilterChip } from "@/components/ui/FilterChip";
import { Icon } from "@/components/ui/Icon";
import { Sheet } from "@/components/ui/Sheet";
import { Skeleton } from "@/components/ui/Skeleton";
import { Snackbar } from "@/components/ui/Snackbar";
import { getToday, toISODate } from "@/lib/format";
import { eventToMapPoint, groupMapPoints, taskToMapPoint, type MapPoint } from "@/lib/mapa/map-items";
import { calendarEventsRepository, type CreateCalendarEventInput } from "@/lib/repositories/calendar-events-repository";
import { categoriesRepository, type CreateCategoryInput } from "@/lib/repositories/categories-repository";
import { mapRepository, type MapData } from "@/lib/repositories/map-repository";
import { tasksRepository } from "@/lib/repositories/tasks-repository";
import type { CalendarEventEntry, Task } from "@/lib/types";
import type { Category } from "@/types/category";
import { MapCanvas, type CanvasPoint } from "./MapCanvas";
import { MapPanel } from "./MapPanel";

const TODAY = getToday();
const TODAY_ISO = toISODate(TODAY);
const CREATE_KINDS: CreateKind[] = ["task", "event"];
const NO_CATEGORIES: Category[] = [];

/** Lo que se muestra encima del mapa. Una sola hoja a la vez, nunca anidadas. */
type Overlay =
  | { type: "chooser" }
  | { type: "create"; kind: "task" | "event" }
  | { type: "stack"; points: MapPoint[] }
  | { type: "detail"; point: MapPoint; status: "loading" | "missing" | "error" }
  // `checklist`: la hoja de checklist reemplaza al detalle (nunca encima) y al cerrarla se vuelve a él.
  | { type: "task"; task: Task; editing: boolean; checklist?: boolean }
  | { type: "event"; event: CalendarEventEntry; editing: boolean; checklist?: boolean };

type SnackbarState = { message: string; actionLabel?: string; onAction?: () => void };

/** Pantalla Mapa: tareas y eventos con ubicación, como puntos del color de su categoría (gris si no tienen). */
export function MapaScreen() {
  const { activeGroupId } = useGroupContext();
  const scope = activeGroupId ?? "personal";
  const [loaded, setLoaded] = useState<{ scope: string; data: MapData } | null>(null);
  const [errorScope, setErrorScope] = useState<string | null>(null);
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());
  const [hideDone, setHideDone] = useState(false);
  const [selectedKey, setSelectedKey] = useState<string>();
  const [focus, setFocus] = useState<{ lat: number; lng: number } | null>(null);
  const [overlay, setOverlay] = useState<Overlay | null>(null);
  const [snackbar, setSnackbar] = useState<SnackbarState | null>(null);
  const mapAreaRef = useRef<HTMLDivElement>(null);
  const loadIdRef = useRef(0);
  const loadingRef = useRef(false);
  const detailIdRef = useRef(0);

  // Mientras llega el contexto nuevo no se muestran los puntos del anterior.
  const data = loaded?.scope === scope ? loaded.data : null;
  const error = errorScope === scope && !data;

  const load = useCallback(async () => {
    const loadId = ++loadIdRef.current;
    const isCurrent = () => loadId === loadIdRef.current;
    setErrorScope(null);
    loadingRef.current = true;
    let fresh = false;
    // El pedido sale ya; lo guardado se muestra mientras tanto y nunca pisa lo recién traído.
    const request = mapRepository.load(activeGroupId);
    mapRepository.getCached(activeGroupId).then((cached) => {
      if (cached && isCurrent() && !fresh) setLoaded({ scope, data: cached });
    });
    try {
      const result = await request;
      if (!isCurrent() || !result) return;
      fresh = true;
      setLoaded({ scope, data: result });
    } catch {
      if (isCurrent()) setErrorScope(scope);
    } finally {
      if (isCurrent()) loadingRef.current = false;
    }
  }, [activeGroupId, scope]);

  useEffect(() => {
    // Se rehace al cambiar de contexto: `load` depende del grupo activo.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  /** Cambia los datos en pantalla y en caché. Una carga en curso traería el estado anterior al cambio: se descarta y se repite. */
  const updateData = useCallback(
    (update: (data: MapData) => MapData) => {
      loadIdRef.current++;
      setLoaded((prev) => {
        if (!prev || prev.scope !== scope) return prev;
        const next = update(prev.data);
        mapRepository.saveCached(activeGroupId, next);
        return { scope, data: next };
      });
      if (loadingRef.current) load();
    },
    [activeGroupId, scope, load],
  );

  /** Agrega, reemplaza o (con `point` nulo) saca un punto. */
  const putPoint = useCallback(
    (key: string, point: MapPoint | null) =>
      updateData((prev) => {
        const others = prev.points.filter((p) => p.key !== key);
        return { ...prev, points: point ? [...others, point] : others };
      }),
    [updateData],
  );

  const categories = data?.categories ?? NO_CATEGORIES;
  const shownPoints = useMemo(() => {
    const points = data?.points ?? [];
    return hideDone ? points.filter((point) => !point.done) : points;
  }, [data, hideDone]);
  const groups = useMemo(() => groupMapPoints(shownPoints, categories), [shownPoints, categories]);
  const canvasPoints = useMemo<CanvasPoint[]>(
    () => groups.filter((group) => !hidden.has(group.key)).flatMap((group) => group.points.map((point) => ({ ...point, color: group.color }))),
    [groups, hidden],
  );
  const pointsByKey = useMemo(() => new Map(shownPoints.map((point) => [point.key, point])), [shownPoints]);

  const closeOverlay = useCallback(() => {
    detailIdRef.current++;
    setOverlay(null);
  }, []);

  const openDetail = useCallback(async (point: MapPoint) => {
    const detailId = ++detailIdRef.current;
    setSelectedKey(point.key);
    setOverlay({ type: "detail", point, status: "loading" });
    let next: Overlay;
    try {
      if (point.kind === "task") {
        const task = await tasksRepository.getTask(point.id);
        next = task ? { type: "task", task, editing: false } : { type: "detail", point, status: "missing" };
      } else {
        const event = await calendarEventsRepository.getEvent(point.id);
        next = event ? { type: "event", event, editing: false } : { type: "detail", point, status: "missing" };
      }
    } catch {
      next = { type: "detail", point, status: "error" };
    }
    if (detailId === detailIdRef.current) setOverlay(next);
  }, []);

  const handleSelect = useCallback(
    (keys: string[]) => {
      const points = keys.flatMap((key) => pointsByKey.get(key) ?? []);
      if (points.length === 1) openDetail(points[0]);
      else if (points.length > 1) setOverlay({ type: "stack", points });
    },
    [pointsByKey, openDetail],
  );

  const handleFocusPoint = useCallback((point: MapPoint) => {
    setSelectedKey(point.key);
    setFocus({ lat: point.lat, lng: point.lng });
    // En el celular la lista está debajo del mapa.
    mapAreaRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, []);

  const toggleGroup = useCallback((key: string) => {
    setHidden((prev) => {
      const next = new Set(prev);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  }, []);

  /** Tras guardar: actualiza el punto, lo centra y avisa si quedó fuera del mapa por no tener ubicación. */
  function finishSave(key: string, point: MapPoint | null, message: string) {
    putPoint(key, point);
    closeOverlay();
    if (point) {
      setSelectedKey(key);
      setFocus({ lat: point.lat, lng: point.lng });
    }
    setSnackbar({ message: point ? message : `${message}: sin ubicación, no aparece en el mapa` });
  }

  async function handleCreateTask(input: TaskFormInput) {
    const task = await tasksRepository.createTask(input);
    finishSave(`task:${task.id}`, taskToMapPoint(task), "Tarea añadida");
  }

  async function handleCreateEvent(input: CreateCalendarEventInput) {
    const event = await calendarEventsRepository.createEvent(input);
    finishSave(`event:${event.id}`, eventToMapPoint(event, TODAY_ISO), "Evento añadido");
  }

  async function handleUpdateTask(id: string, input: TaskFormInput) {
    const task = await tasksRepository.updateTask(id, input);
    finishSave(`task:${id}`, taskToMapPoint(task), "Tarea actualizada");
  }

  async function handleUpdateEvent(id: string, input: CreateCalendarEventInput) {
    const event = await calendarEventsRepository.updateEvent(id, input);
    finishSave(`event:${id}`, eventToMapPoint(event, TODAY_ISO), "Evento actualizado");
  }

  async function handleToggleTask(task: Task) {
    const updated = await tasksRepository.setTaskDone(task.id, !task.done);
    putPoint(`task:${task.id}`, taskToMapPoint(updated));
    closeOverlay();
    setSnackbar({ message: updated.done ? "Tarea completada" : "Tarea pendiente" });
  }

  async function handleDeleteTask(task: Task) {
    await tasksRepository.deleteTask(task.id);
    putPoint(`task:${task.id}`, null);
    closeOverlay();
    setSnackbar({
      message: "Tarea eliminada",
      actionLabel: "Deshacer",
      onAction: async () => {
        await tasksRepository.restoreTask(task.id);
        putPoint(`task:${task.id}`, taskToMapPoint(task));
      },
    });
  }

  async function handleDeleteEvent(event: CalendarEventEntry) {
    await calendarEventsRepository.deleteEvent(event.id);
    putPoint(`event:${event.id}`, null);
    closeOverlay();
    setSnackbar({
      message: "Evento eliminado",
      actionLabel: "Deshacer",
      onAction: async () => {
        await calendarEventsRepository.restoreEvent(event.id);
        putPoint(`event:${event.id}`, eventToMapPoint(event, TODAY_ISO));
      },
    });
  }

  async function handleCreateCategory(input: CreateCategoryInput) {
    const created = await categoriesRepository.createCategory(input);
    updateData((prev) => ({ ...prev, categories: [...prev.categories, created] }));
    return created;
  }

  function renderOverlay() {
    if (!overlay) return null;
    switch (overlay.type) {
      case "chooser":
        return (
          <CreateChooserSheet
            kinds={CREATE_KINDS}
            onClose={closeOverlay}
            onChoose={(kind) => kind !== "movement" && setOverlay({ type: "create", kind })}
          />
        );
      case "create":
        return overlay.kind === "task" ? (
          <TaskFormSheet categories={categories} onClose={closeOverlay} onSubmit={handleCreateTask} onCreateCategory={handleCreateCategory} />
        ) : (
          <EventFormSheet categories={categories} onClose={closeOverlay} onSubmit={handleCreateEvent} onCreateCategory={handleCreateCategory} />
        );
      case "stack":
        return (
          <Sheet title={`${overlay.points.length} registros en este lugar`} onClose={closeOverlay}>
            <ul className="gp-maplayer__list" aria-label="Registros en este lugar">
              {overlay.points.map((point) => (
                <li key={point.key} className="gp-mapplace">
                  <button type="button" className="gp-mapplace__main" onClick={() => openDetail(point)}>
                    <Icon name={point.kind === "task" ? "task_alt" : "event"} />
                    <span className="gp-mapplace__title">{point.title}</span>
                    <Icon name="chevron_right" />
                  </button>
                </li>
              ))}
            </ul>
          </Sheet>
        );
      case "detail":
        return (
          <Sheet title={overlay.point.title} onClose={closeOverlay}>
            {overlay.status === "loading" && <Skeleton count={2} />}
            {overlay.status === "missing" && <p className="gp-item__meta">Este registro ya no existe.</p>}
            {overlay.status === "error" && <ErrorState onRetry={() => openDetail(overlay.point)} />}
          </Sheet>
        );
      case "task": {
        const { task } = overlay;
        if (overlay.checklist) {
          return (
            <ChecklistSheet
              parent={{ type: "task", id: task.id }}
              parentTitle={task.title}
              onClose={() => setOverlay({ type: "task", task, editing: false })}
            />
          );
        }
        if (overlay.editing) {
          return (
            <TaskFormSheet
              categories={categories}
              initial={taskToFormInitial(task)}
              onClose={closeOverlay}
              onSubmit={(input) => handleUpdateTask(task.id, input)}
              onCreateCategory={handleCreateCategory}
            />
          );
        }
        return (
          <Sheet title="Detalle de tarea" onClose={closeOverlay}>
            <div className="gp-detail" style={{ padding: 0 }}>
              <TaskDetailContent
                task={task}
                today={TODAY}
                onToggleDone={() => handleToggleTask(task)}
                onEdit={() => setOverlay({ type: "task", task, editing: true })}
                onDelete={() => handleDeleteTask(task)}
                onChecklist={() => setOverlay({ type: "task", task, editing: false, checklist: true })}
              />
            </div>
          </Sheet>
        );
      }
      case "event": {
        const { event } = overlay;
        if (overlay.checklist) {
          return (
            <ChecklistSheet
              parent={{ type: "event", id: event.id }}
              parentTitle={event.title}
              onClose={() => setOverlay({ type: "event", event, editing: false })}
            />
          );
        }
        if (overlay.editing) {
          return (
            <EventFormSheet
              categories={categories}
              initial={eventToFormInitial(event)}
              onClose={closeOverlay}
              onSubmit={(input) => handleUpdateEvent(event.id, input)}
              onCreateCategory={handleCreateCategory}
            />
          );
        }
        return (
          <Sheet title="Detalle de evento" onClose={closeOverlay}>
            <div className="gp-detail" style={{ padding: 0 }}>
              <EventDetailContent
                event={event}
                onEdit={() => setOverlay({ type: "event", event, editing: true })}
                onDelete={() => handleDeleteEvent(event)}
                onChecklist={() => setOverlay({ type: "event", event, editing: false, checklist: true })}
              />
            </div>
          </Sheet>
        );
      }
    }
  }

  const total = data?.points.length ?? 0;
  const openChooser = () => setOverlay({ type: "chooser" });

  return (
    <>
      <AppBar overline="Mapa" title={data ? `${total} ${total === 1 ? "lugar" : "lugares"}` : "Tus lugares"}>
        <Button variant="filled" icon="add" className="gp-desk-only" onClick={openChooser} disabled={!data}>
          Nuevo lugar
        </Button>
      </AppBar>

      <div className="gp-cols gp-cols--wide">
        <div ref={mapAreaRef} className="gp-maparea">
          <MapCanvas points={canvasPoints} selectedKey={selectedKey} focus={focus} scope={scope} onSelect={handleSelect} />
        </div>

        <section className="gp-section" aria-label="Lugares">
          {error && <ErrorState onRetry={load} />}
          {!error && !data && <Skeleton count={4} />}
          {data && total === 0 && (
            <EmptyState
              icon="add_location_alt"
              text="Todavía no hay lugares. Agregale una ubicación a una tarea o a un evento y va a aparecer acá como un punto."
              actionLabel="Agregar un lugar"
              onAction={openChooser}
            />
          )}
          {data && total > 0 && (
            <>
              <div className="gp-chips">
                <FilterChip label="Ocultar completados" selected={hideDone} onClick={() => setHideDone((value) => !value)} />
              </div>
              {groups.length === 0 ? (
                <p className="gp-item__meta">Todos tus lugares están completados.</p>
              ) : (
                <MapPanel
                  groups={groups}
                  hidden={hidden}
                  selectedKey={selectedKey}
                  onToggleGroup={toggleGroup}
                  onFocusPoint={handleFocusPoint}
                  onOpenPoint={openDetail}
                />
              )}
            </>
          )}
        </section>
      </div>

      {data && <Fab icon="add" ariaLabel="Nuevo lugar" className="gp-screen__fab" onClick={openChooser} />}

      {renderOverlay()}

      {snackbar && (
        <Snackbar
          key={snackbar.message}
          message={snackbar.message}
          actionLabel={snackbar.actionLabel}
          onAction={snackbar.onAction}
          onClose={() => setSnackbar(null)}
        />
      )}
    </>
  );
}
