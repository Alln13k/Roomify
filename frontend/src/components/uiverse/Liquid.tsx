/* From Uiverse.io by ShaikhWahid99 - https://uiverse.io/ShaikhWahid99/warm-emu-89
MIT License, Copyright (c) ShaikhWahid99 */
import { uiText } from "./../../i18n";
import "./Liquid.css";
export function Liquid({ percent }: { percent?: number }) {
  return (
    <div className="rmx-Liquid">
      <div className="liquid-loader">
        <div className="loading-text">
          {uiText("telechargement_2")}
          {[1, 2, 3].map((n) => (
            <span className="dot" key={n}>
              .
            </span>
          ))}
        </div>
        <div
          className="loader-track"
          role="progressbar"
          aria-label={uiText("telechargement_2")}
          aria-valuenow={percent}
          aria-valuemax={100}
          aria-valuemin={0}
        >
          {percent != null && (
            <div className="liquid-fill" style={{ width: percent + "%" }} />
          )}
        </div>
      </div>
    </div>
  );
}
