
(() => {
const live = document.documentElement.hasAttribute('data-8b-live');
const measures = new Set();
let queued = false;
const run = fn => { try { fn(); } catch (error) { console.error('[motion-kit] measure failed', error); } };
const remeasure = () => {
if (queued) return;
queued = true;
requestAnimationFrame(() => { queued = false; measures.forEach(run); realign(); });
};
const realign = () => document.getAnimations().forEach(animation => {
if (animation.timeline && animation.timeline !== document.timeline && animation.playState === 'running') { animation.pause(); animation.play(); }
});
window.motionKit = {
live,
box(element) {
if (!(element instanceof HTMLElement)) { const r = element.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; }
let x = 0, y = 0, node = element;
while (node) { x += node.offsetLeft; y += node.offsetTop; node = node.offsetParent; }
return { x, y, w: element.offsetWidth, h: element.offsetHeight };
},
set(element, vars) { for (const [name, value] of Object.entries(vars)) element.style.setProperty(name, String(value)); },
measure(fn) { if (!live) return; measures.add(fn); run(fn); },
scene(id, fn) {
if (!live) return;
try { fn(); } catch (error) {
console.error(`[motion-kit] scene ${id} failed; its section stays static`, error);
document.querySelector(`style[data-8b-part="scene:${id}"]`)?.setAttribute('media', 'not all');
}
}
};
if (!live) { window.motionReady = Promise.resolve(); return; }
const number = () => document.querySelectorAll('[data-8b-items]').forEach(group => {
let items;
try { items = [...group.querySelectorAll(group.getAttribute('data-8b-items'))]; } catch { return; }
items.forEach((item, index) => { item.style.setProperty('--i', index); item.style.setProperty('--n', items.length); });
});
number();
measures.add(number);
requestAnimationFrame(realign);
new ResizeObserver(remeasure).observe(document.body);
document.fonts?.ready.then(remeasure);
addEventListener('load', remeasure);
window.motionReady = (document.fonts?.ready ?? Promise.resolve()).then(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
})();
(() => {
const kit = window.motionKit;
if (!kit.live || !matchMedia('(pointer: fine)').matches) return;
let target = scrollY, current = scrollY, last = 0, running = false, paused = false;
const inner = (node, dy) => {
for (; node && node !== document.body && node !== document.documentElement; node = node.parentElement) {
if (!/(auto|scroll)/.test(getComputedStyle(node).overflowY) || node.scrollHeight <= node.clientHeight) continue;
if (dy > 0 ? node.scrollTop + node.clientHeight < node.scrollHeight - 1 : node.scrollTop > 0) return true;
}
return false;
};
const step = now => {
current += (target - current) * (1 - Math.exp(-5.3 * Math.min(0.05, (now - last) / 1000)));
last = now;
if (Math.abs(target - current) < 0.5) current = target;
scrollTo({ top: current, behavior: 'instant' });
if (current !== target) requestAnimationFrame(step); else running = false;
};
addEventListener('wheel', event => {
if (paused || event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY) || inner(event.target, event.deltaY)) return;
event.preventDefault();
if (!running) target = current = scrollY;
const unit = event.deltaMode === 1 ? 40 : event.deltaMode === 2 ? innerHeight : 1;
target = Math.max(0, Math.min(document.documentElement.scrollHeight - innerHeight, target + event.deltaY * unit * 0.95));
if (!running) { running = true; last = performance.now(); requestAnimationFrame(step); }
}, { passive: false });
kit.wheel = { stop() { paused = true; }, start() { paused = false; } };
})();
(() => {
const kit = window.motionKit;
if (!kit.live) return;
const at = element => {
const own = /^(\d{1,3}(?:\.\d+)?)%$/.exec((element.getAttribute('data-8b-enter') || '').trim());
return own && +own[1] <= 100 ? own[1] / 100 : 0.88;
};
let pending = [...document.querySelectorAll('[data-8b-motion]')].map(element => ({ element, y: 0, at: at(element) }));
let queued = false;
const check = () => {
queued = false;
pending = pending.filter(item => {
if (item.y > scrollY + innerHeight * item.at) return true;
item.element.classList.add('is-in');
return false;
});
};
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(check); } };
kit.measure(() => { pending.forEach(item => { item.y = kit.box(item.element).y; }); queue(); });
addEventListener('scroll', queue, { passive: true });
})();
(() => {
const kit = window.motionKit;
if (!kit.live) return;
const sheet = new CSSStyleSheet();
sheet.replaceSync('.line{display:block;overflow:clip;padding-block:.12em;margin-block:-.12em}.line:not(:last-child){margin-bottom:0}.line+.line{margin-top:-.24em}.line+.line>.line__in{text-indent:0}:where(h1,h2,h3,h4,h5,h6,p,div,blockquote,figcaption,dd,dt):where([data-8b-split="lines"]:has(>.line)){display:flow-root}.line__in{display:block}.kit-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}');
document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
const sources = new WeakMap(), widths = new WeakMap();
const graphemes = typeof Intl.Segmenter === 'function'
? text => [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)].map(part => part.segment)
: text => [...text];
const span = (className, text) => { const element = document.createElement('span'); element.className = className; if (text != null) element.textContent = text; return element; };
const split = element => {
const mode = element.getAttribute('data-8b-split');
if (sources.has(element)) element.innerHTML = sources.get(element); else sources.set(element, element.innerHTML);
const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT), texts = [];
while (walker.nextNode()) texts.push(walker.currentNode);
let index = 0;
for (const node of texts) {
const fragment = document.createDocumentFragment();
for (const piece of node.data.split(/(\s+)/)) {
if (!piece) continue;
if (/^\s+$/.test(piece)) { fragment.append(piece); continue; }
const word = span('w');
if (mode === 'chars') {
word.setAttribute('aria-hidden', 'true');
for (const character of graphemes(piece)) { const c = span('c', character); c.style.setProperty('--i', index++); word.append(c); }
} else {
word.textContent = piece;
if (mode === 'words') word.style.setProperty('--i', index++);
}
fragment.append(word);
}
node.replaceWith(fragment);
}
if (mode === 'chars') element.append(span('kit-sr', element.textContent.replace(/\s+/g, ' ').trim()));
if (mode === 'lines') {
const lines = [];
let top = null;
for (const child of [...element.childNodes]) {
const probe = child.nodeType === 1 ? child : null;
const at = probe ? probe.getBoundingClientRect().top : top;
if (probe && (top === null || Math.abs(at - top) > 2)) { lines.push([]); top = at; }
if (!lines.length) lines.push([]);
lines.at(-1).push(child);
}
lines.forEach((nodes, i) => {
const line = span('line'), inner = span('line__in');
line.style.setProperty('--i', i);
nodes[0].before(line);
inner.append(...nodes);
line.append(inner);
});
index = lines.length;
widths.set(element, element.clientWidth);
}
element.style.setProperty('--n', index);
};
const pending = [];
let busy = false;
const drain = () => {
if (busy) return;
const element = pending.shift();
if (!element) return;
busy = true;
setTimeout(() => { try { split(element); } catch (error) { console.error('[motion-kit] split failed', error); } busy = false; drain(); }, 0);
};
const near = new IntersectionObserver(entries => entries.forEach(entry => {
if (!entry.isIntersecting) return;
near.unobserve(entry.target);
pending.push(entry.target);
drain();
}), { rootMargin: '100% 0px 100% 0px' });
(document.fonts?.ready ?? Promise.resolve()).then(() => document.querySelectorAll('[data-8b-split]').forEach(element => near.observe(element)));
kit.measure(() => document.querySelectorAll('[data-8b-split="lines"]').forEach(element => {
if (sources.has(element) && widths.get(element) !== element.clientWidth) { pending.push(element); drain(); }
}));
})();
(() => {
if (!window.motionKit.live) return;
const sheet = new CSSStyleSheet();
sheet.replaceSync('[data-8b-off],[data-8b-off]::before,[data-8b-off]::after{animation-play-state:paused!important}');
document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
const watch = new IntersectionObserver(entries => entries.forEach(entry => entry.target.toggleAttribute('data-8b-off', !entry.isIntersecting)));
const watched = new WeakSet();
const scan = () => document.getAnimations().forEach(animation => {
const element = animation.effect?.target;
if (!element || watched.has(element) || animation.effect.getTiming().iterations !== Infinity || animation.timeline !== document.timeline) return;
watched.add(element);
watch.observe(element);
});
scan();
addEventListener('load', scan);
document.addEventListener('animationstart', scan, true);
})();
(() => {
const kit = window.motionKit;
kit.track = () => {};
if (!kit.live) return;
const named = { top: 0, center: 0.5, bottom: 1 };
const point = text => text.trim().split(/\s+/).map(word => named[word] ?? parseFloat(word) / 100);
kit.track = (element, start, end, fn) => {
const [s0, v0] = point(start), [s1, v1] = point(end);
let queued = false;
const run = () => {
queued = false;
const box = element.getBoundingClientRect(), vh = innerHeight;
const d0 = box.top + box.height * s0 - vh * v0, d1 = box.top + box.height * s1 - vh * v1;
fn(d1 === d0 ? (d0 <= 0 ? 1 : 0) : Math.min(1, Math.max(0, -d0 / (d1 - d0))));
};
addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(run); } }, { passive: true });
kit.measure(run);
};
})();


