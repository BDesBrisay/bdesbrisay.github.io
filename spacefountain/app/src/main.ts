import "./styles.css";
import { App } from "./app";

const host = document.getElementById("app");
if (!host) throw new Error("Missing #app container");
new App(host).start();
