// Wili's Veil — Meditative Dark Theatre Breath Page-to-Page Transitions (Tier-Aware).
// full / balanced: slow velvet #000 breath fade with a whisper-thin 1 px chapter gaslight horizon line.
// light: calm 260 ms opacity crossfade on the iframe.
// prefers-reduced-motion: instant cut.

function getTier() {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'reduced';
  const sys = window.WV_SYS;
  if (sys && typeof sys.getTier === 'function') return sys.getTier();
  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return 'light';
  return 'balanced';
}

export function createPageTransition(frame) {
  let breath = null;
  let swapTimer = 0;
  let revealTimer = 0;
  let safetyTimer = 0;
  let waitingLoad = false;
  let readyToReveal = false;
  let loadedEarly = false;

  function ensureBreath() {
    if (breath) return breath;
    breath = document.createElement('div');
    breath.className = 'wv-breath';
    breath.setAttribute('aria-hidden', 'true');
    document.body.appendChild(breath);
    return breath;
  }

  function exhaleNow() {
    clearTimeout(swapTimer);
    waitingLoad = false;
    readyToReveal = false;
    loadedEarly = false;
    clearTimeout(revealTimer);
    clearTimeout(safetyTimer);
    if (frame) frame.classList.remove('wv-out');
    if (breath) {
      breath.classList.remove('in');
      breath.classList.add('out');
    }
  }

  function onFrameLoaded() {
    if (!waitingLoad) return;
    if (readyToReveal) {
      exhaleNow();
    } else {
      loadedEarly = true;
    }
  }

  function run(tintVar, doSwap) {
    const tier = getTier();
    clearTimeout(swapTimer);
    clearTimeout(revealTimer);
    clearTimeout(safetyTimer);

    if (tier === 'reduced') {
      exhaleNow();
      doSwap();
      return;
    }

    if (tier === 'light') {
      frame.classList.add('wv-tr-light', 'wv-out');
      waitingLoad = true;
      readyToReveal = false;
      loadedEarly = false;
      swapTimer = setTimeout(() => {
        doSwap();
        revealTimer = setTimeout(() => {
          readyToReveal = true;
          if (loadedEarly) exhaleNow();
        }, 80);
        safetyTimer = setTimeout(exhaleNow, 950);
      }, 220);
      return;
    }

    const el = ensureBreath();
    el.style.setProperty('--tr-tint', tintVar || 'var(--paper, #e3edf7)');
    el.classList.remove('out');
    void el.offsetWidth;
    el.classList.add('in');

    waitingLoad = true;
    readyToReveal = false;
    loadedEarly = false;

    // Inhale to velvet dark -> swap page -> calm beat -> slow 640 ms exhale
    swapTimer = setTimeout(() => {
      doSwap();
      revealTimer = setTimeout(() => {
        readyToReveal = true;
        if (loadedEarly) exhaleNow();
      }, 120);
      safetyTimer = setTimeout(exhaleNow, 1300);
    }, 380);
  }

  return { run, onFrameLoaded, cancel: exhaleNow };
}
