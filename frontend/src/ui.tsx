import { createPortal } from "react-dom";
import {
  useEffect,
  useId,
  useRef,
  type ComponentProps,
  type ReactNode,
} from "react";
import { X, Info } from "lucide-react";
import { sound } from "./sound";
export function Button({
  className = "",
  type = "button",
  ...props
}: ComponentProps<"button">) {
  return <button type={type} className={"btn " + className} {...props} />;
}
export function Toast({ children }: { children: ReactNode }) {
  const toast = (
    <div className="toast glass row" role="status">
      <Info />
      {children}
    </div>
  );
  const host = document.getElementById("notices");
  return host ? createPortal(toast, host) : toast;
}
export function Modal({
  title,
  onClose,
  locked,
  children,
  className = "",
}: {
  title: string;
  onClose: () => void;
  locked?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    id = useId();
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    d.querySelector<HTMLElement>("[data-initial]")?.focus({
      preventScroll: true,
    });
    sound(title === "Commandes" ? "palette" : "ouvrir");
    return () => {
      d.close();
      sound("fermer");
    };
  }, [title]);
  return (
    <dialog
      className={"glass " + className}
      aria-labelledby={id}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        if (!locked) onClose();
      }}
    >
      <header className="row">
        <h2 className="grow" id={id}>
          {title}
        </h2>
        <Button disabled={locked} onClick={onClose} aria-label="Fermer">
          <X />
        </Button>
      </header>
      <div className="dialogBody stack">{children}</div>
    </dialog>
  );
}
export function Clip({ text }: { text: string }) {
  return (
    <span title={text} className="clip">
      {text}
    </span>
  );
}