(() => {
  const arrows = [...document.querySelectorAll('.m-arrow')].filter(arrow => arrow.querySelector('.m-arrow__flow'));
  if (!arrows.length || !('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => entry.target.toggleAttribute('data-idle', !entry.isIntersecting));
  }, { rootMargin: '10% 0px' });
  arrows.forEach(arrow => observer.observe(arrow));
})();


(() => {
  const nav = document.getElementById('nav');
  if (!nav) return;
  let last = window.scrollY;
  let run = 0;
  const onScroll = () => {
    const y = window.scrollY;
    const delta = y - last;
    last = y;
    nav.toggleAttribute('data-scrolled', y > 8);
    if (nav.hasAttribute('data-open') || delta === 0) return;
    if ((delta > 0) !== (run > 0)) run = 0;
    run += delta;
    if (y < 90) nav.removeAttribute('data-hidden');
    else if (run > 30) nav.setAttribute('data-hidden', '');
    else if (run < -30) nav.removeAttribute('data-hidden');
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  nav.addEventListener('focusin', () => nav.removeAttribute('data-hidden'));

  const button = nav.querySelector('.nav__menu');
  const panel = document.getElementById('nav-menu');
  const close = panel.querySelector('.nav__close');
  const open = () => {
    panel.hidden = false;
    nav.setAttribute('data-open', '');
    nav.removeAttribute('data-hidden');
    button.setAttribute('aria-expanded', 'true');
    window.motionKit?.wheel?.stop();
    document.documentElement.style.overflow = 'hidden';
    close.focus();
  };
  const shut = (returnFocus = true) => {
    panel.hidden = true;
    nav.removeAttribute('data-open');
    button.setAttribute('aria-expanded', 'false');
    document.documentElement.style.overflow = '';
    window.motionKit?.wheel?.start();
    if (returnFocus) button.focus();
  };
  button.addEventListener('click', open);
  close.addEventListener('click', () => shut());
  panel.addEventListener('click', event => { if (event.target.closest('a')) shut(false); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !panel.hidden) shut(); });
})();


