const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const calm = matchMedia('(prefers-reduced-motion: reduce)'), narrow = matchMedia('(max-width: 860px)');
const DAY = 86400;

const model = document.body.dataset.model || '', home = !model, hasDate = document.body.dataset.date === '1';

/* ---------- Contents ---------- */
const menu = $('#contents');
$('#open-contents').onclick = () => menu.showModal();
menu.addEventListener('click', e => { if (e.target === menu || e.target.closest('a,button')) menu.close(); });

/* ---------- Lesson state: a small model of how the watch behaves ---------- */
const now = () => { const d = new Date(); return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds() + d.getMilliseconds() / 1000; };
const L = { offset: 0, date: new Date().getDate(), pos: 0, held: null, turns: 0, spin: 0, pull: 0, live: true, acc: 0, glide: null, day: new Date().getDate() };
const wrap = s => ((s % DAY) + DAY) % DAY;
const secs = () => L.held !== null ? wrap(L.held) : wrap(now() + L.offset);
const clock = s => { const m = Math.floor(s / 60), h = Math.floor(m / 60); return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
const danger = s => s >= 21 * 3600 || s < 3 * 3600;
const stepDate = n => { L.date = ((L.date - 1 + n) % 31 + 31) % 31 + 1; if (watch) watch.list[0].date?.(L.date); };
let watch = null, dirty = true;

const lesson = $('#lesson'), strip = $('#strip'), note = $('#lesson-note'), readT = $('#read-time'), readD = $('#read-date'), fixBtn = $('#to-six'), windBar = $('#wind');
const REST = model === 'ice-peak' ? 'Where the crown stays when you wear it. If your card says your watch is automatic, turn it clockwise here to wind it.' : 'Where the crown stays when you wear it. Turn it clockwise to wind by hand.';
const NOTES = {
  0: () => ['Pushed in', L.turns ? `${Math.floor(L.turns)} ${Math.floor(L.turns) === 1 ? 'turn' : 'turns'} wound. A stopped watch needs about 30 to 40.` : REST],
  1: () => danger(secs()) ? ['Not at this hour', `The hands read ${clock(secs())}. Between 9 pm and 3 am the date change is engaged, and forcing it can damage the movement.`] : ['First click', 'Turn to set the date. On a real watch, if one direction does nothing, try the other.'],
  2: () => hasDate ? ['Second click', 'Turn to move the hands. The date changes as you pass midnight, which is how you tell am from pm.'] : ['Pulled out', 'Turn until the hands read correctly. There is no date to set. Push the crown fully home when you finish.']
};
let last = '';
function paintLesson() {
  $$('[data-live-time]').forEach(e => { e.textContent = clock(now()); });
  if (!lesson) return;
  const s = secs(), [t, b] = NOTES[L.pos](), key = t + b + clock(s) + L.date;
  if (key === last) return; last = key;
  $('h3', note).textContent = t; $('p', note).textContent = b;
  readT.textContent = clock(s); if (readD) readD.textContent = L.date;
  const block = L.pos === 1 && danger(s);
  if (fixBtn) fixBtn.hidden = !block; strip.setAttribute('aria-disabled', block); note.classList.toggle('warn', block);
  windBar.hidden = L.pos !== 0; $('i', windBar).style.transform = `scaleX(${clamp(L.turns / 40)})`;
  strip.setAttribute('aria-valuetext', L.pos === 0 ? `${Math.floor(L.turns)} turns wound` : L.pos === 1 ? `Date ${L.date}` : hasDate ? `${clock(s)}, date ${L.date}` : clock(s));
  $('#to-live').hidden = L.live;
}
function setPos(p) {
  if (L.pos === 2 && p !== 2 && L.held !== null) { L.offset = L.held - now(); L.held = null; }
  if (p === 2 && L.pos !== 2) L.held = secs();
  L.pos = p; L.acc = 0; dirty = true; paintLesson();
}
function turn(px) { // positive is forward
  if (L.glide) return;
  if (L.pos === 1 && danger(secs())) return;
  L.spin += px * .012; dirty = true;
  if (L.pos === 0) { if (px > 0) L.turns = Math.min(40, L.turns + px / 60); }
  else if (L.pos === 1) { L.acc += px / 34; const n = Math.trunc(L.acc); if (n) { stepDate(n); L.acc -= n; L.live = false; } }
  else advance(px * 36);
  paintLesson();
}
function advance(d) {
  const a = L.held, b = a + d; L.live = false;
  const n = Math.floor(b / DAY) - Math.floor(a / DAY); if (n) stepDate(n);
  L.held = b;
}
$$('input[name=pos]').forEach(i => { i.onchange = () => setPos(+i.value); });
let grab = null;
if (lesson) {
strip.addEventListener('pointerdown', e => { grab = e.clientX; strip.setPointerCapture(e.pointerId); });
strip.addEventListener('pointermove', e => { if (grab === null) return; const d = e.clientX - grab; grab = e.clientX; turn(d); strip.style.setProperty('--x', `${(L.spin / .012) % 8}px`); });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => strip.addEventListener(t, () => { grab = null; }));
var nudge = d => { turn(L.pos === 2 ? d * 300 / 36 : L.pos === 1 ? d * 34.01 : d * 60); strip.style.setProperty('--x', `${(L.spin / .012) % 8}px`); };
strip.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); nudge(d); } });
$$('[data-nudge]').forEach(b => {
  let t; const stop = () => { clearInterval(t); t = 0; };
  b.addEventListener('pointerdown', () => { stop(); let n = 0; t = setInterval(() => { if (++n > 3) nudge(+b.dataset.nudge); }, 90); });
  ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach(k => b.addEventListener(k, stop));
  b.onclick = () => nudge(+b.dataset.nudge);
});
if (fixBtn) fixBtn.onclick = () => {
  $('#pos2').checked = true; setPos(2);
  const s = wrap(L.held), to = s < 6 * 3600 ? 6 * 3600 : DAY + 6 * 3600; L.held = s;
  L.glide = { from: s, to, t0: performance.now(), done: () => { $('#pos1').checked = true; setPos(1); $('#pos1').focus({ preventScroll: true }); } };
};
$('#to-live').onclick = () => { L.offset = 0; L.held = L.pos === 2 ? now() : null; L.date = new Date().getDate(); L.turns = 0; L.live = true; if (watch) watch.list[0].date?.(L.date); dirty = true; last = ''; paintLesson(); strip.focus({ preventScroll: true }); };
}

