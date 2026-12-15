import { Icon } from "@/components/ui/Icon";
import type { GoalIcon } from "@/lib/types";

const ICONS: { value: GoalIcon; label: string }[] = [
  { value: "directions_car", label: "Auto" },
  { value: "cottage", label: "Casa" },
  { value: "flight", label: "Viaje" },
  { value: "school", label: "Estudios" },
  { value: "health_and_safety", label: "Emergencias" },
  { value: "laptop_mac", label: "Tecnología" },
  { value: "savings", label: "Alcancía" },
];

interface GoalIconPickerProps {
  value: GoalIcon;
  onChange: (icon: GoalIcon) => void;
}

export function GoalIconPicker({ value, onChange }: GoalIconPickerProps) {
  return (
    <fieldset className="gp-goal-icons" style={{ border: 0, padding: 0, margin: 0 }}>
      <legend className="gp-field__label" style={{ padding: 0, marginBottom: "var(--space-1)" }}>
        Icono
      </legend>
      <div className="gp-goal-icons__row">
        {ICONS.map((icon) => (
          <button
            key={icon.value}
            type="button"
            className="gp-goal-icons__btn"
            aria-pressed={value === icon.value}
            aria-label={icon.label}
            onClick={() => onChange(icon.value)}
          >
            <Icon name={icon.value} filled={value === icon.value} />
          </button>
        ))}
      </div>
    </fieldset>
  );
}
