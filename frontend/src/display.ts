import { uiText } from "./i18n";
export const displayPath = (s: string = "") =>
  s.startsWith("\\\\?\\UNC\\")
    ? "\\\\" + s.slice(8)
    : s.startsWith("\\\\?\\")
      ? s.slice(4)
      : s;
export const localDate = (s: string = "") =>
  s
    ? new Date(s.includes("T") ? s : s.replace(" ", "T") + "Z").toLocaleString(
        "fr-FR",
      )
    : uiText("date_inconnue");
export const channel = (version: string) =>
  version.includes("-rc.")
    ? uiText("pre_release_rc") + version.split("-rc.")[1]
    : version.includes("-")
      ? "Pré-release de validation"
      : uiText("stable");
export const failure = (e: unknown): { message: string; code: string } =>
  typeof e === "object" && e !== null && "message" in e && "code" in e
    ? { message: String(e.message), code: String(e.code) }
    : {
        message: typeof e === "string" ? e : uiText("operation_impossible"),
        code: uiText("indisponible_2"),
      };