/* ---------- Watch choreography ---------- */
const stage = $('.stage'), holder = $('.view'), canvas = $('#watch'), chapters = $$('.chapter');
// x, y: centre on screen. fx, fy: the point of the watch that sits there.
const BIG = model === 'night-summit' ? 1.12 : 1, FX = { 'summit-41': .8, 'ice-peak': .75, 'night-summit': .7, 'himalayan-openwork': .85 }[model];
const POSE = {
  hero: [{ x: .7, y: .53, zoom: 1.08 * BIG, rx: .16, ry: -.52, rz: .16, fx: 0, fy: 0 }, { x: .54, y: .57, zoom: 1.18 * BIG, rx: .16, ry: -.5, rz: .16, fx: 0, fy: 0 }],
  anatomy: [{ x: .69, y: .52, zoom: .98 * BIG, rx: 0, ry: -.1, rz: 0, fx: 0, fy: 0 }, { x: .5, y: .57, zoom: 1.12 * BIG, rx: 0, ry: -.1, rz: 0, fx: 0, fy: 0 }],
  back: [{ x: .71, y: .53, zoom: 1.08, rx: .02, ry: Math.PI + .2, rz: 0, fx: 0, fy: 0 }, { x: .5, y: .58, zoom: 1.2, rx: .02, ry: Math.PI + .16, rz: 0, fx: 0, fy: 0 }],
  dark: [{ x: .7, y: .53, zoom: 1.5, rx: .1, ry: -.32, rz: -.08, fx: 0, fy: 0 }, { x: .5, y: .57, zoom: 1.45, rx: .1, ry: -.3, rz: -.06, fx: 0, fy: 0 }],
  crown: [{ x: .81, y: .52, zoom: 1.24, rx: .2, ry: -.5, rz: 0, fx: FX, fy: 0 }, { x: .52, y: .57, zoom: 1.3, rx: .2, ry: -.42, rz: 0, fx: .3, fy: 0 }]
};
const view = i => chapters[i].dataset.view, pose = i => POSE[view(i)][narrow.matches ? 1 : 0];
const cur = home ? {} : { ...pose(0) };
let W = 0, H = 0, drag = 0, dragV = 0, px = 0, py = 0, rot = 0, rotV = 0, lastY = scrollY, idx = -1, dark = 0, at = 0;
function progress() {
  const c = innerHeight / 2, mids = chapters.map(s => { const r = s.getBoundingClientRect(); return r.top + r.height / 2 - c; });
  let i = 0; while (i < mids.length - 2 && mids[i + 1] < 0) i++;
  let t = clamp(-mids[i] / (mids[i + 1] - mids[i])); const n = t > .5 ? i + 1 : i;
  if (n !== idx) { idx = n; stage.style.setProperty('--bg', chapters[n].style.getPropertyValue('--c')); dirty = true; }
  t = clamp((t - .18) / .64); return i + t * t * (3 - 2 * t);
}
function target() {
  const p = progress(), i = Math.min(Math.floor(p), chapters.length - 2), t = p - i, A = pose(i), B = pose(i + 1), o = {};
  for (const k in A) o[k] = mix(A[k], B[k], t);
  o.dk = mix(view(i) === 'dark' ? 1 : 0, view(i + 1) === 'dark' ? 1 : 0, t);
  return o;
}
/* Landing page: four watches in a row, then one at a time */
function rackAt(c, i) {
  const S = Math.min(H, W * 1.25), n = narrow.matches;
  if (c === 0) return { x: .125 + i * .25, y: n ? .6 : .86, s: .25 * W / (3.25 * S / 4.802), rx: .12, ry: -.3, rz: 0 };
  const d = i - (c - 1), big = i === 2 ? 1.12 : 1; return { x: (n ? .52 : .7) + d * 1.05, y: n ? .57 : .53, s: (n ? 1.15 : 1.05) * big, rx: .16, ry: -.5 + d * 1.3, rz: .14 };
}
function rack(ease) {
  const p = progress(); at = ease === 1 ? p : at + (p - at) * ease;
  const c = Math.min(Math.floor(at), chapters.length - 2), t = at - c, near = Math.max(0, Math.round(at) - 1);
  watch.light(watch.list[near]);
  watch.list.forEach((w, i) => { const A = rackAt(c, i), B = rackAt(c + 1, i), o = {}; for (const k in A) o[k] = mix(A[k], B[k], t); o.rx += py * .05; o.ry += px * .1 + drag; watch.place(w, o); });
  return Math.abs(p - at);
}
function size() {
  W = holder.clientWidth; H = holder.clientHeight;
  if (watch) watch.resize(W, H); dirty = true;
}

