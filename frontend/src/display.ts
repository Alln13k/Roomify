import { locale } from "./i18n";
import { uiText } from "./i18n";
export const displayPath = (s: string = "") =>
  s.startsWith("\\\\?\\UNC\\")
    ? "\\\\" + s.slice(8)
    : s.startsWith("\\\\?\\")
      ? s.slice(4)
      : s;
// Creating a formatter for each message is particularly costly on WebKit.
const clock = new Intl.DateTimeFormat(locale, {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});
export function localDate(s = "") {
  if (!s) return uiText("date_inconnue");
  const date = new Date(s.includes("T") ? s : s.replace(" ", "T") + "Z");
  return Number.isNaN(date.getTime())
    ? uiText("date_inconnue")
    : clock.format(date);
}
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
