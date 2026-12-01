// A note's video clip: a notice and a Play button until the visitor presses Play.
// Nothing loads from YouTube before that; the player then comes from youtube-nocookie.com.
const NB = ' ';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const CLIP_UI = {
  notice: `Pressing play loads YouTube’s${NB}player on${NB}this page, from${NB}youtube-nocookie.com. From${NB}then on, YouTube (Google) may${NB}receive data from${NB}your browser.`,
  privacy: 'YouTube privacy', play: 'Play', official: `Official video`,
};
export function clipHTML(v) {
  if (!v) return '';
  return `<div class="cl-video" data-yt="${esc(v.id)}" data-start="${+v.start || 0}" data-title="${esc(v.title)}">
      <div class="cl-notice"><p>${CLIP_UI.notice}</p>
      <p class="cl-acts"><a href="https://policies.google.com/privacy" target="_blank" rel="noopener">${CLIP_UI.privacy}${NB}↗</a><button type="button" class="cl-play">${CLIP_UI.play}</button></p></div>
    </div>
    <p class="cl-chan">${CLIP_UI.official} · ${esc(v.channel)}${v.at ? `\u00a0· ${esc(v.at)}` : ''}</p>`;
}
export function playClip(box) {
  if (!box || box.querySelector('iframe')) return;
  const f = document.createElement('iframe');
  f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(box.dataset.yt)}?start=${+box.dataset.start || 0}&autoplay=1&rel=0`;
  f.title = box.dataset.title;
  f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  f.referrerPolicy = 'strict-origin-when-cross-origin';
  box.replaceChildren(f);
}

// Je suis le spectre d'une rose que tu portais hier au bal. Théophile Gautier, "Le Spectre de la rose", 1837.
