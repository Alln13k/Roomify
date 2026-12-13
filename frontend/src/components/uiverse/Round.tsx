/* From Uiverse.io by PriyanshuGupta28 - https://uiverse.io/PriyanshuGupta28/spicy-starfish-71
MIT License, Copyright (c) PriyanshuGupta28 (Priyanshu Gupta) */
import "./Round.css";
import { useId } from "react";
export function Round({
  label,
  value,
  change,
  disabled = false,
}: {
  label: string;
  value: boolean;
  change: (v: boolean) => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="rmx-Round">
      <span className="checkbox-wrapper">
        <input
          id={id}
          type="checkbox"
          disabled={disabled}
          checked={value}
          onChange={(e) => change(e.target.checked)}
        />
        <label aria-hidden="true" htmlFor={id}>
          <span className="tick_mark" />
        </label>
      </span>
      <label htmlFor={id}>{label}</label>
    </div>
  );
}
