// Step to the next card edge without moving the surrounding article.
export function horizontalStrip(track, arrows) {
  const [previous, next] = arrows.children;
  function update() {
    const end = track.scrollWidth - track.clientWidth;
    arrows.hidden = end <= 1;
    // Keep focus on the arrow when the reader reaches either end.
    previous.setAttribute('aria-disabled', track.scrollLeft <= 1);
    next.setAttribute('aria-disabled', track.scrollLeft >= end - 1);
  }
  function step(direction) {
    const button = direction < 0 ? previous : next;
    if (button.getAttribute('aria-disabled') === 'true') return;
    const edge = track.getBoundingClientRect().left;
    const cards = [...track.children];
    if (direction < 0) cards.reverse();
    for (const card of cards) {
      const left = card.getBoundingClientRect().left - edge;
      if (left * direction > 2) return track.rideBy?.(left) || track.scrollBy({ left });
    }
  }
  previous.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  track.addEventListener('keydown', event => {
    if (event.target !== track || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    step(event.key === 'ArrowLeft' ? -1 : 1);
  });
  track.addEventListener('scroll', update, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(update).observe(track);
  else window.addEventListener('resize', update);
  update();
}
