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
  let safetyTimer = 0;
  let waitingLoad = false;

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
        flat.style.transitionDelay = `${i * 14}ms`;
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

  function reveal() {
    if (!waitingLoad) return;
    waitingLoad = false;
    clearTimeout(safetyTimer);
    if (frame) frame.classList.remove('wv-fading');
    if (overlay) {
      overlay.classList.remove('in');
      overlay.classList.add('out');
    }
  }

  function run(tintVar, doSwap) {
    const tier = getTier();
    clearTimeout(swapTimer);
    clearTimeout(safetyTimer);

    if (tier === 'reduced') {
      doSwap();
      return;
    }

    if (tier === 'light') {
      frame.classList.add('wv-fade-swap', 'wv-fading');
      waitingLoad = true;
      swapTimer = setTimeout(() => {
        doSwap();
        safetyTimer = setTimeout(reveal, 900);
      }, 160);
      return;
    }

    const el = ensureOverlay(tier);
    el.style.setProperty('--tr-tint', tintVar || 'var(--paper, #cfccc5)');
    el.classList.remove('out');
    // Force layout so the drop-in always animates cleanly
    void el.offsetWidth;
    el.classList.add('in');
    waitingLoad = true;

    const coverMs = tier === 'full' ? 320 : 250;
    swapTimer = setTimeout(() => {
      doSwap();
      safetyTimer = setTimeout(reveal, 1100);
    }, coverMs);
  }

  return { run, onFrameLoaded: reveal };
}
