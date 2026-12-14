// Oceanest — animations de la page
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// Avancement d'une section « collante » : 0 en haut, 1 quand on la quitte
function stickyProgress(section) {
  const r = section.getBoundingClientRect();
  return clamp(-r.top / Math.max(1, r.height - window.innerHeight));
}

const fly = $('#vol'), flyBg = $('#fly-bg'), flyBgCtx = flyBg.getContext('2d'), phone = $('#phone'), flyBar = $('#fly-bar');

/* ---------- Écran de chargement ---------- */
const loader = $('#loader'), loaderBar = $('#loader-bar');
let loaded = 0;
const toLoad = 3;
function step() {
  loaded++;
  loaderBar.style.width = (loaded / toLoad) * 100 + '%';
  if (loaded >= toLoad) setTimeout(() => loader.classList.add('done'), 250);
}
document.fonts.ready.then(step);
/* Vol FPV : séquence d'images (fiable sur iPhone et Android, contrairement au « seek » vidéo) */
const FRAMES = 144;
const frames = new Array(FRAMES);
const flyVid = $('#fly-vid'), flyCtx = flyVid.getContext('2d');
function loadFrame(i) {
  return new Promise((res) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => { frames[i] = img; res(); };
    img.onerror = res;
    img.src = `assets/frames/f${String(i + 1).padStart(3, '0')}.webp`;
  });
}
// la première image d'abord, puis une sur 8, puis le reste : le vol est utilisable tout de suite
loadFrame(0).then(() => { drawFrame(0); step(); });
(async () => {
  const order = [];
  for (let s = 8; s >= 1; s = s >> 1) for (let i = 0; i < FRAMES; i += s) if (!order.includes(i)) order.push(i);
  for (let k = 0; k < order.length; k += 6) await Promise.all(order.slice(k, k + 6).map(loadFrame));
})();
let shown = -1;
function drawFrame(i) {
  let j = i;
  while (j > 0 && !frames[j]) j--; // image la plus proche déjà chargée
  if (!frames[j] || j === shown) return;
  shown = j;
  flyCtx.drawImage(frames[j], 0, 0, flyVid.width, flyVid.height);
  flyBgCtx.drawImage(frames[j], 0, 0, flyBg.width, flyBg.height);
}
setTimeout(() => loader.classList.add('done'), 4000); // jamais bloquant

/* ---------- Titre lettre par lettre ---------- */
$$('.split').forEach((el) => {
  let i = 0;
  el.innerHTML = el.textContent.split(' ').map((word) => `<span class="ch" aria-hidden="true" style="--i:${i++}">${word}</span>`).join(' ');
});

/* ---------- Héros : le mot OCEANEST découpé dans la photo aérienne ---------- */
const hero = $('#top');
const heroImg = $('#hero-img');
heroImg.complete ? step() : heroImg.addEventListener('load', step, { once: true });
const maskSvg = $('#hero-mask'), maskG = $('#mask-g'), word = $('#mask-word'), maskFill = $('#mask-fill');
const kicker = $('#hero-kicker');
let kickerReady = false;
kicker.addEventListener('animationend', () => { kicker.style.animation = 'none'; kicker.style.opacity = 1; kickerReady = true; }, { once: true });
let oc = { x: 0, y: 0 }, heroP = 0, mx = 0, my = 0, smx = 0, smy = 0;

// Place le mot au centre, sur ~88 % de la largeur, et repère le centre du « O » (le trou par lequel on plonge)
function layoutHero() {
  const W = maskSvg.clientWidth, H = maskSvg.clientHeight;
  maskSvg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  word.setAttribute('font-size', 100);
  const fs = 100 * (W * 0.88) / word.getComputedTextLength();
  const base = H * (W < 700 ? 0.5 : 0.53);
  word.setAttribute('font-size', fs);
  word.setAttribute('x', W / 2);
  word.setAttribute('y', base);
  const o = word.getExtentOfChar(0);
  oc = { x: o.x + o.width / 2, y: base - fs * 0.36 };
  kicker.style.top = (base - fs * 0.78 - 34) + 'px';
  $('#hero-copy').style.top = (base + fs * 0.16 + 28) + 'px';
}
layoutHero();
document.fonts.ready.then(layoutHero);
addEventListener('resize', layoutHero);
if (finePointer && !reduce) addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });

/* ---------- Navigation ---------- */
const nav = $('#nav');

/* ---------- Halo + boutons aimantés ---------- */
if (finePointer && !reduce) {
  const glow = $('.cursor-glow');
  let gx = innerWidth / 2, gy = innerHeight / 2, tx = gx, ty = gy;
  addEventListener('pointermove', (e) => { tx = e.clientX; ty = e.clientY; });
  (function loop() { gx += (tx - gx) * 0.15; gy += (ty - gy) * 0.15; glow.style.transform = `translate(${gx}px,${gy}px)`; requestAnimationFrame(loop); })();

  $$('.magnetic').forEach((b) => {
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px,${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
    });
    b.addEventListener('pointerleave', () => { b.style.transform = ''; });
  });

  /* Cartes inclinables en 3D avec reflet */
  $$('.tilt').forEach((c) => {
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.transform = `perspective(900px) rotateX(${(0.5 - y) * 14}deg) rotateY(${(x - 0.5) * 16}deg) translateY(-6px)`;
      c.style.setProperty('--gx', x * 100 + '%');
      c.style.setProperty('--gy', y * 100 + '%');
    });
    c.addEventListener('pointerleave', () => { c.style.transform = ''; });
  });
}