motionKit.scene("signals", () => {
  const make = (tag, attrs, ...children) => { const el = tag.startsWith('svg:') ? document.createElementNS('http://www.w3.org/2000/svg', tag.slice(4)) : document.createElement(tag); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v); el.append(...children); return el; };
  document.querySelector("#signals .signals__dial").append(...Array.from({ length: 6 }, (_, i) => make("span", { class: "signals__tick", style: `transform: rotate(${["-38","-24","-12","30","-56","46"][i]}deg)` })));
  { const targets = ["#signals .signals__list > li:nth-of-type(1)", "#signals .signals__dial > span:nth-child(1)"].map(s => document.querySelector(s)); motionKit.track(document.querySelector("#signals .signals__list > li:nth-of-type(1)"), "0% 50%", "100% 50%", p => targets.forEach(t => t.classList.toggle("is-active", p > 0 && p < 1))); }
  { const targets = ["#signals .signals__list > li:nth-of-type(2)", "#signals .signals__dial > span:nth-child(2)"].map(s => document.querySelector(s)); motionKit.track(document.querySelector("#signals .signals__list > li:nth-of-type(2)"), "0% 50%", "100% 50%", p => targets.forEach(t => t.classList.toggle("is-active", p > 0 && p < 1))); }
  { const targets = ["#signals .signals__list > li:nth-of-type(3)", "#signals .signals__dial > span:nth-child(3)"].map(s => document.querySelector(s)); motionKit.track(document.querySelector("#signals .signals__list > li:nth-of-type(3)"), "0% 50%", "100% 50%", p => targets.forEach(t => t.classList.toggle("is-active", p > 0 && p < 1))); }
  { const targets = ["#signals .signals__list > li:nth-of-type(4)", "#signals .signals__dial > span:nth-child(4)"].map(s => document.querySelector(s)); motionKit.track(document.querySelector("#signals .signals__list > li:nth-of-type(4)"), "0% 50%", "100% 50%", p => targets.forEach(t => t.classList.toggle("is-active", p > 0 && p < 1))); }
  { const targets = ["#signals .signals__list > li:nth-of-type(5)", "#signals .signals__dial > span:nth-child(5)"].map(s => document.querySelector(s)); motionKit.track(document.querySelector("#signals .signals__list > li:nth-of-type(5)"), "0% 50%", "100% 50%", p => targets.forEach(t => t.classList.toggle("is-active", p > 0 && p < 1))); }
  { const targets = ["#signals .signals__list > li:nth-of-type(6)", "#signals .signals__dial > span:nth-child(6)"].map(s => document.querySelector(s)); motionKit.track(document.querySelector("#signals .signals__list > li:nth-of-type(6)"), "0% 50%", "100% 50%", p => targets.forEach(t => t.classList.toggle("is-active", p > 0 && p < 1))); }
});


