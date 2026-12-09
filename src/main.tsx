import { render } from "solid-js/web";

import "@fontsource-variable/ibm-plex-sans/wght.css";
import "@fontsource-variable/ibm-plex-sans/wght-italic.css";
import "@fontsource/ibm-plex-sans-arabic/400.css";
import "@fontsource/ibm-plex-sans-arabic/600.css";
import "@fontsource/ibm-plex-sans-arabic/700.css";
import "./styles.css";

import { App } from "./App.tsx";

// never inside another site's frame: a page there could trick a click on
// Send or Delete (the host also sends frame-ancestors 'none')
if (window.top !== window.self) {
  document.getElementById("root")!.textContent = "Zrzur Hooks cannot be opened inside another page.";
} else {
  render(() => <App />, document.getElementById("root")!);
}
