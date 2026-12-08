// Wili's Veil — Refined Editorial Page-to-Page Transitions (Tier-Aware).
// full / balanced: whisper-thin 2 px chapter gaslight rule under the header + serene 10 px plate settle on the iframe.
// light: fast 200 ms opacity crossfade on the iframe.
// prefers-reduced-motion: instant cut.

function getTier() {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'reduced';
  const sys = window.WV_SYS;
  if (sys && typeof sys.getTier === 'function') return sys.getTier();
  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return 'light';
  return 'balanced';
}

export function createPageTransition(frame) {
  let rule = null;
  let swapTimer = 0;
  let revealTimer = 0;
  let safetyTimer = 0;
  let waitingLoad = false;
  let readyToReveal = false;
  let loadedEarly = false;

  function ensureRule() {
    if (rule) return rule;
    rule = document.createElement('div');
    rule.className = 'wv-stage-rule';
    rule.setAttribute('aria-hidden', 'true');
    document.body.appendChild(rule);
    return rule;
  }

  function revealNow() {
    waitingLoad = false;
    readyToReveal = false;
    loadedEarly = false;
    clearTimeout(revealTimer);
    clearTimeout(safetyTimer);
    if (frame) frame.classList.remove('wv-out');
    if (rule) {
      rule.classList.remove('run');
      rule.classList.add('done');
    }
  }

  function onFrameLoaded() {
    if (!waitingLoad) return;
    if (readyToReveal) {
      revealNow();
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
      doSwap();
      return;
    }

    const isLight = tier === 'light';
    frame.classList.remove('wv-tr-editorial', 'wv-tr-light');
    frame.classList.add(isLight ? 'wv-tr-light' : 'wv-tr-editorial');

    if (!isLight) {
      const r = ensureRule();
      r.style.setProperty('--tr-tint', tintVar || 'var(--paper, #cfccc5)');
      r.classList.remove('done', 'run');
      void r.offsetWidth;
      r.classList.add('run');
    }

    void frame.offsetWidth;
    frame.classList.add('wv-out');

    waitingLoad = true;
    readyToReveal = false;
    loadedEarly = false;

    const fadeOutMs = isLight ? 160 : 240;
    const minHoldMs = isLight ? 60 : 90;

    swapTimer = setTimeout(() => {
      doSwap();
      revealTimer = setTimeout(() => {
        readyToReveal = true;
        if (loadedEarly) revealNow();
      }, minHoldMs);
      safetyTimer = setTimeout(revealNow, 1000);
    }, fadeOutMs);
  }

  return { run, onFrameLoaded };
}
