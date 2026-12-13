/* From Uiverse.io by Pradeepsaranbishnoi - https://uiverse.io/Pradeepsaranbishnoi/heavy-dragonfly-92
MIT License, Copyright (c) Pradeepsaranbishnoi (Pradeep Saran) */
import { useId, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
export type Tab = { name: string; icon?: ReactNode; count?: number };
export function Tabs({
  label,
  items,
  index,
  onChange,
  disabled = false,
  icons = false,
}: {
  label: string;
  items: Tab[];
  index: number;
  onChange: (i: number) => void;
  disabled?: boolean;
  icons?: boolean;
}) {
  const id = useId();
  const reduced = useReducedMotion();
  return (
    <div className="rmx-tabs" role="group" aria-label={label}>
      {items.map(({ name, count, icon }, i) => (
        <button
          type="button"
          disabled={disabled}
          title={name}
          aria-label={name}
          aria-pressed={i === index}
          key={name}
          onKeyDown={(e) => {
            if (["ArrowRight", "ArrowLeft"].includes(e.key)) {
              e.preventDefault();
              const n =
                (i + (e.key === "ArrowRight" ? 1 : -1) + items.length) %
                items.length;
              onChange(n);
              (
                e.currentTarget.parentElement?.children[n] as HTMLElement
              ).focus();
            }
          }}
          onClick={() => onChange(i)}
        >
          {i === index && (
            <motion.i
              aria-hidden
              layoutId={reduced ? undefined : id}
              transition={{ duration: 0.18 }}
            />
          )}
          {icon}
          {!icons && <span>{name}</span>}
          {!!count && <b>{count}</b>}
        </button>
      ))}
    </div>
  );
}
