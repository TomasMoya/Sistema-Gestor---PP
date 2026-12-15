import { formatCurrency } from "@/lib/format";
import type { Coins } from "@/lib/coins/coin";

interface QuickAmountChipsProps {
  /** Lo que falta para completar la meta (céntimos): los chips son fracciones de esto, no montos fijos. */
  remaining: number;
  currency: Coins;
  /** Monto actual del campo (céntimos), para resaltar el chip que coincide. */
  value: number;
  onSelect: (amount: number) => void;
}

const FRACTIONS = [0.25, 0.5, 1];

/**
 * Tres chips de monto rápido. El handoff original los fija en pesos argentinos (100.000/300.000/500.000);
 * como esta app es multi-moneda y cada meta puede tener un objetivo de cualquier tamaño, se usan
 * fracciones de "lo que falta" (25 % / 50 % / completar) en vez de montos fijos.
 */
export function QuickAmountChips({ remaining, currency, value, onSelect }: QuickAmountChipsProps) {
  return (
    <div className="gp-chips" role="group" aria-label="Montos rápidos" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", overflow: "visible" }}>
      {FRACTIONS.map((fraction) => {
        const amount = Math.round(remaining * fraction);
        const selected = Math.abs(amount - value) < 1;
        return (
          <button
            key={fraction}
            type="button"
            className="gp-chip"
            aria-pressed={selected}
            style={{ justifyContent: "center" }}
            onClick={() => onSelect(amount)}
          >
            {fraction === 1 ? "Completar" : formatCurrency(amount, currency)}
          </button>
        );
      })}
    </div>
  );
}
