import "@fontsource-variable/jetbrains-mono/index.css";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter/index.css";
import "./tokens.css";
import "./global.css";
import "./studio.css";
import "./i18n";
import { App } from "./App";
createRoot(document.getElementById("root")!).render(<App />);