/* Anatomy: one part at a time, with a line drawn to it on the turning watch */
const parts = $$('.part'), lead = $('.lead'), leadL = $('line', lead), leadC = $('circle', lead);
const LOOK = { ring: [.05, .12], balance: [-.15, -.1], bridge: [.05, -.2], plate: [-.3, .05], flange: [.05, .2], strap: [.3, .1], dial: [.1, .12], mountain: [.12, .15], sky: [.1, .2], case: [.06, .22], bezel: [.1, .35], crown: [.1, -.6], date: [0, -.25], bracelet: [.35, 0], marker: [.1, .25], hour: [.08, .12], minute: [.08, -.12], seconds: [.05, 0] };
let part = parts[0]?.dataset.part;
parts.forEach(b => { const f = () => { part = b.dataset.part; parts.forEach(o => o.setAttribute('aria-expanded', o === b)); dirty = true; }; b.onclick = f; if (matchMedia('(hover:hover)').matches) b.addEventListener('pointerenter', f); });

let lpx = 0, lpy = 0, prev = performance.now(), beat = -1, visible = true, alive = false;
function frame(t) {
  if (!alive) return;
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (t - prev) / 1000); prev = t;
  if (!visible || document.hidden) return;
  const k = calm.matches ? 1 : 1 - Math.exp(-dt * 7); let move = 0;
  if (grabbed === null) { const d0 = drag; drag *= Math.exp(-dt * 3); if (Math.abs(drag) < .001) drag = 0; move += Math.abs(d0 - drag); }
  if (home) {
    move += rack(k) + Math.abs(px - lpx) + Math.abs(py - lpy); lpx = px; lpy = py;
    const s = now(), b = Math.floor(s * 6), live = watch.list.some(w => w.tick && w.g.visible);
    if (b !== beat || dirty || move > .0004 || live) { beat = b; dirty = false; watch.list.forEach(w => { if (!w.g.visible) return; watch.time(w, s, (b / 6) % 60); w.crown(0, 0); w.tick?.(t / 1000); }); watch.render(); }
    return;
  }
  const g = target(), w = watch.list[0], anat = view(idx) === 'anatomy' ? LOOK[part] : [0, 0], dk = g.dk; delete g.dk;
  g.rx += anat[0] + py * .05; g.ry += anat[1] + px * .09 + drag;
  for (const q in g) { const d = g[q] - cur[q]; cur[q] += d * k; move += Math.abs(d); }
  move += Math.abs(dk - dark); dark += (dk - dark) * (calm.matches ? 1 : 1 - Math.exp(-dt * 4)); watch.dark(dark);
  // Rotor: a heavy weight that hangs down and swings when disturbed
  const sv = scrollY - lastY; lastY = scrollY;
  if (!calm.matches) { rotV += sv * .012 + dragV * 2.2; dragV = 0; rotV += (-Math.sin(rot) * 9 - rotV * .75) * dt; rot += rotV * dt; }
  const swing = view(idx) === 'back' && (Math.abs(rotV) > .004 || Math.abs(Math.sin(rot)) > .004);
  const pull = L.pos - L.pull; L.pull += pull * (calm.matches ? 1 : 1 - Math.exp(-dt * 14));
  if (L.glide) {
    const u = clamp((t - L.glide.t0) / (calm.matches ? 1 : 1800)), e = u * u * (3 - 2 * u), v = mix(L.glide.from, L.glide.to, e);
    advance(v - L.held); L.spin += .06; dirty = true; paintLesson();
    if (u === 1) { const d = L.glide.done; L.held = wrap(L.held); L.glide = null; d(); }
  }
  const s = secs(), b = Math.floor(s * 6);
  if (b !== beat || dirty || move > .0006 || swing || Math.abs(pull) > .002 || (w.tick && !calm.matches)) {
    if (Math.floor(b / 6) !== Math.floor(beat / 6)) {
      const today = new Date().getDate();
      if (today !== L.day) { L.day = today; if (L.live) { L.date = today; w.date?.(today); } }
      paintLesson();
    }
    beat = b; dirty = false;
    watch.pose(w, cur); watch.time(w, s, L.held !== null ? Math.floor(s) % 60 : (b / 6) % 60);
    w.crown(L.pull, L.spin); w.rotor?.(rot); w.tick?.(t / 1000); watch.render(); drawLead(w);
  }
}
function drawLead(w) {
  const on = view(idx) === 'anatomy'; lead.classList.toggle('on', on); if (!on) return;
  const [x, y] = watch.project(w, part);
  leadC.setAttribute('cx', x); leadC.setAttribute('cy', y);
  if (narrow.matches) { leadL.setAttribute('x1', x); leadL.setAttribute('x2', x); leadL.setAttribute('y1', y); leadL.setAttribute('y2', y); return; }
  const el = parts.find(p => p.dataset.part === part), r = el.getBoundingClientRect(), h = holder.getBoundingClientRect();
  const x1 = r.right - h.left + 14, y1 = r.top - h.top + 23, a = Math.atan2(y - y1, x - x1);
  leadL.setAttribute('x1', x1); leadL.setAttribute('y1', y1); leadL.setAttribute('x2', x - Math.cos(a) * 9); leadL.setAttribute('y2', y - Math.sin(a) * 9);
}
let grabbed = null;
stage.addEventListener('pointerdown', e => { if (e.button || e.target.closest('a,button,input,label,.panel,[role=slider]')) return; grabbed = e.clientX; stage.classList.add('dragging'); });
addEventListener('pointermove', e => {
  if (grabbed !== null) { const d = e.clientX - grabbed; grabbed = e.clientX; drag += d * .007; dragV += d * .012; }
  else if (e.pointerType === 'mouse' && !calm.matches) { px = e.clientX / innerWidth * 2 - 1; py = e.clientY / innerHeight * 2 - 1; }
}, { passive: true });
['pointerup', 'pointercancel'].forEach(k => addEventListener(k, () => { grabbed = null; stage.classList.remove('dragging'); }));

