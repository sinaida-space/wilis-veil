// Wili's Veil — Performance-tier-aware theatrical page-to-page transitions for the shell iframe.
// full: 12 Swiss flying stage flats with destination chapter gaslight accent.
// balanced: single smooth theatrical veil wipe.
// light: fast GPU-cheap opacity crossfade on the iframe.
// prefers-reduced-motion: instant cut.

function getTier() {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'reduced';
  const sys = window.WV_SYS;
  if (sys && typeof sys.getTier === 'function') return sys.getTier();
  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return 'light';
  return 'balanced';
}

export function createPageTransition(frame) {
  let overlay = null;
  let builtTier = null;
  let swapTimer = 0;
  let revealTimer = 0;
  let safetyTimer = 0;
  let waitingLoad = false;
  let readyToReveal = false;
  let loadedDuringCover = false;

  function ensureOverlay(tier) {
    if (overlay && builtTier === tier) return overlay;
    if (overlay) overlay.remove();
    builtTier = tier;
    overlay = document.createElement('div');
    overlay.className = `wv-stage-tr tier-${tier}`;
    overlay.setAttribute('aria-hidden', 'true');

    if (tier === 'full') {
      for (let i = 0; i < 12; i++) {
        const flat = document.createElement('div');
        flat.className = 'wv-flat';
        flat.style.transitionDelay = `${i * 18}ms`;
        overlay.appendChild(flat);
      }
    } else if (tier === 'balanced') {
      const sheet = document.createElement('div');
      sheet.className = 'wv-veil-sheet';
      overlay.appendChild(sheet);
    }

    document.body.appendChild(overlay);
    return overlay;
  }

  function liftNow() {
    waitingLoad = false;
    readyToReveal = false;
    loadedDuringCover = false;
    clearTimeout(revealTimer);
    clearTimeout(safetyTimer);
    if (frame) frame.classList.remove('wv-fading');
    if (overlay) {
      overlay.classList.remove('in');
      overlay.classList.add('out');
    }
  }

  function onFrameLoaded() {
    if (!waitingLoad) return;
    if (readyToReveal) {
      liftNow();
    } else {
      loadedDuringCover = true;
    }
  }

  function run(tintVar, doSwap) {
    const tier = getTier();
    clearTimeout(swapTimer);
    clearTimeout(revealTimer);
    clearTimeout(safetyTimer);

    if (tier === 'reduced') {
      doSwap();
      return;
    }

    if (tier === 'light') {
      frame.classList.add('wv-fade-swap', 'wv-fading');
      waitingLoad = true;
      readyToReveal = false;
      loadedDuringCover = false;
      swapTimer = setTimeout(() => {
        doSwap();
        revealTimer = setTimeout(() => {
          readyToReveal = true;
          if (loadedDuringCover) liftNow();
        }, 160);
        safetyTimer = setTimeout(liftNow, 950);
      }, 200);
      return;
    }

    const el = ensureOverlay(tier);
    el.style.setProperty('--tr-tint', tintVar || 'var(--paper, #cfccc5)');
    el.classList.remove('out');
    void el.offsetWidth;
    el.classList.add('in');

    waitingLoad = true;
    readyToReveal = false;
    loadedDuringCover = false;

    // Wait for flats/sheet to fully cover the stage before swapping iframe, then hold a brief theatrical beat
    const coverMs = tier === 'full' ? 460 : 340;
    const minBeatMs = tier === 'full' ? 140 : 100;

    swapTimer = setTimeout(() => {
      doSwap();
      revealTimer = setTimeout(() => {
        readyToReveal = true;
        if (loadedDuringCover) liftNow();
      }, minBeatMs);
      safetyTimer = setTimeout(liftNow, 1300);
    }, coverMs);
  }

  return { run, onFrameLoaded };
}
