import { defineConfig } from "builtwright";

export default defineConfig({
  // How agents and CI start the app. A server already running at `url` is reused.
  app: { command: "npm run start", url: "http://127.0.0.1:8081" },
  // App code: a change to these files needs a flow change too (see `npx builtwright check`).
  coverage: { include: ["index.html", "index.js", "index.css", "PROJECTS.js", "PROFILE.js", "projects/**", "starship.html", "starship/**", "resume-portrait.*", "images/bryceProfile*.png"] },
});