new IntersectionObserver(([e]) => { visible = e.isIntersecting; dirty = true; }).observe(holder);
let ro; new ResizeObserver(() => { cancelAnimationFrame(ro); ro = requestAnimationFrame(size); }).observe(holder);
paintLesson(); setInterval(paintLesson, 1000);

async function start() {
  try {
    const [{ createScene }] = await Promise.all([import('./watch.js'), document.fonts.load('500 39px Jost'), document.fonts.load('600 100px Jost')]);
    const names = $$('[data-watch]').map(e => e.dataset.watch);
    watch = await createScene(canvas, { logo: $('#mark path').getAttribute('d'), base: new URL('./', import.meta.url).href, models: home ? names : [model] });
    size(); if (home) at = progress(); else { const g = target(); dark = g.dk; delete g.dk; Object.assign(cur, g); watch.list[0].date?.(L.date); watch.list[0].ready?.then(() => { dirty = true; }); }
    const v = $('input[name=variant]:checked'); if (v) watch.list[0].variant(v.value);
    alive = true; requestAnimationFrame(t => { prev = t; frame(t); requestAnimationFrame(() => document.documentElement.classList.add('has-watch')); });
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); alive = false; document.documentElement.classList.remove('has-watch'); });
    canvas.addEventListener('webglcontextrestored', () => location.reload());
    window.__w = watch;
  } catch (err) { document.documentElement.classList.add('no-watch'); console.warn('3D view unavailable, showing the still image.', err); }
}
const idle = window.requestIdleCallback || (f => setTimeout(f, 60));
if (document.readyState === 'complete') idle(start); else addEventListener('load', () => idle(start));

/* ---------- Dial and strap choices ---------- */
$$('input[name=variant]').forEach(i => { i.onchange = () => { watch?.list[0].variant(i.value); dirty = true; }; });

/* ---------- Watch record: stays in this browser ---------- */
const form = $('#record-form'), KEY = 'mount-everest-record-' + model, saved = $('#saved');
if (form) {
try { const d = JSON.parse(localStorage.getItem(KEY) || '{}'); for (const k in d) if (form.elements[k]) form.elements[k].value = d[k]; } catch {}
let st;
form.addEventListener('input', () => {
  clearTimeout(st); st = setTimeout(() => {
    try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(new FormData(form)))); saved.textContent = 'Saved in this browser.'; }
    catch { saved.textContent = 'This browser is blocking storage. Print the record to keep it.'; }
  }, 400);
});
form.addEventListener('submit', e => { e.preventDefault(); print(); });
$('#clear').onclick = () => { if (!confirm('Clear every field in your watch record?')) return; form.reset(); try { localStorage.removeItem(KEY); } catch {} saved.textContent = 'Record cleared.'; };
}
