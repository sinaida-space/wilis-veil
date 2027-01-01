// Adaptive pacing: learns the display cadence first, judges slowness relative
// to that cadence, checks whether a step down actually helped, and waits until
// scrolling stops before changing quality.
const WINDOW = 90;
const CAL_MIN = 20;
const CAL_MAX = 60;
const CAL_SKIP = 3;
const SLOW_RATIO = 1.35;
const IMPROVE_KEEP = 0.85;
const HALF_MEDIAN_MIN = 40;
const HALF_CADENCE_MAX = 20;
const BREAK_MS = 250;

export function createPace({ level = 2, onLevel } = {}) {
  let current = level;
  let half = false;
  let live = false;
  let locked = false;

  let cadence = 1000 / 60;
  let calibrating = true;
  let calSkip = CAL_SKIP;
  let calCount = 0;
  const calBuf = new Float32Array(CAL_MAX);

  const buf = new Float32Array(WINDOW);
  const sorted = new Float32Array(Math.max(WINDOW, CAL_MAX));
  let count = 0;
  let skip = 0;
  let slowStreak = 0;
  let halfStreak = 0;
  let verifying = null;
  let pendingStep = null;

  function medianOf(arr, len) {
    const view = sorted.subarray(0, len);
    view.set(arr.subarray(0, len));
    view.sort();
    const mid = len >> 1;
    return len & 1 ? view[mid] : (view[mid - 1] + view[mid]) * 0.5;
  }

  function reset(dropFrames = 3) {
    skip = Math.max(skip, dropFrames);
    count = 0;
    slowStreak = 0;
    halfStreak = 0;
  }

  function refreshCadence() {
    calibrating = true;
    calSkip = CAL_SKIP;
    calCount = 0;
    verifying = null;
    pendingStep = null;
    reset(4);
  }

  function onResize() {
    locked = false;
    verifying = null;
    pendingStep = null;
    reset(4);
  }

  function setLive(isLive) {
    live = !!isLive;
    if (!live) {
      pendingStep = null;
      reset(4);
      return;
    }
    if (calibrating && calCount >= CAL_MIN) {
      cadence = medianOf(calBuf, calCount);
      calibrating = false;
      reset(4);
    }
  }

  function applyStep(step) {
    current = step.level;
    half = step.half;
    verifying = step.verify;
    reset(4);
    onLevel?.(current, half);
  }

  function scheduleStep(nextLevel, nextHalf, verify, quiet) {
    const step = { level: nextLevel, half: nextHalf, verify };
    if (quiet) applyStep(step);
    else pendingStep = step;
  }

  function onVisibility() {
    if (document.hidden) {
      pendingStep = null;
      reset(4);
    } else {
      refreshCadence();
    }
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibility);
  }

  function tick(ms, quiet = true) {
    // Apply any waiting level change as soon as the page comes to rest.
    if (pendingStep && quiet) {
      const step = pendingStep;
      pendingStep = null;
      applyStep(step);
      return;
    }
    if (!(ms > 0)) return;
    if (ms > BREAK_MS) {
      if (calibrating) calSkip = Math.max(calSkip, CAL_SKIP);
      else reset(3);
      return;
    }

    if (calibrating) {
      if (calSkip > 0) {
        calSkip--;
        return;
      }
      if (calCount < CAL_MAX) calBuf[calCount++] = ms;
      if (calCount >= CAL_MIN) {
        cadence = medianOf(calBuf, calCount);
        if (live) {
          calibrating = false;
          reset(4);
        }
      }
      return;
    }

    if (!live || locked || pendingStep) return;
    if (skip > 0) {
      skip--;
      return;
    }

    buf[count++] = ms;
    if (count < WINDOW) return;

    const median = medianOf(buf, WINDOW);
    count = 0;

    if (verifying) {
      const { prevLevel, prevMedian } = verifying;
      verifying = null;
      // If stepping down did not cut the frame median by at least 15%,
      // restore the previous level and stop stepping until reload or resize.
      if (median > prevMedian * IMPROVE_KEEP) {
        locked = true;
        slowStreak = 0;
        halfStreak = 0;
        scheduleStep(prevLevel, false, null, quiet);
        return;
      }
    }

    if (median > cadence * SLOW_RATIO) {
      slowStreak++;
      if (current === 0 && cadence < HALF_CADENCE_MAX && median > HALF_MEDIAN_MIN) {
        halfStreak++;
      } else {
        halfStreak = 0;
      }
    } else {
      slowStreak = 0;
      halfStreak = 0;
    }

    if (slowStreak >= 2) {
      if (current > 0) {
        slowStreak = 0;
        halfStreak = 0;
        scheduleStep(current - 1, false, { prevLevel: current, prevMedian: median }, quiet);
      } else if (!half && cadence < HALF_CADENCE_MAX && halfStreak >= 2) {
        slowStreak = 0;
        halfStreak = 0;
        scheduleStep(0, true, null, quiet);
      }
    }
  }

  return {
    tick,
    reset,
    setLive,
    refreshCadence,
    onResize,
    get level() { return current; },
    get half() { return half; },
    get cadence() { return cadence; },
    get locked() { return locked; },
    get needsCadence() { return calibrating && calCount < CAL_MIN; },
  };
}
