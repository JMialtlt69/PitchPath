// main.ts: entry point. Finds the root element and starts the app.
import { App } from "./ui/App.js";

const root = document.getElementById("app");
if (!root) throw new Error("Missing #app element in index.html");
new App(root).start();
