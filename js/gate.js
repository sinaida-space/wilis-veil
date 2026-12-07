// Non-blocking entry state: no radio-button blocker or disabled Enter button.
// Preserves window.WVGate compatibility (entered, remembered, remember), exposes
// unlockSound() for Safari-compliant audio unlock on user gesture, and tracks
// sessionStorage key 'wv_overture_seen' for the opening overture.
(function () {
  const ENTERED = 'wv-entered';
  const OVERTURE_SEEN = 'wv_overture_seen';
  const TIER_KEY = 'wv_tier';

  const get = (s, k) => { try { return s.getItem(k); } catch (e) { return null; } };
  const set = (s, k, v) => { try { s.setItem(k, v); } catch (e) { /* storage unavailable */ } };
  const del = (s, k) => { try { s.removeItem(k); } catch (e) { /* storage unavailable */ } };

  function getSys() {
    if (window.WV_SYS) return window.WV_SYS;
    try {
      if (window.parent && window.parent !== window && window.parent.WV_SYS) return window.parent.WV_SYS;
    } catch (e) { /* cross-origin */ }
    return null;
  }

  function currentGraphics() {
    const sys = getSys();
    if (sys && typeof sys.getTier === 'function') {
      return sys.getTier() === 'light' ? 'light' : 'full';
    }
    const t = get(sessionStorage, TIER_KEY);
    if (t === 'light') return 'light';
    if (t === 'full' || t === 'balanced') return 'full';
    return get(localStorage, 'wv-graphics') === 'light' ? 'light' : 'full';
  }

  const WVGate = {
    entered: () => true,
    remembered() {
      const s = get(localStorage, 'wv-sound');
      const g = get(localStorage, 'wv-graphics');
      return {
        sound: s === 'on' || s === 'off' ? s : null,
        graphics: g === 'full' || g === 'light' ? g : currentGraphics(),
      };
    },
    remember(c) {
      if (!c) return;
      if (c.sound === 'on' || c.sound === 'off') {
        set(localStorage, 'wv-sound', c.sound);
        set(localStorage, 'wv-nav-sound', c.sound);
      }
      if (c.graphics === 'full' || c.graphics === 'light') {
        set(localStorage, 'wv-graphics', c.graphics);
        const sys = getSys();
        if (sys && typeof sys.setTier === 'function' && ((c.graphics === 'light') !== (sys.getTier() === 'light'))) {
          sys.setTier(c.graphics);
        } else {
          document.documentElement.classList.toggle('gfx-light', c.graphics === 'light');
          document.documentElement.dataset.tier = c.graphics;
        }
      }
      set(localStorage, ENTERED, '1');
      set(sessionStorage, ENTERED, '1');
    },
    unlockSound() {
      const graphics = currentGraphics();
      set(localStorage, 'wv-sound', 'on');
      set(localStorage, 'wv-nav-sound', 'on');
      set(localStorage, ENTERED, '1');
      set(sessionStorage, ENTERED, '1');
      const detail = { sound: 'on', graphics };
      window.dispatchEvent(new CustomEvent('wv-enter', { detail }));
      window.dispatchEvent(new CustomEvent('wv-sound', { detail: { sound: 'on' } }));
      return detail;
    },
    overtureSeen: () => get(sessionStorage, OVERTURE_SEEN) === '1',
    markOvertureSeen: () => set(sessionStorage, OVERTURE_SEEN, '1'),
    clearOvertureSeen: () => del(sessionStorage, OVERTURE_SEEN),
  };

  window.WVGate = WVGate;

  // Entry is immediate: mark session entered and sync graphics classes before first paint.
  set(sessionStorage, ENTERED, '1');
  const root = document.documentElement;
  const gfx = currentGraphics();
  root.classList.toggle('gfx-light', gfx === 'light');
  if (!root.dataset.tier) {
    const sys = getSys();
    root.dataset.tier = sys && typeof sys.getTier === 'function' ? sys.getTier() : gfx;
  }

  // walk.html still has static #gate markup; mark wv-auto before first paint so radio buttons never flash.
  const page = location.pathname.split('/').pop();
  if (page === 'walk.html') root.classList.add('wv-auto');
})();

// Je suis le spectre d'une rose que tu portais hier au bal.
