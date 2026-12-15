"use client";

import { useMemo, useRef } from "react";
import { cn } from "@/lib/cn";
import { getWeekDays } from "@/lib/calendario/calendar-grid";
import type { CalendarItem } from "@/lib/calendario/calendar-items";
import { formatMonthShort, formatWeekRange, toISODate } from "@/lib/format";

const WEEKDAY_HEADERS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const WEEKDAY_NAMES = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
const ARROW_DELTA: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1 };
const CHIP_LIMIT = 4;

interface CalendarWeekProps {
  weekDate: Date;
  selectedDate: string;
  today: Date;
  itemsByDate: Map<string, CalendarItem[]>;
  onSelectDate: (iso: string) => void;
  /** Doble clic sobre un día: abrir el flujo de creación para esa fecha. */
  onCreateOnDate?: (iso: string) => void;
}

/**
 * Cuadrícula semanal (lunes a domingo): mismo diseño que `CalendarMonth`, pero con celdas más
 * altas y chips siempre visibles (con importe en los pagos) ya que hay menos días por mostrar.
 */
export function CalendarWeek({ weekDate, selectedDate, today, itemsByDate, onSelectDate, onCreateOnDate }: CalendarWeekProps) {
  const days = useMemo(() => getWeekDays(weekDate), [weekDate]);
  const todayIso = toISODate(today);
  // Jueves: por convención ISO 8601, el mes al que "pertenece" la semana es el de su jueves.
  const primaryMonth = days[3].getMonth();
  const gridRef = useRef<HTMLDivElement>(null);

  function handleKeyDown(event: React.KeyboardEvent, index: number) {
    const delta = ARROW_DELTA[event.key];
    if (delta == null) return;
    event.preventDefault();
    const nextIndex = Math.max(0, Math.min(days.length - 1, index + delta));
    const nextIso = toISODate(days[nextIndex]);
    onSelectDate(nextIso);
    requestAnimationFrame(() => {
      gridRef.current?.querySelectorAll<HTMLButtonElement>("button.gp-cal__day")[nextIndex]?.focus();
    });
  }

  return (
    <section className="gp-card gp-cal gp-cal--week" aria-label={formatWeekRange(days)}>
      <div className="gp-cal__wk" aria-hidden="true">
        {WEEKDAY_HEADERS.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <div className="gp-cal__grid" role="grid" ref={gridRef}>
        {days.map((day, index) => {
          const iso = toISODate(day);
          const isToday = iso === todayIso;
          const isSelected = iso === selectedDate;
          const showMonth = day.getMonth() !== primaryMonth;
          const items = itemsByDate.get(iso) ?? [];
          const chipItems = items.slice(0, CHIP_LIMIT);
          const moreCount = items.length - chipItems.length;
          const label = `${WEEKDAY_NAMES[index % 7]} ${day.getDate()}${
            items.length ? `, ${items.length} ${items.length > 1 ? "elementos" : "elemento"}` : ""
          }`;

          return (
            <button
              key={iso}
              type="button"
              role="gridcell"
              className={cn("gp-cal__day", isToday && "is-today", isSelected && "is-selected")}
              aria-label={label}
              aria-selected={isSelected}
              aria-current={isToday ? "date" : undefined}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => onSelectDate(iso)}
              onDoubleClick={() => onCreateOnDate?.(iso)}
              onKeyDown={(event) => handleKeyDown(event, index)}
            >
              <span className="gp-cal__num-row">
                <span className="gp-cal__num">{day.getDate()}</span>
                {showMonth && <span className="gp-cal__month-hint">{formatMonthShort(day)}</span>}
              </span>
              <span className="gp-cal__chips" aria-hidden="true">
                {chipItems.map((item) => (
                  <span key={item.id} className={cn("gp-cal__chip", `gp-type--${item.type}`, item.done && "is-done")}>
                    <span>{item.title}</span>
                    {item.type === "payment" && <span className="gp-cal__chip-amount">{item.amountLabel}</span>}
                  </span>
                ))}
                {moreCount > 0 && <span className="gp-cal__chip is-more">+{moreCount} más</span>}
              </span>
            </button>
          );
        })}
      </div>
      <div className="gp-cal__legend" aria-hidden="true">
        <span className="gp-type--task">
          <span className="gp-cal__dot" />
          Tarea
        </span>
        <span className="gp-type--payment">
          <span className="gp-cal__dot" />
          Pago
        </span>
        <span className="gp-type--event">
          <span className="gp-cal__dot" />
          Evento
        </span>
      </div>
    </section>
  );
}
