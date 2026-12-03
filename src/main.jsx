

import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import { preloadRoute } from "./pages/blog/lazyRoutes";
import "./index.css";
import "@fontsource-variable/plus-jakarta-sans";
import { initPwa } from "./pwa";
import "@fontsource/poppins/300.css";
import "@fontsource/poppins/400.css";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import "@fontsource/poppins/700.css";

initPwa();

const container = document.getElementById("root");
const start = () =>
  ReactDOM.createRoot(container).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );

// Pages prerendered at build time (scripts/prerender.mjs) arrive with
// readable content already in #root. Fetch that route's code first so the
// app takes over in one step rather than via a loading spinner; never wait
// long, and never fail to start.
if (container.hasAttribute("data-prerendered")) {
  Promise.race([
    preloadRoute(window.location.pathname),
    new Promise((resolve) => setTimeout(resolve, 3000)),
  ])
    .catch(() => {})
    .then(start);
} else {
  start();
}

import "@fontsource/roboto/400.css";
import "@fontsource/roboto/600.css";
import "@fontsource/open-sans/400.css";
import "@fontsource/open-sans/600.css";
import "@fontsource/montserrat/400.css";
import "@fontsource/montserrat/600.css";
import "@fontsource/raleway/400.css";
import "@fontsource/raleway/600.css";
