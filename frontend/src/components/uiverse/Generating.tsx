/* From Uiverse.io by dexter-st - https://uiverse.io/dexter-st/bright-lizard-8
MIT License, Copyright (c) dexter-st */
import "./Generating.css";
export function Generating() {
  return (
    <span className="rmx-Generating" aria-label="Réflexion…">
      <span className="loader-wrapper" aria-hidden>
        {Array.from("Réflexion…").map((l, i) => (
          <span className="loader-letter" key={i}>
            {l}
          </span>
        ))}
      </span>
    </span>
  );
}
