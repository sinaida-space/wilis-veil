(() => {
  const table = document.querySelector(".ed-table [data-mt]");
  if (!table) return;

  const find = (selector) => table.querySelector(selector);
  const desk = find(".mt-desk");
  const stage = find("[data-mt-stage]");
  const base = find("[data-mt-base]");
  const overlay = find("[data-mt-over]");
  const loupe = find("[data-mt-lens]");
  const loupeBase = find("[data-mt-lens-base]");
  const loupeOverlay = find("[data-mt-lens-over]");
  const loupeButton = find("[data-mt-loupe]");
  const marker = find("[data-mt-marker]");
  const caption = find("[data-mt-caption]");
  const compareControls = find("[data-mt-compare]");
  const compareButton = find("[data-mt-toggle]");
  const registration = find("#mt-registration");
  const comparisonCredit = find("[data-mt-overlay-credit]");
  const noteButtons = find("[data-mt-notes]");
  const notePanel = find("[data-mt-note]");
  const sheet = find("#mt-sheet");
  const zoom = find("#mt-zoom");
  const opacity = find("#mt-opacity");
  const offsetX = find("#mt-offset-x");
  const offsetY = find("#mt-offset-y");
  const overlayScale = find("#mt-scale");

  const objects = new Map(Array.from(table.querySelectorAll("[data-mt-object]"), (card) => [
    card.id,
    {
      image: card.querySelector("img"),
      title: card.querySelector("h4"),
      credit: card.querySelector("[data-mt-credit]").textContent,
      notes: Array.from(card.querySelectorAll("[data-mt-point]"), (label) => ({
        label: label.textContent,
        text: label.nextElementSibling,
        point: label.dataset.mtPoint.split(" ").map(Number)
      }))
    }
  ]));

  const nypl = "print-grisi-nypl";
  const darmstadt = "print-grisi-darmstadt";
  // Plate landmarks approximate the registration of the cropped scan over the full sheet.
  const plate = { left: .098, top: .106, width: .782, height: .752 };
  const reversePlate = {
    left: -plate.left / plate.width,
    top: -plate.top / plate.height,
    width: 1 / plate.width,
    height: 1 / plate.height
  };

  let current = objects.get(sheet.value);
  let paired = null;
  let loupeOn = false;
  let overlayOn = false;
  let activeNote = null;
  let drag = null;
  let frame = 0;
  let panX = 0;
  let panY = 0;
  let lensX = .5;
  let lensY = .5;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const setStage = (name, value, unit = "px") => {
    stage.style.setProperty("--mt-" + name, value + unit);
  };

  function updateRange(input, value) {
    input.value = value;
    const percent = input.valueAsNumber;
    find('[data-mt-value="' + input.id + '"]').textContent = percent + "%";
    input.setAttribute("aria-valuetext", percent + " percent");
  }

  function render(centerNote = false) {
    const viewWidth = stage.clientWidth;
    const viewHeight = stage.clientHeight;
    if (!viewWidth || !viewHeight) return;

    const scannedWidth = Number(current.image.getAttribute("width"));
    const scannedHeight = Number(current.image.getAttribute("height"));
    const fit = Math.min((viewWidth - 32) / scannedWidth, (viewHeight - 32) / scannedHeight);
    const scale = fit * zoom.valueAsNumber / 100;
    const w = scannedWidth * scale;
    const h = scannedHeight * scale;
    const limitX = Math.max(0, (w - viewWidth) / 2);
    const limitY = Math.max(0, (h - viewHeight) / 2);
    if (centerNote && activeNote) {
      panX = (.5 - activeNote.point[0] / 100) * w;
      panY = (.5 - activeNote.point[1] / 100) * h;
    }
    panX = clamp(panX, -limitX, limitX);
    panY = clamp(panY, -limitY, limitY);
    const x = (viewWidth - w) / 2 + panX;
    const y = (viewHeight - h) / 2 + panY;

    setStage("x", x);
    setStage("y", y);
    setStage("w", w);
    setStage("h", h);
    stage.toggleAttribute("data-pan", !loupeOn && (limitX > 0 || limitY > 0));

    if (loupeOn) {
      // Keep the sampled point within the visible part of the sheet.
      const sampleX = clamp(lensX * viewWidth, Math.max(0, x), Math.min(viewWidth, x + w));
      const sampleY = clamp(lensY * viewHeight, Math.max(0, y), Math.min(viewHeight, y + h));
      lensX = sampleX / viewWidth;
      lensY = sampleY / viewHeight;
      setStage("lens-x", sampleX);
      setStage("lens-y", sampleY);
      setStage("lens-radius", clamp(viewWidth * .27, 92, 176) / 2);
    }

    if (overlayOn) {
      const match = sheet.value === nypl ? plate : reversePlate;
      const resize = overlayScale.valueAsNumber / 100;
      setStage("over-x", match.left * 100 + (1 - resize) * match.width * 50 + offsetX.valueAsNumber, "%");
      setStage("over-y", match.top * 100 + (1 - resize) * match.height * 50 + offsetY.valueAsNumber, "%");
      setStage("over-w", match.width * resize * 100, "%");
      setStage("over-h", match.height * resize * 100, "%");
      setStage("opacity", opacity.valueAsNumber / 100, "");
    }

    if (activeNote) {
      setStage("point-x", activeNote.point[0], "%");
      setStage("point-y", activeNote.point[1], "%");
    }
  }

  function queueRender() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      render();
      if (pairWrap && !pairWrap.hidden) pairRenders.forEach((fn) => fn());
    });
  }

  function setLoupe(enabled) {
    loupeOn = enabled;
    loupe.hidden = !enabled;
    loupeButton.setAttribute("aria-pressed", String(enabled));
    stage.toggleAttribute("data-loupe", enabled);
    if (enabled) lensX = lensY = .5;
    render();
  }

  function setOverlay(enabled) {
    overlayOn = enabled && Boolean(paired);
    compareButton.setAttribute("aria-pressed", String(overlayOn));
    registration.hidden = overlay.hidden = loupeOverlay.hidden = !overlayOn;
    if (overlayOn) {
      overlay.src = loupeOverlay.src = paired.image.src;
      comparisonCredit.textContent = paired.credit + " is on top.";
    }
    render();
  }

  function alignOverlay() {
    updateRange(offsetX, 0);
    updateRange(offsetY, 0);
    updateRange(overlayScale, 100);
    render();
  }

  function selectNote(note, selectedButton) {
    activeNote = note;
    marker.hidden = !note;
    for (const button of noteButtons.children) {
      button.setAttribute("aria-pressed", String(button === selectedButton && Boolean(note)));
    }

    if (note) {
      notePanel.replaceChildren(...Array.from(note.text.childNodes, (node) => node.cloneNode(true)));
    } else {
      notePanel.replaceChildren();
    }
    render(true);
  }

  function fitSheet() {
    panX = panY = 0;
    updateRange(zoom, 100);
    render();
  }

  function selectSheet() {
    current = objects.get(sheet.value);
    paired = sheet.value === nypl ? objects.get(darmstadt) : objects.get(nypl);
    if (sheet.value !== nypl && sheet.value !== darmstadt) paired = null;
    compareControls.hidden = !paired;

    base.src = loupeBase.src = current.image.src;
    base.alt = current.image.alt;
    const title = document.createElement("i");
    title.textContent = current.title.textContent;
    title.lang = current.title.lang;
    caption.replaceChildren(title, " · " + current.credit);

    selectNote(null);
    noteButtons.replaceChildren();
    for (const note of current.notes) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = note.label;
      button.setAttribute("aria-pressed", "false");
      button.addEventListener("click", () => selectNote(activeNote === note ? null : note, button));
      noteButtons.append(button);
    }

    fitSheet();
    alignOverlay();
    setOverlay(overlayOn);
  }

  function placeLoupe(pointer) {
    const bounds = stage.getBoundingClientRect();
    lensX = clamp((pointer.clientX - bounds.left) / bounds.width, 0, 1);
    lensY = clamp((pointer.clientY - bounds.top) / bounds.height, 0, 1);
    queueRender();
  }

  stage.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    if (loupeOn) {
      placeLoupe(event);
    } else if (stage.hasAttribute("data-pan")) {
      stage.setPointerCapture(event.pointerId);
      drag = { id: event.pointerId, x: event.clientX - panX, y: event.clientY - panY };
      stage.setAttribute("data-dragging", "");
    }
  });

  stage.addEventListener("pointermove", (event) => {
    if (loupeOn && event.isPrimary) {
      placeLoupe(event);
    } else if (drag?.id === event.pointerId) {
      panX = event.clientX - drag.x;
      panY = event.clientY - drag.y;
      queueRender();
    }
  });

  stage.addEventListener("lostpointercapture", (event) => {
    if (drag?.id !== event.pointerId) return;
    drag = null;
    stage.removeAttribute("data-dragging");
  });

  const directions = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1]
  };
  stage.addEventListener("keydown", (event) => {
    const direction = directions[event.key];
    if (!direction || (!loupeOn && !stage.hasAttribute("data-pan"))) return;
    const [dx, dy] = direction;
    event.preventDefault();
    if (loupeOn) {
      lensX = clamp(lensX + dx * .035, 0, 1);
      lensY = clamp(lensY + dy * .035, 0, 1);
    } else {
      panX -= dx * 24;
      panY -= dy * 24;
    }
    render();
  });

  desk.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (loupeOn) {
      event.preventDefault();
      setLoupe(false);
    } else if (zoom.valueAsNumber > 100) {
      event.preventDefault();
      fitSheet();
    }
  });

  sheet.addEventListener("change", selectSheet);
  find("#mt-light").addEventListener("change", (event) => {
    stage.dataset.light = event.target.value;
  });

  for (const range of [zoom, opacity, offsetX, offsetY, overlayScale]) {
    range.addEventListener("input", () => {
      updateRange(range, range.valueAsNumber);
      render(range === zoom);
    });
  }

  find("[data-mt-fit]").addEventListener("click", fitSheet);
  find("[data-mt-align]").addEventListener("click", alignOverlay);
  loupeButton.addEventListener("click", () => setLoupe(!loupeOn));
  compareButton.addEventListener("click", () => setOverlay(!overlayOn));

  stage.tabIndex = 0;
  stage.setAttribute("role", "group");
  stage.setAttribute("aria-label", "Archival print viewer");
  stage.setAttribute("aria-describedby", "mt-instructions");
  table.classList.add("mt-ready");
  find("[data-mt-tools]").hidden = false;
  stage.dataset.light = find("#mt-light").value;
  selectSheet();
  updateRange(opacity, opacity.valueAsNumber);
  const observer = new ResizeObserver(queueRender);
  observer.observe(stage);

  // Pair view: two Grisi impressions side by side with independent captions, zoom controls and annotations.
  const modeBar = find("[data-mt-mode]");
  const pairWrap = find("[data-mt-pair]");
  const pairRenders = [];

  function mountPairPane(id, index) {
    const obj = objects.get(id);
    if (!obj) return;
    const zoomId = "mt-pair-zoom-" + index;
    const pane = document.createElement("div");
    pane.className = "mt-pair-pane";

    const fig = document.createElement("figure");
    const pStage = document.createElement("div");
    pStage.className = "mt-pair-stage";
    pStage.tabIndex = 0;
    pStage.setAttribute("role", "group");
    pStage.setAttribute("aria-label", obj.credit);

    const pScene = document.createElement("div");
    pScene.className = "mt-scene";
    const pImg = document.createElement("img");
    pImg.className = "mt-base";
    pImg.src = obj.image.src;
    pImg.alt = obj.image.alt;
    const pMarker = document.createElement("span");
    pMarker.className = "mt-marker";
    pMarker.setAttribute("aria-hidden", "true");
    pMarker.hidden = true;
    pScene.append(pImg, pMarker);
    pStage.append(pScene);

    const pCap = document.createElement("figcaption");
    pCap.className = "mt-view-caption";
    const pTitle = document.createElement("i");
    pTitle.textContent = obj.title.textContent;
    pTitle.lang = obj.title.lang;
    pCap.append(pTitle, " · " + obj.credit);
    fig.append(pStage, pCap);

    const controls = document.createElement("div");
    controls.className = "mt-pair-controls";

    const label = document.createElement("label");
    label.className = "mt-range-label";
    label.htmlFor = zoomId;
    const zoomOut = document.createElement("span");
    zoomOut.setAttribute("aria-hidden", "true");
    zoomOut.textContent = "100%";
    label.append("Zoom ", zoomOut);

    const range = document.createElement("input");
    range.id = zoomId;
    range.type = "range";
    range.min = "100";
    range.max = "350";
    range.step = "10";
    range.value = "100";
    range.setAttribute("aria-valuetext", "100 percent");

    const actions = document.createElement("div");
    actions.className = "mt-actions";
    const fitBtn = document.createElement("button");
    fitBtn.type = "button";
    fitBtn.textContent = "Fit sheet";
    actions.append(fitBtn);

    const noteOut = document.createElement("div");
    noteOut.className = "mt-pair-note";
    noteOut.setAttribute("aria-live", "polite");

    let pZoom = 100;
    let pPanX = 0;
    let pPanY = 0;
    let pNote = null;
    let pDrag = null;
    const noteBtns = [];

    const drawPane = (center = false) => {
      const vw = pStage.clientWidth;
      const vh = pStage.clientHeight;
      if (!vw || !vh) return;
      const sw = Number(obj.image.getAttribute("width"));
      const sh = Number(obj.image.getAttribute("height"));
      const fit = Math.min((vw - 24) / sw, (vh - 24) / sh);
      const scale = fit * pZoom / 100;
      const w = sw * scale;
      const h = sh * scale;
      const lx = Math.max(0, (w - vw) / 2);
      const ly = Math.max(0, (h - vh) / 2);
      if (center && pNote) {
        pPanX = (.5 - pNote.point[0] / 100) * w;
        pPanY = (.5 - pNote.point[1] / 100) * h;
      }
      pPanX = clamp(pPanX, -lx, lx);
      pPanY = clamp(pPanY, -ly, ly);
      pStage.style.setProperty("--mt-x", (vw - w) / 2 + pPanX + "px");
      pStage.style.setProperty("--mt-y", (vh - h) / 2 + pPanY + "px");
      pStage.style.setProperty("--mt-w", w + "px");
      pStage.style.setProperty("--mt-h", h + "px");
      pStage.toggleAttribute("data-pan", lx > 0 || ly > 0);
      if (pNote) {
        pStage.style.setProperty("--mt-point-x", pNote.point[0] + "%");
        pStage.style.setProperty("--mt-point-y", pNote.point[1] + "%");
      }
    };

    const setPaneZoom = (val, center = false) => {
      pZoom = val;
      range.value = String(val);
      zoomOut.textContent = val + "%";
      range.setAttribute("aria-valuetext", val + " percent");
      if (val === 100) { pPanX = pPanY = 0; }
      drawPane(center);
    };

    for (const note of obj.notes) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = note.label;
      btn.setAttribute("aria-pressed", "false");
      btn.addEventListener("click", () => {
        pNote = pNote === note ? null : note;
        pMarker.hidden = !pNote;
        for (const b of noteBtns) b.setAttribute("aria-pressed", String(b === btn && Boolean(pNote)));
        if (pNote) noteOut.replaceChildren(...Array.from(pNote.text.childNodes, (n) => n.cloneNode(true)));
        else noteOut.replaceChildren();
        drawPane(true);
      });
      noteBtns.push(btn);
      actions.append(btn);
    }

    range.addEventListener("input", () => setPaneZoom(range.valueAsNumber, true));
    fitBtn.addEventListener("click", () => setPaneZoom(100));
    pane.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && pZoom > 100) {
        event.preventDefault();
        setPaneZoom(100);
      }
    });
    pStage.addEventListener("pointerdown", (event) => {
      if (!event.isPrimary || event.button !== 0 || !pStage.hasAttribute("data-pan")) return;
      pStage.setPointerCapture(event.pointerId);
      pDrag = { id: event.pointerId, x: event.clientX - pPanX, y: event.clientY - pPanY };
      pStage.setAttribute("data-dragging", "");
    });
    pStage.addEventListener("pointermove", (event) => {
      if (pDrag?.id !== event.pointerId) return;
      pPanX = event.clientX - pDrag.x;
      pPanY = event.clientY - pDrag.y;
      drawPane();
    });
    pStage.addEventListener("lostpointercapture", (event) => {
      if (pDrag?.id !== event.pointerId) return;
      pDrag = null;
      pStage.removeAttribute("data-dragging");
    });
    pStage.addEventListener("keydown", (event) => {
      const dir = directions[event.key];
      if (!dir || !pStage.hasAttribute("data-pan")) return;
      event.preventDefault();
      pPanX -= dir[0] * 24;
      pPanY -= dir[1] * 24;
      drawPane();
    });

    controls.append(label, range, actions, noteOut);
    pane.append(fig, controls);
    pairWrap.append(pane);
    pairRenders.push(() => drawPane());
    observer.observe(pStage);
  }

  if (modeBar && pairWrap && objects.has(nypl) && objects.has(darmstadt)) {
    mountPairPane(nypl, 1);
    mountPairPane(darmstadt, 2);
    const modeButtons = Array.from(modeBar.querySelectorAll("[data-mt-view]"));
    const setMode = (mode) => {
      const isPair = mode === "pair";
      pairWrap.hidden = !isPair;
      desk.hidden = isPair;
      for (const btn of modeButtons) btn.setAttribute("aria-pressed", String(btn.dataset.mtView === mode));
      if (isPair) requestAnimationFrame(() => pairRenders.forEach((fn) => fn()));
      else requestAnimationFrame(() => render());
    };
    for (const btn of modeButtons) {
      btn.addEventListener("click", () => setMode(btn.dataset.mtView));
    }
    modeBar.hidden = false;
    setMode("pair");
  }
})();
