import './style.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { MODELS } from './bricks/models.js';
import { BrickModel } from './bricks/builder.js';
import { HeroScene } from './three/hero.js';
import { StageScene } from './three/stage.js';
import { Viewer, renderThumbnails } from './three/viewer.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const isTouch = matchMedia('(hover: none), (pointer: coarse)').matches;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

document.body.classList.add('is-loading');
history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

/* ================= SMOOTH SCROLL ================= */
const lenis = new Lenis({ lerp: 0.09, smoothWheel: !reduced });
lenis.stop();
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

$$('a[href^="#"]').forEach((a) =>
  a.addEventListener('click', (e) => {
    const target = a.getAttribute('href');
    if (target.length < 2 && target !== '#') return;
    e.preventDefault();
    lenis.scrollTo(target === '#top' ? 0 : target, { duration: 1.6 });
  }),
);

/* piece counts (cheap: build once, read counts) */
const PIECES = {};
MODELS.forEach((d) => (PIECES[d.id] = new BrickModel(d).count));

/* ================= 3D SCENES ================= */
const hero = new HeroScene($('#hero-canvas'));
const stage = new StageScene($('#stage-canvas'));
const viewer = new Viewer($('#viewer-canvas'));
let thumbs = {};

/* ================= PRELOADER ================= */
async function preload() {
  const num = $('#loader-num');
  const counter = { v: 0 };
  const bricks = $$('.loader__bricks span');
  gsap.to(bricks, { opacity: 1, y: 0, duration: 0.6, stagger: 0.25, ease: 'bounce.out' });
  const fake = gsap.to(counter, {
    v: 86,
    duration: 2.2,
    ease: 'power2.out',
    onUpdate: () => (num.textContent = Math.round(counter.v)),
  });
  const [t] = await Promise.all([
    renderThumbnails(MODELS),
    document.fonts.ready,
    new Promise((r) => setTimeout(r, 1400)),
  ]);
  thumbs = t;
  fake.kill();
  await gsap.to(counter, {
    v: 100,
    duration: 0.5,
    ease: 'power2.inOut',
    onUpdate: () => (num.textContent = Math.round(counter.v)),
  });
  const tl = gsap.timeline();
  tl.to('.loader__bricks span', { y: -40, opacity: 0, stagger: 0.05, duration: 0.4, ease: 'power2.in' })
    .to(['.loader__count', '.loader__label'], { yPercent: -40, opacity: 0, duration: 0.4 }, '<')
    .to('.loader__panel', { y: 0, duration: 0.7, stagger: 0.12, ease: 'expo.inOut' }, '-=0.1')
    .set('.loader', { background: 'transparent' })
    .set(['.loader__bricks', '.loader__count', '.loader__label'], { display: 'none' })
    .to('.loader__panel', { yPercent: -100, duration: 0.8, stagger: { each: 0.1, from: 'end' }, ease: 'expo.inOut' })
    .add(() => {
      document.body.classList.remove('is-loading');
      lenis.start();
      heroIntro();
    }, '-=0.6')
    .set('.loader', { display: 'none' });
  return tl;
}

/* ================= HERO ================= */
const heroSplit = SplitText.create('.hero__title .split', { type: 'chars', mask: 'chars' });
gsap.set(heroSplit.chars, { yPercent: 110, rotate: 8 });
const leadSplit = SplitText.create('.hero__lead', { type: 'lines', mask: 'lines' });
gsap.set(leadSplit.lines, { yPercent: 105 });
gsap.set(['.hero__tags span', '.scroll-hint', '.header'], { autoAlpha: 0, y: 20 });

function heroIntro() {
  const tl = gsap.timeline();
  tl.to(heroSplit.chars, { yPercent: 0, rotate: 0, duration: 1.1, stagger: 0.035, ease: 'expo.out' })
    .to(hero, { intro: 1, duration: 1.8, ease: 'expo.out' }, 0.15)
    .to(leadSplit.lines, { yPercent: 0, duration: 1, stagger: 0.08, ease: 'expo.out' }, 0.5)
    .to(['.header', '.hero__tags span', '.scroll-hint'], { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.06, ease: 'expo.out' }, 0.6);
}

