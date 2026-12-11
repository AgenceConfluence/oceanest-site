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
const flyVid = $('#fly-vid');
flyVid.readyState >= 2 ? step() : flyVid.addEventListener('loadeddata', step, { once: true });
setTimeout(() => loader.classList.add('done'), 4000); // jamais bloquant

/* ---------- Titre lettre par lettre ---------- */
$$('.split').forEach((el) => {
  let i = 0;
  el.innerHTML = el.textContent.split(' ').map((word) =>
    '<span class="w" aria-hidden="true">' + [...word].map((c) => `<span class="ch" style="--i:${i++}">${c}</span>`).join('') + '</span>'
  ).join(' ');
});

/* ---------- Scène 3D ---------- */
const hero = $('#top');
let scene = null;
if (!reduce) {
  import('./scene.js')
    .then((m) => { scene = m.createScene($('#scene')); step(); })
    .catch(() => { $('#scene').style.background = 'linear-gradient(#012243,#0a2c52 60%,#f4a65c)'; step(); });
} else { step(); }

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
const fly = $('#vol'), flyBg = $('#fly-bg'), phone = $('#phone'), flyBar = $('#fly-bar');
const steps = $$('#fly-steps li');
const coastImg = $('#coast-img'), coast = $('.coast');
let flyP = 0, lastStep = 0;

function update() {
  nav.classList.toggle('scrolled', scrollY > 40);

  // Acte 1 : héros 3D
  const hp = stickyProgress(hero);
  const heroVisible = hero.getBoundingClientRect().bottom > 0;
  if (scene) { scene.setProgress(hp); scene.setRunning(heroVisible); }
  heroCopy.style.opacity = 1 - clamp(hp * 3);
  heroCopy.style.transform = `translateY(${-hp * 160}px)`;
  hint.style.opacity = 1 - clamp(hp * 6);
  const o = clamp((hp - 0.72) / 0.18) * (1 - clamp((hp - 0.94) / 0.06));
  heroOutro.style.opacity = o;
  heroOutro.style.transform = `scale(${0.9 + o * 0.1})`;

  // Acte 2 : la vidéo avance avec le défilement
  const target = stickyProgress(fly);
  flyP += (target - flyP) * 0.12;
  if (flyVid.duration) {
    const ct = flyP * (flyVid.duration - 0.1);
    if (Math.abs(flyVid.currentTime - ct) > 0.03) {
      flyVid.currentTime = ct;
      if (flyBg.readyState >= 1) flyBg.currentTime = ct;
    }
  }
  const q = clamp(flyP * 2.5);
  phone.style.transform = `rotateY(${-26 + 26 * q + Math.sin(flyP * 6) * 3}deg) rotateX(${10 - 10 * q}deg) translateZ(${q * 40}px)`;
  phone.style.setProperty('--shine', (100 - flyP * 160) + '%');
  flyBar.style.width = flyP * 100 + '%';
  const s = Math.min(steps.length - 1, Math.floor(flyP * steps.length));
  if (s !== lastStep) { steps[lastStep].classList.remove('is-on'); steps[s].classList.add('is-on'); lastStep = s; }

  // Parallaxe de la côte
  const cr = coast.getBoundingClientRect();
  if (cr.bottom > 0 && cr.top < innerHeight) {
    const k = (cr.top + cr.height / 2 - innerHeight / 2) / innerHeight;
    coastImg.style.transform = `translateY(${k * -18}%) scale(1.08)`;
  }

  requestAnimationFrame(update);
}
if (!reduce) requestAnimationFrame(update);
else { flyVid.controls = true; nav.classList.add('scrolled'); $$('.reveal').forEach((el) => el.classList.add('in')); }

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