motionKit.scene("field", () => {
  const section = document.getElementById("field");
  const head = section.querySelector(".field__head");
  const stage = section.querySelector(".field__stage");
  const shards = [...section.querySelectorAll(".field__shard")];
  motionKit.measure(() => {
    motionKit.set(section, { "--field-stage-top": head.offsetTop + head.offsetHeight + parseFloat(getComputedStyle(head).marginBottom) + "px" });
    const s = motionKit.box(stage);
    shards.forEach(shard => {
      const r = motionKit.box(shard);
      motionKit.set(shard, { "--field-piece-x": (s.x + s.w / 2 - (r.x + r.w / 2)) * 0.92 + "px", "--field-piece-y": (s.y + s.h / 2 - (r.y + r.h / 2)) * 0.92 + "px" });
    });
  });
});


motionKit.scene("voices", () => {
  const section = document.getElementById("voices");
  const pin = section.querySelector(".voices__pin");
  const track = section.querySelector(".voices__track");
  const cards = [...section.querySelectorAll(".voices__card")];
  motionKit.measure(() => {
    const style = getComputedStyle(pin);
    const inner = pin.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    motionKit.set(section, { "--voices-travel": Math.max(0, track.scrollWidth - inner) + "px" });
    const view = document.documentElement.clientWidth;
    cards.forEach(card => {
      const box = motionKit.box(card);
      const start = box.x - view, end = box.x + box.w - view * 0.97;
      const passed = Math.min(1, Math.max(0, -start / (end - start)));
      motionKit.set(card, { "--voices-tint-start": start + "px", "--voices-tint-end": end + "px", "--voices-tint-hold": 30 * (1 - passed) ** 3 + "%" });
    });
  });
});

(() => {
  const wa = 'https://wa.me/923185802098?text=';
  const lead = document.getElementById('leadForm');
  if (lead) lead.addEventListener('submit', e => {
    e.preventDefault();
    const email = document.getElementById('leadEmail'), need = document.getElementById('leadNeed'), st = lead.querySelector('.report__status');
    if (!email.value.trim() || !email.checkValidity()) { st.textContent = st.dataset.error; email.setAttribute('aria-invalid','true'); email.focus(); return; }
    email.removeAttribute('aria-invalid'); st.textContent = st.dataset.ok;
    window.open(wa + encodeURIComponent('Assalamualaikum bhai, mujhe free quotation chahiye.\nEmail: ' + email.value.trim() + '\nZaroorat: ' + need.value), '_blank');
    lead.reset();
  });
  const qf = document.getElementById('quoteForm');
  if (qf) qf.addEventListener('submit', e => {
    e.preventDefault();
    const n = document.getElementById('fName'), em = document.getElementById('fEmail'), b = document.getElementById('fBuild'), st = qf.querySelector('.contact__status');
    if (!n.value.trim() || !em.value.trim() || !em.checkValidity() || !b.value.trim()) { st.textContent = st.dataset.error; return; }
    st.textContent = st.dataset.ok;
    window.open(wa + encodeURIComponent('Assalamualaikum bhai, mujhe free quotation chahiye.\nNaam: ' + n.value.trim() + '\nEmail: ' + em.value.trim() + '\nProject: ' + b.value.trim()), '_blank');
    qf.reset();
  });
  const y = document.getElementById('year'); if (y) y.textContent = new Date().getFullYear();
})();