gsap.to(hero, {
  scroll: 1,
  ease: 'none',
  scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
});
$$('.hero__title .line').forEach((line, i) => {
  gsap.to(line, {
    xPercent: i % 2 ? 18 : -18,
    ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
  });
});

/* ================= HEADER hide/show ================= */
let lastY = 0;
lenis.on('scroll', ({ scroll }) => {
  const h = $('.header');
  if (scroll > 200 && scroll > lastY + 4) h.classList.add('is-hidden');
  else if (scroll < lastY - 4 || scroll < 200) h.classList.remove('is-hidden');
  lastY = scroll;
});

/* ================= MARQUEE (velocity driven) ================= */
{
  const track = $('.marquee__track');
  const html = MODELS.map(
    (m) => `<span class="marquee__item"><span class="marquee__chip" style="--c:${m.bg}"></span>${m.name}</span>`,
  ).join('');
  track.innerHTML = html + html + html;
  let x = 0, dir = -1, boost = 0;
  lenis.on('scroll', ({ velocity }) => {
    boost = velocity;
    if (Math.abs(velocity) > 0.5) dir = velocity > 0 ? -1 : 1;
  });
  gsap.ticker.add((_, dt) => {
    const third = track.scrollWidth / 3;
    x += (dir * (1.2 + Math.abs(boost) * 0.6) * dt) / 16;
    if (x <= -third) x += third;
    if (x > 0) x -= third;
    track.style.transform = `translate3d(${x}px,0,0) skewX(${gsap.utils.clamp(-12, 12, -boost * 0.6)}deg)`;
    boost *= 0.92;
  });
}

/* ================= MANIFESTO (word fill) ================= */
{
  const split = SplitText.create('#manifesto-text', { type: 'words', wordsClass: 'word' });
  gsap.to(split.words, {
    opacity: 1,
    stagger: 0.1,
    ease: 'none',
    scrollTrigger: { trigger: '.manifesto', start: 'top 70%', end: 'bottom 70%', scrub: true },
  });
  gsap.from('.sticker', {
    scale: 0,
    rotate: -90,
    duration: 1.2,
    ease: 'elastic.out(1, 0.5)',
    scrollTrigger: { trigger: '.manifesto', start: 'top 70%' },
  });
  gsap.to('.sticker', {
    y: -160,
    ease: 'none',
    scrollTrigger: { trigger: '.manifesto', start: 'top bottom', end: 'bottom top', scrub: true },
  });
}

/* ================= COLLECTION ================= */
let current = -1;
let nameSplit = null;
const colEl = $('.collection');
const dots = $('#col-dots');
MODELS.forEach((m, i) => {
  const b = document.createElement('button');
  b.setAttribute('aria-label', m.name);
  b.dataset.magnetic = '';
  b.addEventListener('click', () => {
    const st = colTrigger;
    lenis.scrollTo(st.start + ((i + 0.5) / MODELS.length) * (st.end - st.start), { duration: 1.4 });
  });
  dots.appendChild(b);
});

function setCollection(i, first = false) {
  if (i === current) return;
  const dirDown = i > current;
  current = i;
  const m = MODELS[i];
  const pin = $('.collection__pin');
  pin.style.setProperty('--col-bg', m.bg);
  pin.style.setProperty('--col-ink', m.ink);
  stage.show(i);
  $$('button', dots).forEach((b, k) => b.classList.toggle('is-active', k === i));
  $('#col-num').textContent = m.num;

  const fields = {
    '#col-tagline': m.tagline,
    '#col-name': m.name,
    '#col-desc': m.desc,
    '#col-pieces': PIECES[m.id],
    '#col-level': m.level,
    '#col-time': m.time,
  };
  const swap = () => {
    nameSplit?.revert();
    Object.entries(fields).forEach(([s, v]) => ($(s).textContent = v));
    nameSplit = SplitText.create('#col-name', { type: 'chars,words', mask: 'chars' });
    gsap.from(nameSplit.chars, { yPercent: dirDown ? 110 : -110, duration: 0.9, stagger: 0.02, ease: 'expo.out' });
    gsap.fromTo(
      ['#col-tagline', '#col-desc', '.collection__meta li', '#col-open'],
      { y: 30, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 0.8, stagger: 0.05, ease: 'expo.out' },
    );
  };
  const big = $('#col-bignum');
  gsap.to(big, {
    yPercent: dirDown ? -30 : 30,
    autoAlpha: 0,
    duration: 0.3,
    onComplete: () => {
      big.textContent = m.num;
      gsap.fromTo(big, { yPercent: dirDown ? 30 : -30 }, { yPercent: 0, autoAlpha: 0.22, duration: 0.8, ease: 'expo.out' });
    },
  });
  if (first) return swap();
  gsap.to(['#col-name', '#col-tagline', '#col-desc', '.collection__meta li', '#col-open'], {
    y: dirDown ? -24 : 24,
    autoAlpha: 0,
    duration: 0.3,
    stagger: 0.02,
    ease: 'power2.in',
    onComplete: () => {
      gsap.set(['#col-name'], { y: 0, autoAlpha: 1 });
      swap();
    },
    overwrite: true,
  });
}