/* ---------- Apparitions au défilement + compteurs ---------- */
const io = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (!en.isIntersecting) return;
    en.target.classList.add('in');
    $$('[data-count]', en.target).forEach(countUp);
    io.unobserve(en.target);
  });
}, { threshold: 0.18 });
$$('.reveal').forEach((el) => io.observe(el));

function countUp(el) {
  const end = +el.dataset.count, suf = el.dataset.suffix || '';
  if (reduce || end === 0) { el.textContent = end + suf; return; }
  const t0 = performance.now();
  (function tick(now) {
    const k = clamp((now - t0) / 1400);
    el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))) + suf;
    if (k < 1) requestAnimationFrame(tick);
  })(t0);
}

/* ---------- Démos : lecture auto quand visibles ---------- */
const vio = new IntersectionObserver((entries) => {
  entries.forEach((en) => { en.isIntersecting ? en.target.play().catch(() => {}) : en.target.pause(); });
}, { threshold: 0.5 });
$$('.demo video').forEach((v) => vio.observe(v));

/* ---------- Boucle principale liée au défilement ---------- */
const heroCopy = $('#hero-copy'), heroOutro = $('#hero-outro'), hint = $('#scroll-hint');

const steps = $$('#fly-steps li');
let flyP = 0, lastStep = 0;

function update() {
  nav.classList.toggle('scrolled', scrollY > 40);

  // Acte 1 : héros 3D
  const hp = stickyProgress(hero);
  // 1) on plonge à travers le « O » : le mot grossit jusqu'à révéler toute la photo
  heroP += (hp - heroP) * 0.1;
  const z = clamp(heroP / 0.5), ez = z * z * z;
  const sc = Math.pow(140, ez);
  maskG.setAttribute('transform', `translate(${oc.x} ${oc.y}) scale(${sc}) translate(${-oc.x} ${-oc.y})`);
  maskFill.style.opacity = 1 - clamp((z - 0.85) / 0.15);
  // 2) la photo dérive doucement, suit la souris, puis zoome vers la maison et s'assombrit
  smx += (mx - smx) * 0.05; smy += (my - smy) * 0.05;
  const t = performance.now() / 1000;
  heroImg.style.transform = `translate(${-smx * 20 + Math.sin(t / 7) * 8}px,${-smy * 14 + Math.cos(t / 9) * 6}px) scale(${1.12 - ez * 0.1 + clamp((heroP - 0.5) / 0.5) * 0.6})`;
  heroImg.style.filter = `brightness(${1 - clamp((heroP - 0.62) / 0.35) * 0.7})`;
  if (kickerReady) kicker.style.opacity = 1 - clamp(hp * 8);
  heroCopy.style.opacity = 1 - clamp(hp * 7);
  heroCopy.style.transform = `translate(-50%,${-hp * 120}px)`;
  hint.style.opacity = 1 - clamp(hp * 6);
  const o = clamp((hp - 0.72) / 0.18) * (1 - clamp((hp - 0.94) / 0.06));
  heroOutro.style.opacity = o;
  heroOutro.style.transform = `scale(${0.9 + o * 0.1})`;

  // Acte 2 : la vidéo avance avec le défilement
  const target = stickyProgress(fly);
  flyP += (target - flyP) * 0.12;
  drawFrame(Math.round(flyP * (FRAMES - 1)));
  const q = clamp(flyP * 2.5);
  phone.style.transform = `rotateY(${-26 + 26 * q + Math.sin(flyP * 6) * 3}deg) rotateX(${10 - 10 * q}deg) translateZ(${q * 40}px)`;
  phone.style.setProperty('--shine', (100 - flyP * 160) + '%');
  flyBar.style.width = flyP * 100 + '%';
  const s = Math.min(steps.length - 1, Math.floor(flyP * steps.length));
  if (s !== lastStep) { steps[lastStep].classList.remove('is-on'); steps[s].classList.add('is-on'); lastStep = s; }


  requestAnimationFrame(update);
}
if (!reduce) requestAnimationFrame(update);
else { nav.classList.add('scrolled'); $$('.reveal').forEach((el) => el.classList.add('in')); }

/* ---------- Formulaire (Formspree) ---------- */
const form = $('#demo-form');
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const btn = $('button', form);
  if (form.action.includes('VOTRE_ID')) { btn.textContent = 'Formulaire bientôt actif — écrivez à contact@oceanest.fr'; return; }
  btn.textContent = 'Envoi…';
  fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
    .then((r) => { btn.textContent = r.ok ? 'Merci ! Je reviens vers vous sous 24 h' : 'Oups, réessayez ou écrivez à contact@oceanest.fr'; if (r.ok) form.reset(); })
    .catch(() => { btn.textContent = 'Oups, réessayez ou écrivez à contact@oceanest.fr'; });
});

/* ---------- Tarifs : mensuel / annuel ---------- */
$$('[data-billing]').forEach((b) => b.addEventListener('click', () => {
  const annual = b.dataset.billing === 'a';
  $$('[data-billing]').forEach((x) => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', on); });
  $$('[data-price-m],[data-note-m]').forEach((el) => { el.hidden = annual; });
  $$('[data-price-a],[data-note-a]').forEach((el) => { el.hidden = !annual; });
}));
