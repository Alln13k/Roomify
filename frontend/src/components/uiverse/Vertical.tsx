/* From Uiverse.io by Smit-Prajapati - https://uiverse.io/Smit-Prajapati/quick-panther-98
MIT License, Copyright (c) Smit-Prajapati (Smit Prajapati) */
import { useId } from "react";
import { motion, useReducedMotion } from "motion/react";
export function Vertical({
  options,
  value,
  choose,
  label,
  colors,
}: {
  options: string[];
  value: string;
  choose: (s: string) => void;
  label: string;
  colors?: (s: string) => string;
}) {
  const uid = useId();
  const reduced = useReducedMotion();
  return (
    <div className="rmx-vertical" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          type="button"
          key={option}
          aria-pressed={option === value}
          onClick={() => choose(option)}
        >
          {option === value && (
            <motion.i
              layoutId={reduced ? undefined : uid}
              transition={{ duration: 0.2 }}
            />
          )}
          {colors && <b style={{ background: colors(option) }} />}
          {option}
        </button>
      ))}
    </div>
  );
}
