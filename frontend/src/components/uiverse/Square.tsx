/* From Uiverse.io by chase2k25 - https://uiverse.io/chase2k25/perfect-swan-88
MIT License, Copyright (c) chase2k25 (chandu.exe) */
import { useId } from "react";
export function Square({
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
    <div className="rmx-Square">
      <span className="squared">
        <input
          id={id}
          type="checkbox"
          disabled={disabled}
          checked={value}
          onChange={(e) => change(e.target.checked)}
        />
        <span aria-hidden="true">
          <span>✓</span>
        </span>
      </span>
      <label htmlFor={id}>{label}</label>
    </div>
  );
}
