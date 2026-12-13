/* From Uiverse.io by andrew-manzyk - https://uiverse.io/andrew-manzyk/young-walrus-64
MIT License, Copyright (c) andrew-manzyk (Andrew Manzyk) */
import { uiText } from "./../../i18n";
import "./AI.css";
import { useId } from "react";
export function AI({
  small = false,
  calm = false,
  plain = false,
}: {
  small?: boolean;
  calm?: boolean;
  plain?: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  return (
    <div aria-hidden className="rmx-AI" data-small={small} data-calm={calm}>
      <div
        className="loader"
        style={
          { "--mask": "url(#" + uid + "-1clipping)" } as React.CSSProperties
        }
      >
        <svg width="100" height="100" viewBox="0 0 100 100">
          <defs>
            <mask id={uid + "-1clipping"} data-key="clipping">
              <polygon points="0,0 100,0 100,100 0,100" fill="black"></polygon>
              <polygon points="25,25 75,25 50,75" fill="white"></polygon>
              <polygon points="50,25 75,75 25,75" fill="white"></polygon>
              <polygon points="35,35 65,35 50,65" fill="white"></polygon>
              <polygon points="35,35 65,35 50,65" fill="white"></polygon>
              <polygon points="35,35 65,35 50,65" fill="white"></polygon>
              <polygon points="35,35 65,35 50,65" fill="white"></polygon>
            </mask>
          </defs>
        </svg>
        <div className="box"></div>
      </div>
      {!plain && <b>{uiText("r")}</b>}
    </div>
  );
}
