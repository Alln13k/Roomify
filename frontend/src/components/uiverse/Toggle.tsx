/* From Uiverse.io by TCdesign-dev - https://uiverse.io/TCdesign-dev/strange-zebra-89
MIT License, Copyright (c) TCdesign-dev (Custyyyy) */
import "./Toggle.css";
import { useId } from "react";
export function Toggle({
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
    <div className="rmx-Toggle">
      <span className="check">
        <input
          id={id}
          type="checkbox"
          role="switch"
          aria-checked={value}
          disabled={disabled}
          checked={value}
          onChange={(e) => change(e.target.checked)}
        />
        <label aria-hidden="true" htmlFor={id}></label>
      </span>
      <label htmlFor={id}>{label}</label>
    </div>
  );
}
