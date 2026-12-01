(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const springs = new WeakMap();
  function move(element, angle, impulse = 0) {
    if (!element || reduced.matches) return;
    let state = springs.get(element);
    if (!state) {
      state = { x: 0, v: 0, frame: 0 };
      springs.set(element, state);
    }
    state.target = angle;
    state.v += impulse;
    if (state.frame) return;
    let last = performance.now();
    function step(now) {
      const dt = Math.min((now - last) / 1000, 0.032);
      last = now;
      state.v += ((state.target - state.x) * 220 - state.v * 22) * dt;
      state.x += state.v * dt;
      const settled = Math.abs(state.v) + Math.abs(state.x - state.target) < 0.02;
      if (settled) state.x = state.target;
      element.style.setProperty("--angle", state.x + "deg");
      state.frame = settled || !element.isConnected ? 0 : requestAnimationFrame(step);
    }
    state.frame = requestAnimationFrame(step);
  }

  function decorate() {
    const logo = document.querySelector(".radar-dial-template")?.content.querySelector("svg");
    const lens = document.querySelector('label[for="__search"] svg');
    if (!logo || !lens) return;
    for (const label of document.querySelectorAll("label.md-nav__link[for]")) {
      if (label.querySelector("svg.radar-dial")) continue;
      const dial = logo.cloneNode(true);
      dial.classList.add("radar-dial");
      label.prepend(dial);
    }
    const search = document.querySelector(".md-search__button");
    if (search && !search.querySelector("svg")) search.prepend(lens.cloneNode(true));
    const article = document.querySelector(".md-typeset:has(#field-notes)");
    if (!article || article.querySelector(".radar-filter")) return;
    const field = document.createElement("label");
    field.className = "radar-filter";
    const input = document.createElement("input");
    input.type = "search";
    input.placeholder = "Find a note by title or topic";
    input.setAttribute("aria-label", input.placeholder);
    const count = document.createElement("span");
    count.setAttribute("role", "status");
    field.append(lens.cloneNode(true), input, count);
    article.querySelector("h2").before(field);
    input.addEventListener("input", () => {
      let matches = 0;
      const query = input.value.trim().toLowerCase();
      for (const heading of article.querySelectorAll("h2")) {
        const list = heading.nextElementSibling;
        let visible = 0;
        for (const row of list.children) {
          row.hidden = !(heading.textContent + " " + row.textContent).toLowerCase().includes(query);
          if (!row.hidden) visible++;
        }
        list.hidden = heading.hidden = visible === 0;
        matches += visible;
      }
      count.textContent = query ? matches + (matches === 1 ? " note" : " notes") : "";
      move(field.querySelector(".sweep"), query ? 55 : 0, 160);
    });
  }
  if (typeof document$ !== "undefined") document$.subscribe(decorate);
  decorate();
  document.addEventListener("change", event => {
    if (event.target.matches(".md-nav__toggle")) {
      move(event.target.nextElementSibling?.querySelector(".needle"), event.target.checked ? 75 : 0);
    }
  });
  const tile = ".md-typeset:has(#field-notes) h2 + ul > li";
  for (const name of ["pointermove", "pointerdown", "pointerup", "pointerout", "pointercancel"]) {
    document.addEventListener(name, event => {
      const row = event.target.closest?.(tile);
      if (!row || (name === "pointerout" && row.contains(event.relatedTarget))) return;
      const rect = row.getBoundingClientRect();
      const tilt = (event.clientX - rect.left) / rect.width - 0.5;
      move(row, name === "pointerdown" ? -4 : name === "pointermove" && event.pointerType === "mouse" ? 8 * tilt : 0);
    });
  }
})();