colEl.style.height = `${MODELS.length * 100}vh`;
const colTrigger = ScrollTrigger.create({
  trigger: colEl,
  start: 'top top',
  end: 'bottom bottom',
  pin: '.collection__pin',
  pinSpacing: false,
  onUpdate: (self) => {
    const i = Math.min(MODELS.length - 1, Math.floor(self.progress * MODELS.length));
    setCollection(i);
  },
  onEnter: () => current === -1 && setCollection(0, true),
});

const openCurrent = (e) => openViewer(MODELS[Math.max(current, 0)], e);
$('#col-open').addEventListener('click', openCurrent);
$('#stage-canvas').addEventListener('click', openCurrent);

/* ================= INDEX LIST + hover preview ================= */
{
  const list = $('#index-list');
  list.innerHTML = MODELS.map(
    (m, i) => `
    <li class="index__row" data-i="${i}" style="--row-bg:${m.bg};--row-ink:${m.ink}" data-cursor="Voir">
      <span class="mono">${m.num}</span>
      <span class="index__name">${m.name}</span>
      <span class="mono index__level">${m.level} · ${PIECES[m.id]} pcs</span>
      <span class="index__arrow">→</span>
    </li>`,
  ).join('');

  const preview = $('#index-preview');
  const inner = $('.index__preview-inner', preview);
  gsap.set(preview, { xPercent: -50, yPercent: -50, scale: 0 });
  const xTo = gsap.quickTo(preview, 'x', { duration: 0.6, ease: 'power3' });
  const yTo = gsap.quickTo(preview, 'y', { duration: 0.6, ease: 'power3' });
  const rTo = gsap.quickTo(preview, 'rotate', { duration: 0.8, ease: 'power3' });
  let px = 0, lastIdx = -1;
  window.addEventListener('pointermove', (e) => {
    xTo(e.clientX);
    yTo(e.clientY);
    rTo(gsap.utils.clamp(-14, 14, (e.clientX - px) * 0.6));
    px = e.clientX;
  });

  $$('.index__row', list).forEach((row) => {
    const i = +row.dataset.i;
    const m = MODELS[i];
    row.addEventListener('pointerenter', () => {
      gsap.to(preview, { scale: 1, duration: 0.5, ease: 'expo.out' });
      const img = new Image();
      img.src = thumbs[m.id];
      img.alt = '';
      img.style.background = m.bg;
      inner.appendChild(img);
      const from = i > lastIdx ? 100 : -100;
      gsap.fromTo(img, { yPercent: from, scale: 1.3 }, { yPercent: 0, scale: 1, duration: 0.7, ease: 'expo.out' });
      while (inner.children.length > 3) inner.firstElementChild.remove();
      lastIdx = i;
    });
    row.addEventListener('pointerleave', () => gsap.to(preview, { scale: 0, duration: 0.4, ease: 'power3.in' }));
    row.addEventListener('click', (e) => {
      gsap.to(preview, { scale: 0, duration: 0.3 });
      openViewer(m, e);
    });
  });

  gsap.from('.index__row', {
    y: 60,
    autoAlpha: 0,
    duration: 1,
    stagger: 0.08,
    ease: 'expo.out',
    scrollTrigger: { trigger: list, start: 'top 80%' },
  });
}

