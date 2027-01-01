// The entry step: full-screen veil on the home page, docked bottom notice on a direct link.
// Graphics quality (Full / Balanced / Light) is detected automatically by js/syscheck.js from device capability.
// Ask on the first visit. Keep the choice on this device when storage is available, or in memory when blocked.
// Loaded as a classic script in <head> so the home page never flashes before the screen.
(function () {
  const ENTERED = 'wv-entered';
  const get = (s, k) => { try { return window[s].getItem(k); } catch (e) { return null; } };
  const set = (s, k, v) => { try { window[s].setItem(k, v); } catch (e) { /* storage unavailable */ } };

  let memChoice = null;

  function autoGraphics() {
    const sys = window.WV_SYS;
    if (sys && typeof sys.getTier === 'function') {
      return sys.getTier() === 'light' ? 'light' : 'full';
    }
    const reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (reduced) return 'light';
    const cores = navigator.hardwareConcurrency || 4;
    const mem = typeof navigator.deviceMemory === 'number' ? navigator.deviceMemory : null;
    if (cores < 4 || (mem !== null && mem < 4)) return 'light';
    return 'full';
  }

  function audioHost() {
    try {
      if (window.parent && window.parent !== window && window.parent.location.origin === location.origin) {
        return window.parent;
      }
    } catch (e) { /* cross-origin parent */ }
    return window;
  }

  // Create and resume one shared AudioContext synchronously inside a user click, before any lazy script loads.
  function unlockAudio() {
    const host = audioHost();
    let ctx = host.__wvAudioCtx;
    if (ctx && ctx.state === 'closed') ctx = host.__wvAudioCtx = null;
    if (!ctx) {
      const AC = host.AudioContext || host.webkitAudioContext || window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = new AC({ latencyHint: 'playback' });
      } catch (e) {
        try { ctx = new AC(); } catch (e2) { return null; }
      }
      host.__wvAudioCtx = ctx;
    }
    try {
      if (ctx.state !== 'running') {
        const p = ctx.resume();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }
      if (!ctx.__wvUnlocked) {
        ctx.__wvUnlocked = true;
        const b = ctx.createBuffer(1, 1, ctx.sampleRate);
        const s = ctx.createBufferSource();
        s.buffer = b;
        s.connect(ctx.destination);
        s.start(0);
      }
    } catch (e) { /* resume unavailable */ }
    return ctx;
  }

  let dismissNotice = null;
  let escapeNotice = null;
  let softStart = null;
  const SOFT = 0.1, FULL = 0.35;   // the level when nobody chose, and the level behind “With sound”

  const WVGate = {
    entered() {
      if (memChoice !== null) return true;
      const s = get('localStorage', 'wv-sound');
      return get('localStorage', ENTERED) === '1' || get('sessionStorage', ENTERED) === '1' || s === 'on' || s === 'off';
    },
    remembered() {
      const s = memChoice || get('localStorage', 'wv-sound');
      return { sound: s === 'on' || s === 'off' ? s : null, graphics: autoGraphics() };
    },
    remember(c) {
      const sound = c && c.sound === 'on' ? 'on' : 'off';
      const gfx = autoGraphics();
      memChoice = sound;
      set('localStorage', 'wv-sound', sound);
      set('localStorage', 'wv-nav-sound', sound);
      set('localStorage', 'wv-graphics', gfx);
      set('localStorage', ENTERED, '1');
      set('sessionStorage', ENTERED, '1');
    },
    unlockAudio,
    // The notice still waits for an answer (sound may already be playing softly).
    pending() { return !!dismissNotice || !WVGate.entered(); },
    // A click or a key anywhere on the page, before any answer: sound comes in at a tenth and the notice stays.
    touched(e) { if (softStart) softStart(e); },
    answer(sound, opts = {}) {
      const choiceSound = sound === 'on' ? 'on' : 'off';
      if (choiceSound === 'on') unlockAudio();
      if (dismissNotice) {
        dismissNotice(choiceSound, opts);
      } else {
        const choice = { sound: choiceSound, graphics: autoGraphics() };
        WVGate.remember(choice);
        document.documentElement.classList.toggle('gfx-light', choice.graphics === 'light');
        if (opts.dispatch) dispatchEvent(new CustomEvent('wv-enter', { detail: { ...choice } }));
      }
    },
    onEscape(e, frameDoc) {
      if (escapeNotice) escapeNotice(e, frameDoc);
    },
  };
  window.WVGate = WVGate;

  // Trigger async hardware probe (<= 120 ms) so graphics tier adapts automatically to the device.
  if (window.WV_SYS && typeof window.WV_SYS.detect === 'function') {
    window.WV_SYS.detect().catch(() => {});
  }

  // Pages that stay open without the step: the privacy page, the plain-text guide, 404.
  const page = location.pathname.split('/').pop() || 'index.html';
  const rem = WVGate.remembered();
  const root = document.documentElement;
  root.classList.toggle('gfx-light', rem.graphics === 'light');
  if (WVGate.entered() || window.top !== window.self || /^(privacy|text|404)\.html$/i.test(page)) return;

  const rawP = page === 'index.html' ? new URLSearchParams(location.search).get('p') : null;
  const targetP = rawP ? rawP.replace(/\?[^#]*/, '') : '';
  const isDirectShell = page === 'index.html' && !!targetP && !/^index\.html(#|$)/i.test(targetP) && /^[a-z0-9-]+\.html(#[\w/-]*)?$/i.test(targetP);
  if (isDirectShell && /^(privacy|text|404)\.html(#|$)/i.test(targetP)) return;
  const isHome = page === 'index.html' && !isDirectShell;

  function ensureCss(href) {
    if (document.querySelector(`link[href="${href}"]`)) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  }

  // The same speaker as in the header: with waves, and crossed out.
  const SPK = '<path fill="currentColor" d="M3.5 9.5h3.5l5-4v13l-5-4H3.5z"/>';
  const icon = (d) => `<svg class="snd-i" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${SPK}<path d="${d}"/></svg>`;
  const ICON_ON = icon('M15 10a3 3 0 0 1 0 4M17.5 7.5a6.5 6.5 0 0 1 0 9M20 5a10 10 0 0 1 0 14');
  const ICON_OFF = icon('M15.5 9.5l5 5M20.5 9.5l-5 5');

  if (isHome) {
    // Until the home screen is up, the page underneath stays hidden.
    root.classList.add('wv-gating');
    ensureCss('css/gate.css');
    ensureCss('css/veil-overture.css');
    const hide = document.createElement('style');
    hide.textContent = '.wv-gating body > :not(.gate) { visibility: hidden !important; } .gate.gate-veil { background: #000000; color: var(--paper, #e3edf7); }';
    document.head.appendChild(hide);

    const MARKUP = `
<div id="gate" class="gate gate-veil" role="dialog" aria-modal="true" aria-labelledby="gate-title" aria-describedby="gate-line">
  <div class="gate-in">
    <p id="gate-title" class="gate-title">Wili’s&nbsp;Veil</p>
    <div class="gate-welcome">
      <p id="gate-line" class="gate-line">An&nbsp;interactive guide to&nbsp;Giselle, drawn from published sources.</p>
    </div>
    <div class="choice">
      <div class="seg">
        <button type="button" id="sound-on" value="on">${ICON_ON}Enter with&nbsp;sound</button>
        <button type="button" id="sound-off" value="off">${ICON_OFF}Enter without&nbsp;sound</button>
      </div>
      <p class="gate-hint">You can change the&nbsp;sound in&nbsp;the&nbsp;header.</p>
    </div>
    <footer class="gate-foot">
      <p class="gate-privacy">No&nbsp;first-party cookies, no&nbsp;tracking. <a href="privacy.html">Privacy</a> · <a class="gate-text" href="text.html">Plain&nbsp;text</a></p>
      <p class="gate-credit">The&nbsp;veil is&nbsp;our drawing of&nbsp;Myrtha’s wings, sheer enough in&nbsp;the&nbsp;libretto to&nbsp;wrap her like gauze (Gautier, Saint-Georges and&nbsp;Coralli, <i>Giselle ou&nbsp;les&nbsp;Wilis</i>, Act&nbsp;II).</p>
    </footer>
  </div>
</div>`;

    function mountHome() {
      document.body.insertAdjacentHTML('afterbegin', MARKUP);
      const gate = document.getElementById('gate');
      gate.style.zIndex = '1000';   // above every page's own layers (the theatre's veil, the menu)
      // The site frame is never made inert (nor pointer-events: none): a browser that has done so goes on refusing the
      // frame the wheel after it is lifted. The screen covers it anyway; the frame only leaves the tab order.
      const rest = [...document.body.children].filter((el) => el !== gate && !el.inert && el.tagName !== 'IFRAME');
      const frames = [...document.body.children].filter((el) => el.tagName === 'IFRAME');
      rest.forEach((el) => { el.inert = true; });
      frames.forEach((f) => { f.dataset.tab = f.getAttribute('tabindex') ?? ''; f.tabIndex = -1; });
      root.classList.remove('wv-gating');

      // Mount meditative moonlight overture lazily (returning visitors never load this module).
      let veilCtrl = null;
      import('./veil-overture.js')
        .then((m) => { if (gate.isConnected && m && m.mountVeil) veilCtrl = m.mountVeil({ gate }); })
        .catch(() => {});

      let entered = false;
      const doEnter = (sound) => {
        if (entered) return;
        entered = true;
        if (sound === 'on') unlockAudio();
        const choice = { sound, graphics: autoGraphics() };
        WVGate.remember(choice);
        root.classList.toggle('gfx-light', choice.graphics === 'light');
        // Dispatched inside the click, so a page may start its sound now: browsers allow audio only after a gesture.
        dispatchEvent(new CustomEvent('wv-enter', { detail: { ...choice } }));
        rest.forEach((el) => { el.inert = false; });
        frames.forEach((f) => { if (f.dataset.tab) f.setAttribute('tabindex', f.dataset.tab); else f.removeAttribute('tabindex'); delete f.dataset.tab; });
        const cleanup = () => {
          gate.remove();
          const ovTitle = document.getElementById('ov-title');
          if (ovTitle && ovTitle.offsetParent) ovTitle.focus({ preventScroll: true });
        };
        if (veilCtrl) {
          veilCtrl.enter({ sound: choice.sound, onDone: cleanup });
        } else {
          gate.classList.add('gone');
          setTimeout(cleanup, 1200);
        }
      };

      gate.querySelectorAll('.seg button').forEach((button) => {
        button.addEventListener('click', () => doEnter(button.value));
      });
      // Focus the screen itself, not a button: no focus ring until the visitor uses the keyboard.
      gate.tabIndex = -1; gate.style.outline = 'none'; gate.focus({ preventScroll: true });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountHome); else mountHome();
    return;
  }

  // Direct link (index.html?p=... or a standalone page): no full screen, no veil-overture, nothing inert.
  ensureCss('css/gate.css');

  const NOTICE_MARKUP = `
<aside id="gate-notice" class="gate-notice" role="region" aria-label="Privacy and sound">
  <div class="gn-in">
    <p class="gn-copy"><b>Giselle is&nbsp;better heard.</b> No&nbsp;first-party cookies, no&nbsp;tracking. <a href="privacy.html">Privacy</a></p>
    <div class="gn-acts">
      <button type="button" class="gn-btn gn-on" value="on">${ICON_ON}With&nbsp;sound</button>
      <button type="button" class="gn-btn gn-off" value="off">${ICON_OFF}Without&nbsp;sound</button>
    </div>
  </div>
</aside>`;

  const DIALOG_SEL = 'dialog[open], [role="dialog"]:not([hidden]), [role="alertdialog"]:not([hidden]), [aria-modal="true"]:not([hidden]), .vs:not([hidden]), .lc:not([hidden]), .pg:not([hidden]), .lightbox:not([hidden])';

  function hasOpenDialog(doc) {
    try { return !!(doc && doc.querySelector(DIALOG_SEL)); } catch (e) { return false; }
  }

  function mountNotice() {
    if (WVGate.entered() || document.getElementById('gate-notice')) return;
    document.body.insertAdjacentHTML('beforeend', NOTICE_MARKUP);
    const notice = document.getElementById('gate-notice');
    if (!notice) return;

    root.classList.add('wv-notice-open');
    const syncHeight = () => {
      if (!notice.isConnected) return;
      root.style.setProperty('--gate-notice-h', `${Math.ceil(notice.getBoundingClientRect().height)}px`);
    };
    syncHeight();
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(syncHeight) : null;
    if (ro) ro.observe(notice);

    let done = false, soft = false;
    const stored = get('localStorage', 'wv-nav-vol') !== null;
    const close = (sound, { dispatch = false, focusSpeaker = false, vol } = {}) => {
      if (done) return;
      done = true;
      dismissNotice = null;
      softStart = null;
      document.removeEventListener('click', onTouch, true);
      document.removeEventListener('keydown', onTouch, true);
      escapeNotice = null;
      if (sound === 'on') unlockAudio();
      const choice = { sound, graphics: autoGraphics() };
      WVGate.remember(choice);
      root.classList.toggle('gfx-light', choice.graphics === 'light');
      if (ro) ro.disconnect();
      document.removeEventListener('keydown', onKeydown);
      if (!isDirectShell) document.removeEventListener('click', onStandaloneNav, true);
      notice.remove();
      root.classList.remove('wv-notice-open');
      root.style.removeProperty('--gate-notice-h');
      if (focusSpeaker) {
        const speaker = document.querySelector('.nv-bar .nv-sound, .wv-top .wv-spk, .shell .wv-spk, .wv-spk');
        if (speaker && typeof speaker.focus === 'function') speaker.focus({ preventScroll: true });
      }
      if (dispatch) dispatchEvent(new CustomEvent('wv-enter', { detail: { ...choice, ...(vol && !stored ? { vol } : {}) } }));
    };

    const onTouch = (e) => {
      if (done || soft || !e || (e.type === 'keydown' && /^(Escape|Tab|Shift|Control|Alt|Meta)$/.test(e.key))) return;
      const t = e.target && e.target.closest ? e.target : null;
      if (t && t.closest('#gate-notice, .wv-snd, .nv-snd, .nv-sound, .nv-vol, a[href*="privacy.html"]')) return;
      soft = true;
      unlockAudio();
      WVGate.remember({ sound: 'on' });
      dispatchEvent(new CustomEvent('wv-enter', { detail: { ...WVGate.remembered(), ...(stored ? {} : { vol: SOFT }) } }));
    };

    const onKeydown = (e, frameDoc) => {
      if (done || !notice.isConnected) return;
      if (!e || e.key !== 'Escape' || e.defaultPrevented) return;
      let innerDoc = frameDoc || null;
      if (!innerDoc) {
        try { innerDoc = document.querySelector('iframe.nv-page')?.contentDocument || null; } catch (err) { innerDoc = null; }
      }
      if (hasOpenDialog(document) || hasOpenDialog(innerDoc)) return;
      e.preventDefault();
      const wasInside = notice.contains(document.activeElement);
      close('off', { dispatch: true, focusSpeaker: wasInside });
    };

    const onStandaloneNav = (e) => {
      if (done || !notice.isConnected) return;
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a || a.target || notice.contains(a)) return;
      let u;
      try { u = new URL(a.href, location.href); } catch (err) { return; }
      if (u.origin !== location.origin || u.pathname === location.pathname) return;
      const nextPage = u.pathname.split('/').pop() || 'index.html';
      if (/^(privacy|text|404)\.html$/i.test(nextPage)) return;
      close(soft ? 'on' : 'off', { dispatch: false });
    };

    dismissNotice = close;
    escapeNotice = onKeydown;
    softStart = onTouch;
    document.addEventListener('click', onTouch, true);
    document.addEventListener('keydown', onTouch, true);

    notice.querySelectorAll('.gn-btn').forEach((button) => {
      button.addEventListener('click', () => close(button.value, { dispatch: true, vol: FULL }));
    });
    document.addEventListener('keydown', onKeydown);
    if (!isDirectShell) document.addEventListener('click', onStandaloneNav, true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountNotice); else mountNotice();
})();

// Je suis le spectre d'une rose que tu portais hier au bal.
