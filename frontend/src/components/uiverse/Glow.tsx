/* From Uiverse.io by mrhyddenn - https://uiverse.io/mrhyddenn/moody-badger-62
MIT License, Copyright (c) mrhyddenn */
import type { ComponentProps } from "react";
export function Glow({
  className = "",
  children,
  ...props
}: ComponentProps<"button">) {
  return (
    <button type="button" className={"rmx-glow " + className} {...props}>
      {children}
    </button>
  );
}
