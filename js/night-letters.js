// Letters in the light of the scene. A word fades from heavy and bright to thin and clear; the lamp that passes over it, or a
// hand, calls the lost letters back for a moment, and they go again slowly. Every line stands on the modular grid of its band.
import { FILM, stirrer } from './film.js';

const vertex = `#version 300 es
uniform vec4 uRect;
out vec2 uv;
void main(){
  uv = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  gl_Position = vec4((uRect.xy + uv*uRect.zw)*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
}`;
const fragment = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 uv;
uniform sampler2D uMask, uScene;
uniform vec2 uSize, uLamp;
uniform vec3 uHand;
uniform float uTime, uWake, uScale;
uniform bool uSilver, uRecall, uHalo;
uniform vec4 uTile;
uniform vec3 uNote;
uniform vec2 uWidths;
float maskAt(vec2 pos,float lod){
  vec2 q=uTile.xy+pos*uTile.zw;
  vec2 shift=(pos.x*uTile.z-12./float(textureSize(uMask,0).x))*(uWidths-1.);
  return mix(textureLod(uMask,q+vec2(shift.x,0.),lod).r,
             textureLod(uMask,q+vec2(shift.y,1./17.),lod).r,uNote.x);
}
out vec4 color;
${FILM}
void main(){
  // The soft dark ground under a line.
  if(uHalo){
    vec2 far=max(abs(uv-.5)*2.-uNote.xy,0.)/(1.-uNote.xy);
    float d=min(1.,length(far)), fall=(1.-d*d); fall*=fall;
    color=vec4(0.,0.,0.,clamp(uNote.z*fall+(filmNoise(floor(gl_FragCoord.xy))-.5)*.012*fall,0.,1.)); return;
  }
  float cover = maskAt(uv,0.);
  float soft = maskAt(uv,2.);
  float air = maskAt(uv,3.);
  if (cover+soft+air < .002) discard;
  vec2 screen = gl_FragCoord.xy / vec2(textureSize(uScene,0));
  vec2 p = gl_FragCoord.xy/uScale;
  float aspect = float(textureSize(uScene,0).x)/float(textureSize(uScene,0).y);
  // Project a column of the actual exposure through the type.
  float x = screen.x + .028*(screen.y-.5);
  vec3 beam = textureLod(uScene,vec2(x,.76),6.).rgb
            + textureLod(uScene,vec2(x,.61),6.).rgb;
  float echo = min(1.,dot(beam,vec3(1.2,2.,.8)));
  vec2 h = (screen-uHand.xy)*vec2(aspect,1.);
  float touch = uHand.z*exp(-dot(h,h)*22.);
  float dx = (x-uLamp.x)*aspect + .035*sin(p.y*.039+uTime*.22);
  float ray = exp(-dx*dx*42.);
  float breath = .012*sin(.8976*uTime);
  float light = clamp(.13 + .52*ray + .58*echo + touch + uWake*(.15+.28*ray),0.,1.);
  vec3 tint = mix(vec3(.91,.957,1.),vec3(1.,.959,.89),clamp(.42+light*.58+uLamp.y*.1,0.,1.));
  float grain = filmNoise(floor(p*uScale))*(1.3-.5*uNote.y);
  float value, scatter;
  if(uSilver){
    // Silvered grain. Opposing lips of each cut catch different exposures.
    vec2 stepUV = vec2(1.35,1.8)/uSize;
    float relief = maskAt(uv+stepUV,1.)-maskAt(uv-stepUV,1.);
    float fleck = smoothstep(.59,.98,grain+.24*light);
    value = .615 + .12*grain + .31*fleck + .19*light + .28*relief + .14*(1.-soft);
    tint = mix(vec3(.86,.92,1.),vec3(1.,.975,.93),clamp(.46+relief+.5*light,0.,1.));
    scatter = .18*soft+.48*air;
  } else {
    // Filaments run through adjacent letters at the same pitch.
    float row = p.y+.115*p.x+1.6*sin(.034*p.x + .55*uWake);
    float strand = filmNoise(vec2(floor(row*.62),0.));
    float silk = cos(3.88*row + .7*strand);
    float glint = exp(-abs(dx+.055*strand)*27.);
    value = .715+.106*silk+.086*strand+.062*grain+.21*light+.21*glint;
    scatter = .42*soft+.32*air;
  }
  tint=mix(vec3(1.),tint,.3+.7*uNote.y);
  vec3 ink=clamp(tint*(value+breath)*(.55+.68*uNote.y),vec3(.405+.15*uNote.y),vec3(1.));
  if(uRecall){
    float paper=textureLod(uScene,screen,2.).g;
    ink=max(ink,vec3(.53+.33*smoothstep(.01,.24,paper)));
  }
  cover*=uNote.z;
  float bloom = uNote.y*uNote.z*scatter*(.065+.52*light*light);
  color = vec4(ink*cover + tint*bloom*(1.-cover),cover);
}`;

const cell=176, row=192, cap=108, pad=12;
function atlas(gl,items) {
  const chars=[...new Set(items.map(a=>a.text).join(''))];
  const canvas=document.createElement('canvas');
  canvas.width=cell*chars.length;
  canvas.height=row*17;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const metrics={};
  for(let j=0;j<=16;j++){
    const weight=100+50*j;
    ctx.font=weight+' 150px Inter';
    ctx.font=weight+' '+150*cap/ctx.measureText('H').actualBoundingBoxAscent+'px Inter';
    chars.forEach((c,i)=>{
      const m=ctx.measureText(c);
      const width=m.actualBoundingBoxLeft+m.actualBoundingBoxRight;
      (metrics[c]??=[]).push({i,width});
      ctx.fillText(c,i*cell+pad+m.actualBoundingBoxLeft,j*row+cap+pad);
    });
  }
  for(const list of Object.values(metrics)) list.max=Math.max(...list.map(m=>m.width));
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  const alpha=new Uint8Array(pixels.length/4);
  for(let i=0;i<alpha.length;i++) alpha[i]=pixels[4*i+3];
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,canvas.width,canvas.height,0,gl.RED,gl.UNSIGNED_BYTE,alpha);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
  return {metrics,width:canvas.width,texture:gl.getParameter(gl.TEXTURE_BINDING_2D)};
}

const clamp = (x) => Math.max(0, Math.min(1, x)), smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
// How a word fades: to its end, to its beginning, to both ends, to the middle, or from its third letter.
const FADE = { end: (t) => t, start: (t) => 1 - t, ends: (t) => Math.abs(2 * t - 1), middle: (t) => 1 - Math.abs(2 * t - 1), early: (t) => (t < .4 ? t * 2.5 : (1 - t) / .6) };
const THIN = .155;   // the lightest letter that still reads

// stage: the element the canvas fills. cues: [{ text, fade, wide, tall, ink }], a line is [from, to, column, baseline, columns, height].
export function lettering(gl, program, stage, cues) {
  const { p, u } = program(gl, vertex, fragment), vao = gl.createVertexArray(), stir = stirrer();
  const items = cues.map((cue) => ({ cue, text: cue.text, centres: [], memory: [] }));
  let ready = false, sheet, last = 0;
  document.fonts.load('560 100px Inter').then(() => document.fonts.ready).then(() => { ready = true; });
  function intensity(item, k, lamp, hand, wake, dt) {
    const t = k / (item.text.length - 1), x = item.centres[k] ?? t;
    const touch = hand[2] * Math.exp(-65 * (hand[0] - x) ** 2), flash = Math.exp(-95 * (x - lamp[0]) ** 2);
    const base = smooth((.5 - FADE[item.cue.fade](t)) / .82 + .5), old = item.memory[k] || 0;
    const left = k - (item.text[k - 1] === ' ' ? 2 : 1), right = k + (item.text[k + 1] === ' ' ? 2 : 1);
    const direct = Math.max(touch, flash * (lamp[2] ?? 1)), target = Math.max(direct, .48 * Math.max(item.memory[left] || 0, item.memory[right] || 0));
    const tau = target < old ? 1.15 : direct >= target ? .09 : .29, heat = item.memory[k] = old + (target - old) * (1 - Math.exp(-dt / tau));
    return [base + (1 - base) * heat, clamp(.035 + .89 * base + .85 * heat + .08 * wake), base];
  }
  return (time, lamp, hand, scene) => {
    if (!ready || gl.isContextLost()) return;
    const w = gl.canvas.clientWidth, h = gl.canvas.clientHeight, scale = gl.canvas.width / w;
    const phone = w < h, cols = phone ? 4 : 12, dt = Math.min(.06, time - last), wake = stir(performance.now());
    last = time;
    gl.activeTexture(gl.TEXTURE3);
    if (!sheet) { sheet = atlas(gl, items); stage.classList.add('nb-lit'); }
    gl.bindTexture(gl.TEXTURE_2D, sheet.texture);
    gl.useProgram(p); gl.bindVertexArray(vao);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, scene);
    gl.uniform1i(u.uScene, 0); gl.uniform1i(u.uMask, 3); gl.uniform1f(u.uScale, scale); gl.uniform1i(u.uSilver, 0); gl.uniform1i(u.uRecall, 1);
    gl.uniform1f(u.uTime, time); gl.uniform1f(u.uWake, wake); gl.uniform2f(u.uLamp, lamp[0], lamp[1]); gl.uniform3fv(u.uHand, hand);
    const margin = parseFloat(getComputedStyle(stage).getPropertyValue('--nb-edge')) || 24, cw = (w - 2 * margin) / cols, rh = (h - 2 * margin) / 8;
    // A soft dark ground, drawn before the letters: one plain rectangle per line that fades to nothing at its edges.
    gl.uniform1i(u.uHalo, 1);
    for (const item of items) if (item.cue.ink > .001) for (const [x, y, bw, bh] of item.boxes || []) {
      const reach = 1.05 * bh, W = bw + 2 * reach, H = 3.1 * bh;
      gl.uniform4f(u.uRect, (x - reach) / w, (y - reach) / h, W / w, H / h);
      gl.uniform3f(u.uNote, .6 * bw / W, .13, .74 * item.cue.ink); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.uniform1i(u.uHalo, 0);
    for (const item of items) {
      if (!(item.cue.ink > .001)) continue;
      item.boxes = [];
      for (const [from, to, col, line, span, size = 1] of phone ? item.cue.tall : item.cue.wide) {
        const glyphs = []; let advance = 0, spare = 0, most = 0;
        for (let k = from; k < to; k++) {
          const c = item.text[k];
          if (c === ' ') { advance += cap * .31; most += cap * .31; continue; }
          const [mass, light, rest] = intensity(item, k, lamp, hand, wake, dt), at = (x) => { const q = 16 * Math.max(THIN, x), n = Math.min(15, Math.floor(q)); return [n, q - n]; };
          const M = sheet.metrics[c], [j, fraction] = at(mass), wide = (n, f) => M[n].width + (M[n + 1].width - M[n].width) * f, width = wide(j, fraction), still = wide(...at(rest));
          const gap = glyphs.length ? cap * (/Th|ve|Ve/.test(item.text.slice(k - 1, k + 1)) ? .018 : /[il]/.test(item.text.slice(k - 1, k + 1)) ? .085 : .054) : 0;
          advance += gap; most += gap + M.max;
          glyphs.push({ k, j, fraction, light, width, col: M[j].i, advance, lo: M[j].width / width, hi: M[j + 1].width / width });
          advance += width; spare += still + (M.max - still) * .28 - width;
        }
        // The line keeps the length it has at rest; what the lamp adds comes out of the space between the letters.
        if (glyphs.length > 1) { const s = Math.max(-cap * .02, spare / (glyphs.length - 1)); glyphs.forEach((g, i) => { g.advance += s * i; }); }
        // A letter keeps its own proportions: a word too wide for its columns gets smaller, never narrower.
        const sx = Math.min(rh * size / cap, (span * cw - 2) / most);
        const end = glyphs.at(-1); item.boxes.push([margin + col * cw, margin + line * rh - cap * sx, (end.advance + end.width) * sx, cap * sx]);
        for (const g of glyphs) {
          const x = margin + col * cw + g.advance * sx, y = margin + line * rh, gw = g.width + 2 * pad, gh = row - 6;
          item.centres[g.k] = (x + .5 * g.width * sx) / w;
          gl.uniform4f(u.uTile, g.col * cell / sheet.width, g.j / 17, gw / sheet.width, gh / (17 * row));
          gl.uniform3f(u.uNote, g.fraction, g.light, item.cue.ink); gl.uniform2f(u.uWidths, g.lo, g.hi); gl.uniform2f(u.uSize, gw * sx, gh * sx);
          gl.uniform4f(u.uRect, (x - pad * sx) / w, (y - (cap + pad) * sx) / h, gw * sx / w, gh * sx / h);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
      }
    }
    gl.disable(gl.BLEND);
  };
}