/* ================= word reveals ================= */
$$('.split-words').forEach((el) => {
  const s = SplitText.create(el, { type: 'words,chars', mask: 'chars' });
  gsap.from(s.chars, {
    yPercent: 110,
    rotate: 6,
    duration: 1,
    stagger: 0.02,
    ease: 'expo.out',
    scrollTrigger: { trigger: el, start: 'top 85%' },
  });
});

/* ================= PROCESS stacking cards ================= */
{
  const cards = $$('.card');
  cards.forEach((card, i) => {
    if (i === cards.length - 1) return;
    gsap.to(card, {
      scale: 0.88 + i * 0.03,
      filter: 'brightness(0.7)',
      rotate: i % 2 ? 1.5 : -1.5,
      ease: 'none',
      scrollTrigger: { trigger: cards[i + 1], start: 'top bottom', end: 'top 110px', scrub: true },
    });
  });
}

/* ================= NUMBERS ================= */
$('#total-pieces').dataset.count = Object.values(PIECES).reduce((a, b) => a + b, 0);
$$('[data-count]').forEach((el) => {
  const o = { v: 0 };
  const target = +el.dataset.count;
  const suf = el.dataset.suffix || '';
  ScrollTrigger.create({
    trigger: el,
    start: 'top 90%',
    once: true,
    onEnter: () =>
      gsap.to(o, {
        v: target,
        duration: 2,
        ease: 'expo.out',
        onUpdate: () => (el.textContent = Math.round(o.v).toLocaleString('fr-FR') + suf),
        onComplete: () => (el.textContent = target.toLocaleString('fr-FR') + suf),
      }),
  });
  if (!target) el.textContent = '0' + suf;
});

/* ================= FOOTER ================= */
gsap.from('.footer__giant span', {
  yPercent: 100,
  rotate: (i) => (i % 2 ? 14 : -14),
  duration: 1.2,
  stagger: 0.06,
  ease: 'elastic.out(1, 0.6)',
  scrollTrigger: { trigger: '.footer__giant', start: 'top 95%' },
});
$$('.footer__giant span').forEach((s) =>
  s.addEventListener('pointerenter', () =>
    gsap.fromTo(s, { y: 0 }, { y: '-0.12em', duration: 0.25, yoyo: true, repeat: 1, ease: 'power2.out' }),
  ),
);
$('#newsletter').addEventListener('submit', (e) => {
  e.preventDefault();
  const msg = $('#newsletter-msg');
  msg.textContent = 'Clic ! Tu fais partie de la bande 🧱';
  gsap.fromTo(msg, { y: 10, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6, ease: 'expo.out' });
  e.target.reset();
});

/* ================= VIEWER ================= */
let viewerOpen = false;
let origin = '50% 50%';
let vNameSplit = null;
const vEl = $('#viewer');
const stepInput = $('#v-step');
const explodeInput = $('#v-explode');
const rotateBtn = $('#v-rotate');
rotateBtn.classList.add('is-on');

function openViewer(def, e) {
  if (viewerOpen) return;
  viewerOpen = true;
  lenis.stop();
  vEl.style.setProperty('--v-bg', def.bg);
  vEl.style.setProperty('--v-ink', def.ink);
  origin = `${e?.clientX ?? innerWidth / 2}px ${e?.clientY ?? innerHeight / 2}px`;
  vNameSplit?.revert();
  $('#v-num').textContent = `N°${def.num} — ${def.level} · ${def.time}`;
  $('#v-name').textContent = def.name;
  $('#v-desc').textContent = def.desc;
  vEl.classList.add('is-open');
  vEl.setAttribute('aria-hidden', 'false');
  document.querySelector('.cursor').classList.toggle('is-light', def.ink !== MODELS[0].ink);

  viewer.resize();
  const model = viewer.load(def);
  viewer.start();
  stepInput.max = model.count;
  stepInput.value = model.count;
  explodeInput.value = 0;
  $('#v-step-label').textContent = `${model.count}/${model.count}`;

  vNameSplit = SplitText.create('#v-name', { type: 'chars', mask: 'chars' });
  const name = vNameSplit;
  gsap
    .timeline()
    .fromTo('.viewer__wipe', { clipPath: `circle(0% at ${origin})` }, { clipPath: `circle(150% at ${origin})`, duration: 1, ease: 'expo.inOut' })
    .to('.viewer__canvas', { opacity: 1, duration: 0.4 }, 0.5)
    .from(name.chars, { yPercent: 110, duration: 0.9, stagger: 0.025, ease: 'expo.out' }, 0.6)
    .fromTo(['#v-num', '#v-desc', '.viewer__panel', '.viewer__hint', '.viewer__close'], { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.06, duration: 0.8, ease: 'expo.out' }, 0.7);
}

