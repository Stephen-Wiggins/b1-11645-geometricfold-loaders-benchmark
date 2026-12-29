import { LocaleProvider } from "./Locale";
import { createRoot } from "react-dom/client";
import { Showcase } from "./ShowcaseGrid";
import "./styles.css";
createRoot(document.getElementById("root")!).render(
  <LocaleProvider>
    <Showcase />
  </LocaleProvider>,
);
