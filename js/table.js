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
    if (event.key === "Escape" && loupeOn) {
      event.preventDefault();
      setLoupe(false);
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
})();
