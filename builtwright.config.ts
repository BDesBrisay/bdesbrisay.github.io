import { defineConfig } from "builtwright";

export default defineConfig({
  // How agents and CI start the app. A server already running at `url` is reused.
  app: { command: "npm run start", url: "http://127.0.0.1:8081" },
  // On a Mac the flows draw with the graphics card, as visitors do. SOFTWARE_GL=1 draws without one: slower, and the gallery then leaves its traced light out.
  playwright: process.platform === "darwin" && !process.env.SOFTWARE_GL ? { use: { launchOptions: { args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] } } } : {},
  // App code: a change to these files needs a flow change too (see `npx builtwright check`).
  coverage: { include: ["index.html", "particles.html", "index.js", "index.css", "PROJECTS.js", "PROFILE.js", "gallery.html", "gallery-room/**", "projects/**", "starship.html", "starship/**", "images/bryceProfile*.png"] },
});