function closeViewer() {
  if (!viewerOpen) return;
  gsap
    .timeline({
      onComplete: () => {
        viewerOpen = false;
        viewer.stop();
        vEl.classList.remove('is-open');
        vEl.setAttribute('aria-hidden', 'true');
        lenis.start();
      },
    })
    .to(['#v-num', '#v-name', '#v-desc', '.viewer__panel', '.viewer__hint', '.viewer__close'], { y: -20, autoAlpha: 0, duration: 0.3, stagger: 0.03 })
    .to('.viewer__canvas', { opacity: 0, duration: 0.3 }, 0)
    .to('.viewer__wipe', { clipPath: `circle(0% at ${origin})`, duration: 0.8, ease: 'expo.inOut' }, 0.15)
    .set('#v-name', { autoAlpha: 1, y: 0 });
}

$('#v-close').addEventListener('click', closeViewer);
window.addEventListener('keydown', (e) => e.key === 'Escape' && closeViewer());
explodeInput.addEventListener('input', () => {
  viewer.setExplode(+explodeInput.value);
});
stepInput.addEventListener('input', () => {
  const n = +stepInput.value;
  viewer.setStep(n);
  $('#v-step-label').textContent = `${n}/${stepInput.max}`;
});
rotateBtn.addEventListener('click', () => {
  viewer.controls.autoRotate = !viewer.controls.autoRotate;
  rotateBtn.classList.toggle('is-on', viewer.controls.autoRotate);
});
$('#v-rebuild').addEventListener('click', () => {
  explodeInput.value = 0;
  stepInput.value = stepInput.max;
  $('#v-step-label').textContent = `${stepInput.max}/${stepInput.max}`;
  viewer.rebuild();
});

/* ================= CURSOR ================= */
if (!isTouch) {
  const cursor = $('.cursor');
  const dot = $('.cursor__dot');
  const ring = $('.cursor__ring');
  const label = $('.cursor__label');
  const dx = gsap.quickTo(dot, 'x', { duration: 0.1 });
  const dy = gsap.quickTo(dot, 'y', { duration: 0.1 });
  const rx = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3' });
  const ry = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3' });
  const darkZones = '.process,.numbers,.footer,.marquee';
  window.addEventListener('pointermove', (e) => {
    dx(e.clientX);
    dy(e.clientY);
    rx(e.clientX);
    ry(e.clientY);
    const t = e.target instanceof Element ? e.target : null;
    if (!t) return;
    const lbl = t.closest('[data-cursor]');
    cursor.classList.toggle('is-label', !!lbl && !viewerOpen);
    if (lbl) label.textContent = lbl.dataset.cursor;
    cursor.classList.toggle('is-hover', !!t.closest('a,button,input,label'));
    if (!viewerOpen) {
      const inCol = t.closest('.collection') && MODELS[Math.max(current, 0)].ink !== MODELS[0].ink;
      cursor.classList.toggle('is-light', !!t.closest(darkZones) || !!inCol);
    }
  });
}

/* ================= MAGNETIC ================= */
if (!isTouch) {
  $$('[data-magnetic]').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * 0.35);
      yTo((e.clientY - (r.top + r.height / 2)) * 0.35);
    });
    el.addEventListener('pointerleave', () => {
      gsap.to(el, { x: 0, y: 0, duration: 1, ease: 'elastic.out(1, 0.35)', overwrite: true });
    });
  });
}

/* ================= GO ================= */
preload();
window.addEventListener('load', () => ScrollTrigger.refresh());
