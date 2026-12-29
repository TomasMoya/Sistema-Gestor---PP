"use client";

import { useId, useState, type KeyboardEvent, type PointerEvent } from "react";
import { hexToHsv, hsvToHex, normalizeHex, type Hsv } from "@/lib/color";

interface ColorWheelProps {
  /** `#rrggbb` */
  value: string;
  onChange: (hex: string) => void;
}

/**
 * Rueda de color completa: ángulo = tono, distancia al centro = saturación; la claridad va aparte.
 * Propia en vez de `<input type="color">` porque ese selector cambia según el sistema y no siempre
 * es un círculo.
 */
export function ColorWheel({ value, onChange }: ColorWheelProps) {
  const id = useId();
  // Se guarda en HSV y no se deriva del hex: en gris o negro el hex pierde el tono elegido.
  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(value));
  const [hexText, setHexText] = useState(value);

  function update(next: Hsv) {
    const hex = hsvToHex(next);
    setHsv(next);
    setHexText(hex);
    onChange(hex);
  }

  function pickAt(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / (rect.width / 2) - 1;
    const y = (event.clientY - rect.top) / (rect.height / 2) - 1;
    update({ ...hsv, h: ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360, s: Math.min(1, Math.hypot(x, y)) });
  }

  function handleKeyDown(event: KeyboardEvent) {
    const step = event.shiftKey ? 3 : 1;
    if (event.key === "ArrowRight") update({ ...hsv, h: (hsv.h + 5 * step) % 360 });
    else if (event.key === "ArrowLeft") update({ ...hsv, h: (hsv.h - 5 * step + 360) % 360 });
    else if (event.key === "ArrowUp") update({ ...hsv, s: Math.min(1, hsv.s + 0.05 * step) });
    else if (event.key === "ArrowDown") update({ ...hsv, s: Math.max(0, hsv.s - 0.05 * step) });
    else return;
    event.preventDefault();
  }

  function handleHexChange(text: string) {
    setHexText(text);
    const hex = normalizeHex(text);
    // Con 3 dígitos todavía puede estar escribiendo los 6: se completa recién al salir del campo.
    if (!hex || text.replace("#", "").trim().length < 6) return;
    setHsv(hexToHsv(hex));
    onChange(hex);
  }

  function handleHexBlur() {
    const hex = normalizeHex(hexText);
    if (hex) update(hexToHsv(hex));
    else setHexText(hsvToHex(hsv));
  }

  const angle = (hsv.h * Math.PI) / 180;
  const current = hsvToHex(hsv);

  return (
    <div className="gp-wheel">
      <div
        className="gp-wheel__disc"
        role="slider"
        tabIndex={0}
        aria-label="Tono y saturación"
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={Math.round(hsv.h)}
        aria-valuetext={`Tono ${Math.round(hsv.h)} grados, saturación ${Math.round(hsv.s * 100)} por ciento`}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          pickAt(event);
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) pickAt(event);
        }}
        onKeyDown={handleKeyDown}
      >
        <span className="gp-wheel__shade" style={{ opacity: 1 - hsv.v }} />
        <span
          className="gp-wheel__thumb"
          style={{ left: `${50 + Math.cos(angle) * hsv.s * 50}%`, top: `${50 + Math.sin(angle) * hsv.s * 50}%`, background: current }}
        />
      </div>
      <div className="gp-wheel__side">
        <label className="gp-field__label" htmlFor={`${id}-v`}>
          Claridad
        </label>
        <input
          id={`${id}-v`}
          type="range"
          min={0}
          max={100}
          value={Math.round(hsv.v * 100)}
          onChange={(event) => update({ ...hsv, v: Number(event.target.value) / 100 })}
        />
        <label className="gp-field__label" htmlFor={`${id}-hex`}>
          Código
        </label>
        <div className="gp-wheel__hex">
          <span className="gp-wheel__swatch" style={{ background: current }} aria-hidden="true" />
          <input
            id={`${id}-hex`}
            className="gp-field__control"
            value={hexText}
            maxLength={7}
            spellCheck={false}
            autoComplete="off"
            onChange={(event) => handleHexChange(event.target.value)}
            onBlur={handleHexBlur}
          />
        </div>
      </div>
    </div>
  );
}
