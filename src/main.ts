import { createApp } from "vue";
import App from "./App.vue";
import { revealDirective, tactileDirective } from "./directives/interaction";
import "@ui-sdk/core/web.css";
import "./styles/portfolio-base.css";
import "./styles/system-effects.css";
import "./styles/media-telemetry.css";
import "./styles/collections.css";
import "./styles/responsive.css";
import "./styles/portfolio-flow.css";
import "./styles/chapters.css";
import "./styles/portfolio-rest.css";
import "./styles/portfolio-overrides.css";
import "./styles/portfolio-redesign.css";
import "./styles/ocean-theme.css";

window.history.scrollRestoration = "manual";

let initialTheme: "space" | "ocean" = "space";
try {
  const savedTheme = localStorage.getItem("vireon-theme");
  initialTheme = savedTheme === "ocean" || savedTheme === "liquid" ? "ocean" : "space";
} catch {
  // Default to the original space experience when storage is unavailable.
}

document.documentElement.dataset.theme = initialTheme;
document.documentElement.style.colorScheme = "dark";
document.body.dataset.theme = initialTheme;

const app = createApp(App);
app.directive("tactile", tactileDirective);
app.directive("reveal", revealDirective);
app.mount("#app");
