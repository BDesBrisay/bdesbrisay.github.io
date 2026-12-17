(() => {
  const scriptUrl = document.currentScript.src;
  const photos = {
    smiling: new URL("images/bryceProfile5.png", scriptUrl).href,
    alternate: new URL("images/bryceProfile6.png", scriptUrl).href,
  };
  const preferenceKey = "resume-portrait";

  function preferredPhoto() {
    try {
      return localStorage.getItem(preferenceKey) === "alternate" ? "alternate" : "smiling";
    } catch {
      return "smiling";
    }
  }

  customElements.define("resume-portrait", class extends HTMLElement {
    connectedCallback() {
      const image = this.querySelector("img");
      if (!image || this.querySelector("button")) return;

      const button = document.createElement("button");
      button.type = "button";
      button.title = "Switch photo";
      const badge = document.createElement("span");
      badge.setAttribute("aria-hidden", "true");
      badge.textContent = this.hasAttribute("show-label") ? "Switch photo" : "⇄";
      button.append(badge);

      let current = preferredPhoto();
      const render = () => {
        if (image.src !== photos[current]) image.src = photos[current];
        button.setAttribute("aria-label", current === "smiling"
          ? "Switch photo to alternate portrait"
          : "Switch photo to smiling portrait");
      };

      button.addEventListener("click", () => {
        current = current === "smiling" ? "alternate" : "smiling";
        try {
          localStorage.setItem(preferenceKey, current);
        } catch {
          // The switch also works when the browser blocks storage.
        }
        render();
      });

      render();
      this.append(button);
    }
  });
})();
