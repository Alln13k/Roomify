import { uiText } from "./i18n";
import { createPortal } from "react-dom";
import {
  Children,
  isValidElement,
  useEffect,
  useRef,
  useId,
  type ReactNode,
  type ComponentProps,
} from "react";
import { X, Info } from "lucide-react";
import { sound } from "./sound";
import { displayPath } from "./display";
export function Button({
  className = "",
  type = "button",
  children,
  title,
  ...rest
}: ComponentProps<"button">) {
  const content = Children.toArray(children);
  const icon =
    content.length === 1 &&
    isValidElement(content[0]) &&
    content[0].type !== Clip;
  return (
    <button
      type={type}
      title={title ?? rest["aria-label"]}
      data-icon={icon}
      className={("btn " + className).trim()}
      {...rest}
    >
      {children}
    </button>
  );
}
export function Toast({ children }: { children: ReactNode }) {
  const host = document.getElementById("notices");
  const content = (
    <aside role="status" className="toast glass">
      <Info />
      <div className="grow">{children}</div>
    </aside>
  );
  return host ? createPortal(content, host) : content;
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
  const node = useRef<HTMLDialogElement>(null);
  const heading = useId();
  useEffect(() => {
    const sheet = node.current!;
    sheet.showModal();
    const first =
      sheet.querySelector<HTMLElement>("[data-initial]") ??
      sheet.querySelector<HTMLElement>("input:not([type=checkbox])");
    first?.focus({ preventScroll: true });
    sound(title === uiText("commandes") ? "palette" : "ouvrir");
    return () => {
      sheet.close();
      sound("fermer");
    };
  }, [title]);
  return (
    <dialog
      ref={node}
      className={"sheet " + className}
      aria-labelledby={heading}
      onCancel={(e) => {
        e.preventDefault();
        if (!locked) onClose();
      }}
    >
      <header className="row">
        <h2 title={title} id={heading}>
          {title}
        </h2>
        <Button
          aria-label={uiText("fermer")}
          disabled={locked}
          onClick={onClose}
        >
          <X />
        </Button>
      </header>
      <section className="dialogBody stack">{children}</section>
    </dialog>
  );
}
export function Clip({ text }: { text: string }) {
  const label = displayPath(text);
  return (
    <span dir="auto" className="clip" title={label}>
      {label}
    </span>
  );
}
export function Skeleton() {
  return (
    <div
      className="skeletonRows"
      role="status"
      aria-label={uiText("chargement")}
    >
      <i />
      <i />
      <i />
    </div>
  );
}
