/* From Uiverse.io by elijahgummer - https://uiverse.io/elijahgummer/unlucky-rattlesnake-65
MIT License, Copyright (c) elijahgummer (Elijah W Gummer) */
import { Code2 as Github, Star as Icon } from "lucide-react";
import { invoke } from "@tauri-apps/api/core";
import { useState } from "react";
export function Star() {
  const [err, set] = useState(false);
  return (
    <>
      <button
        type="button"
        className="rmx-star"
        onClick={() => void invoke("open_repository").catch(() => set(true))}
      >
        <Github />
        Mettre une étoile sur GitHub
        <Icon />
      </button>
      {err && (
        <p role="alert">
          Ouverture impossible · https://github.com/Alln13k/Roomify
        </p>
      )}
    </>
  );
}
