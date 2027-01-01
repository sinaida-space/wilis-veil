// A follower with weight. The wheel moves in steps; what follows it starts softly and comes to rest softly, because its
// speed never jumps (a critically damped spring). rate: the higher, the closer it follows. const g = glide(5); g(target, dt)
export function glide(rate = 5) {
  let x = null, v = 0;
  const f = (to, dt, now = false) => {
    if (x === null || now) { x = to; v = 0; return x; }
    const e = Math.exp(-rate * dt), d = x - to, k = (v + rate * d) * dt;
    v = (v - rate * k) * e; x = to + (d + k) * e;
    return x;
  };
  f.speed = () => v;
  return f;
}
