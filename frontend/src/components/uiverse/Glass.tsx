/* From Uiverse.io by SteveBloX - https://uiverse.io/SteveBloX/dangerous-warthog-85
MIT License, Copyright (c) SteveBloX (SteveBloX) */
import type { ComponentProps } from "react";
export function Glass({
  className = "",
  children,
  ...props
}: ComponentProps<"button">) {
  return (
    <button type="button" className={"rmx-glasscard " + className} {...props}>
      {children}
    </button>
  );
}
