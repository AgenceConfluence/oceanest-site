// Oceanest — vol FPV au défilement
(function () {
  var $ = function (n) { return document.querySelector('[data-ref="' + n + '"]'); };
  var hero = $('hero'), vid = $('vid'), bg = $('bg'), phone = $('phone'), copy = $('copy'), bar = $('bar');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var p = 0;
  function tick() {
    var r = hero.getBoundingClientRect();
    var stick = hero.firstElementChild.offsetHeight;
    var t = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - stick)));
    p += (t - p) * 0.12;
    if (vid.duration) {
      var ct = p * (vid.duration - 0.1);
      if (Math.abs(vid.currentTime - ct) > 0.03) { vid.currentTime = ct; if (bg.duration) bg.currentTime = ct; }
    }
    var q = Math.min(1, p * 3);
    phone.style.transform = 'rotateY(' + (-22 + 22 * q) + 'deg) rotateX(' + (8 - 8 * q) + 'deg) scale(' + (0.9 + 0.15 * p) + ')';
    copy.style.opacity = String(1 - Math.min(1, p * 2.2));
    copy.style.transform = 'translateY(' + (-60 * p) + 'px)';
    bar.style.width = (p * 100) + '%';
    requestAnimationFrame(tick);
  }
  if (reduce) { vid.setAttribute('controls', ''); } else { requestAnimationFrame(tick); }

  // Formulaire : envoi Formspree sans quitter la page
  var form = document.getElementById('demo-form');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var btn = form.querySelector('button');
    if (form.action.indexOf('VOTRE_ID') !== -1) { btn.textContent = 'Formulaire bientôt actif — écrivez à contact@oceanest.fr'; return; }
    btn.textContent = 'Envoi…';
    fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
      .then(function (r) { btn.textContent = r.ok ? 'Merci ! Je reviens vers vous sous 24 h' : 'Oups, réessayez ou écrivez à contact@oceanest.fr'; if (r.ok) form.reset(); })
      .catch(function () { btn.textContent = 'Oups, réessayez ou écrivez à contact@oceanest.fr'; });
  });
})();
