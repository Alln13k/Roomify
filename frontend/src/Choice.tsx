import { uiText } from "./i18n";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { CardMenu } from "./components/uiverse/CardMenu";
import { ChevronDown, Check, CircleDot } from "lucide-react";
import { Button, Clip } from "./ui";
import { sound } from "./sound";
export type Option = {
  value: string;
  label: string;
  disabled?: boolean;
  group?: string;
  detail?: string;
  badge?: string;
  icon?: ReactNode;
};
export function Choice({
  label,
  value,
  items,
  onChange,

  disabled,
  icon,
  children,
}: {
  label: string;
  value: string;
  items: Option[];
  onChange: (s: string) => void;

  disabled?: boolean;
  icon?: ReactNode;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null),
    anchor = useRef<HTMLButtonElement>(null),
    id = useId();
  const [open, set] = useState(false),
    [q, search] = useState(""),
    [index, move] = useState(0);
  const selected = items.find((i) => i.value === value)?.label || label;
  const list = items.filter((i) =>
    i.label.toLowerCase().includes(q.toLowerCase()),
  );
  function close() {
    set(false);
    ref.current?.hidePopover?.();
    anchor.current?.focus();
    sound("fermer");
  }
  function show() {
    if (open) return close();
    search("");
    move(
      Math.max(
        0,
        items.findIndex((i) => i.value === value),
      ),
    );

    set(true);
    sound("ouvrir");
  }
  useEffect(() => {
    const el = ref.current,
      button = anchor.current;
    if (!el || !button || !open) return;
    el.showPopover?.();
    const position = () => {
      const r = button.getBoundingClientRect();
      const top = r.top > innerHeight / 2;
      el.style.left =
        Math.max(8, Math.min(innerWidth - el.offsetWidth - 8, r.left)) + "px";
      el.style.maxHeight =
        Math.min(360, (top ? r.top : innerHeight - r.bottom) - 16) + "px";
      el.style.top = top ? "auto" : r.bottom + 4 + "px";
      el.style.bottom = top ? innerHeight - r.top + 4 + "px" : "auto";
    };
    position();
    window.addEventListener("scroll", position, true);
    (el.querySelector<HTMLElement>('input,[role="listbox"]') ?? el).focus();
    const outside = (e: Event) => {
      if (!el.contains(e.target as Node) && !button.contains(e.target as Node))
        set(false);
    };
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("focusin", outside);
    window.addEventListener("resize", position);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("focusin", outside);
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
    };
  }, [open]);
  useEffect(() => {
    if (open)
      document
        .getElementById(id + index)
        ?.scrollIntoView?.({ block: "nearest" });
  }, [index, open, id]);
  function pick(i: Option) {
    if (!i.disabled) {
      onChange(i.value);
      close();
    }
  }
  return (
    <>
      <Button
        className="choice"
        ref={anchor}
        role="combobox"
        value={value}
        aria-label={label}
        aria-controls={id}
        aria-expanded={open}
        title={label + " · " + selected}
        disabled={disabled}
        onClick={show}
        onKeyDown={(e) => {
          if (["ArrowDown", "ArrowUp"].includes(e.key)) {
            e.preventDefault();
            show();
          }
        }}
      >
        {icon ?? <CircleDot />}
        <Clip text={selected} />
        <ChevronDown />
      </Button>
      {open && (
        <div
          className="choices glass stack"
          popover={
            typeof HTMLElement.prototype.showPopover === "function"
              ? "manual"
              : undefined
          }
          ref={ref}
          tabIndex={-1}
          onKeyDown={(e) => {
            const k = e.key;
            if (k === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              close();
              return;
            }
            if ((e.target as HTMLElement).closest("button")) return;
            if (
              !list.length ||
              (e.target instanceof HTMLInputElement &&
                (k === "Home" || k === "End"))
            )
              return;
            if (
              (k === "Enter" ||
                (k === " " && !(e.target instanceof HTMLInputElement))) &&
              list[index]
            )
              pick(list[index]);
            else if (k === "Home") move(0);
            else if (k === "End") move(list.length - 1);
            else if (k === "ArrowDown" || k === "ArrowUp")
              move(
                (index + (k === "ArrowDown" ? 1 : -1) + list.length) %
                  Math.max(1, list.length),
              );
            else return;
            e.preventDefault();
          }}
        >
          <CardMenu>
            {items.length > 20 && (
              <input
                type="search"
                aria-label={uiText("filtrer") + label}
                placeholder={uiText("rechercher_2")}
                value={q}
                onChange={(e) => {
                  search(e.target.value);
                  move(0);
                }}
              />
            )}
            <div
              id={id}
              role="listbox"
              tabIndex={-1}
              aria-label={label}
              aria-activedescendant={list[index] ? id + index : undefined}
            >
              {list.map((i, n) => (
                <div key={i.value}>
                  {i.group && i.group !== list[n - 1]?.group && (
                    <small>{i.group}</small>
                  )}
                  <Button
                    tabIndex={-1}
                    role="option"
                    aria-label={
                      i.detail && i.badge
                        ? i.label + " · " + i.detail + " · " + i.badge
                        : i.label
                    }
                    value={i.value}
                    aria-selected={value === i.value}
                    id={id + n}
                    disabled={i.disabled}
                    className={index === n ? "highlight" : ""}
                    onClick={() => pick(i)}
                  >
                    {i.icon ?? <CircleDot />}
                    <span className="grow" title={i.label}>
                      <span className="optionName">{i.label}</span>
                      {i.detail && <small title={i.detail}>{i.detail}</small>}
                    </span>
                    {i.badge && <small className="count">{i.badge}</small>}
                    {value === i.value && <Check />}
                  </Button>
                </div>
              ))}
              {!list.length && <p>{uiText("aucun_resultat")}</p>}
            </div>
            {children}
          </CardMenu>
        </div>
      )}
    </>
  );
}
