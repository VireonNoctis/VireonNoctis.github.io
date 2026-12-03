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

document.documentElement.dataset.theme = "nothing";
document.documentElement.style.colorScheme = "dark";
document.body.dataset.theme = "nothing";

const app = createApp(App);
app.directive("tactile", tactileDirective);
app.directive("reveal", revealDirective);
app.mount("#app");
