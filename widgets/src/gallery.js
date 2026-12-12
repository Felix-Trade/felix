/* Local design preview. No bridge calls, simulated transactions, or stored user preferences. */
(function () {
  "use strict";
  document.querySelector("main").classList.add("ready");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const fine = matchMedia("(hover: hover) and (pointer: fine)");
  const themes = document.querySelector(".themes");
  const button = themes.querySelector("summary");
  const choices = themes.querySelectorAll("[data-theme-choice]");
  function dismiss() { themes.open = false; button.focus(); }
  themes.addEventListener("keydown", event => {
    if (event.key === "Escape" && themes.open) dismiss();
  });
  document.addEventListener("pointerdown", event => {
    if (!themes.contains(event.target)) themes.open = false;
  });
  themes.addEventListener("focusout", event => {
    if (event.relatedTarget && !themes.contains(event.relatedTarget)) themes.open = false;
  });
  choices.forEach(choice => choice.addEventListener("click", () => {
    document.documentElement.dataset.theme = choice.dataset.themeChoice;
    const label = button.querySelector(".theme-name");
    label.textContent = choice.textContent;
    choices.forEach(other => other.setAttribute("aria-pressed", String(other === choice)));
    if (!reduced.matches) label.animate([{ opacity: .65, transform: "translateY(2px)" }, { opacity: 1, transform: "none" }], 180);
    dismiss();
  }));

  function art(card) {
    card.classList.add("fx-art");
    // Move the backing plane, keeping chart coordinates, numbers and type sharp.
    const plane = document.createElement("div");
    plane.className = "fx-plane";
    plane.setAttribute("aria-hidden", "true");
    card.prepend(plane);
    let frame = 0;
    function leave() {
      cancelAnimationFrame(frame);
      card.classList.remove("tracking");
    }
    card.addEventListener("pointermove", event => {
      if (reduced.matches || !fine.matches || event.pointerType !== "mouse") return leave();
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = card.parentElement.getBoundingClientRect();
        const x = event.clientX - r.left, y = event.clientY - r.top;
        card.style.setProperty("--pitch", (0.5 - y / r.height) * 1.6 + "deg");
        card.style.setProperty("--yaw", (x / r.width - .5) * 2.2 + "deg");
        card.style.setProperty("--mx", x + "px");
        card.style.setProperty("--my", y + "px");
        card.classList.add("tracking");
      });
    });
    card.addEventListener("pointerleave", leave);
    card.addEventListener("pointercancel", leave);
  }
  document.querySelectorAll("#w-market .fx-card, #w-prediction .fx-card, #w-backtest .fx-card").forEach(art);

  // A real view preference. Recompute the series, scale, legend and tooltip together.
  const backtest = document.getElementById("w-backtest");
  const compare = document.createElement("label");
  compare.className = "fx-compare";
  compare.innerHTML = '<input type="checkbox" checked aria-controls="w-backtest"><svg width="17" height="17" viewBox="0 0 17 17" aria-hidden="true"><path d="m4 9 3 3 6-7"/></svg>Compare with buy and hold';
  backtest.before(compare);
  compare.querySelector("input").addEventListener("change", event => {
    const source = FELIX_DEMO.backtest;
    FelixWidgets.render(backtest, "backtest", event.target.checked ? source : { ...source, benchmark: [] });
    art(backtest.querySelector(".fx-card"));
  });

  document.querySelectorAll("[data-act=stop]").forEach(stop => {
    stop.addEventListener("click", () => {
      if (stop.disabled) return;
      const label = document.createElement("span");
      label.textContent = stop.textContent;
      stop.replaceChildren(label);
      stop.dataset.armed = "";
    }, { once: true });
  });

  // Keep the local context visible even when someone jumps straight to a confirmation.
  document.querySelectorAll(".fx-actions").forEach(actions => {
    const notice = document.createElement("div");
    notice.className = "fx-local";
    notice.textContent = "Offline demo. Nothing is sent.";
    actions.before(notice);
  });

  // Invalid Enter is feedback only. No keystroke triggers confirmation or changes the disabled state.
  const preview = document.getElementById("w-order_preview");
  preview.querySelector("[data-act=review]").addEventListener("click", () => {
    const input = preview.querySelector("input");
    if (!input) return;
    const send = preview.querySelector("[data-act=send]");
    const message = document.createElement("div");
    message.id = "amount-error";
    message.className = "fx-input-error";
    message.setAttribute("role", "alert");
    message.hidden = true;
    input.parentElement.append(message);
    input.setAttribute("aria-describedby", message.id);
    let hadValue = false;
    input.addEventListener("input", () => {
      const filled = input.value.length > 0;
      if (hadValue && !filled && !reduced.matches) {
        input.animate([{ boxShadow: "inset 0 0 0 24px var(--brand-soft)" }, { boxShadow: "inset 0 0 0 0 transparent" }], 225);
      }
      hadValue = filled;
      if (!send.disabled) {
        input.removeAttribute("aria-invalid");
        message.hidden = true;
      }
    });
    input.addEventListener("keydown", event => {
      if (event.key !== "Enter" || event.isComposing || event.repeat || !send.disabled) return;
      event.preventDefault();
      if (Date.now() >= Date.parse(FELIX_DEMO.order_preview.expires_at)) return;
      input.setAttribute("aria-invalid", "true");
      message.textContent = "Enter the exact size shown above.";
      message.hidden = false;
      if (!reduced.matches) input.animate([0, -5, 4, -2, 1, 0].map(x => ({ transform: "translateX(" + x + "px)" })), 265);
    });
  }, { once: true });
})();
