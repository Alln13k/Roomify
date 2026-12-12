import { useEffect, useRef, type ComponentProps, type ReactNode } from "react";
import { X } from "lucide-react";

export function Button({ className = "", ...props }: ComponentProps<"button">) {
  return <button type="button" className={"button " + className} {...props} />;
}
export function Panel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <section className={"glass " + className}>{children}</section>;
}
export function Modal({
  title,
  children,
  onClose,
  locked = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  locked?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      className="glass"
      ref={ref}
      aria-labelledby="modal-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!locked) onClose();
      }}
    >
      <header>
        <h2 id="modal-title">{title}</h2>
        <Button disabled={locked} aria-label="Fermer" onClick={onClose}>
          <X />
        </Button>
      </header>
      {children}
    </dialog>
  );
}
export function Badge({ children }: { children: ReactNode }) {
  return <span className="badge">{children}</span>;
}
export function Toast({ children }: { children: ReactNode }) {
  return (
    <div role="status" className="toast">
      {children}
    </div>
  );
}
export function Field(props: ComponentProps<"input">) {
  return <input {...props} />;
}
export function Menu({
  options,
  selected,
  onSelect,
  label,
}: {
  options: readonly string[];
  selected: string;
  onSelect: (value: string) => void;
  label: string;
}) {
  return (
    <div className="options" role="group" aria-label={label}>
      {options.map((option) => (
        <Button
          key={option}
          aria-pressed={option === selected}
          onClick={() => onSelect(option)}
        >
          {option}
        </Button>
      ))}
    </div>
  );
}
