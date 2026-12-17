(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* --- menu mobilne --- */
  var header = document.querySelector('.site-header');
  var btn = document.querySelector('.menu-btn');
  var nav = document.getElementById('nav');
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (header) header.classList.toggle('menu-open', open);
    });
  }

  /* --- potwierdzenia w panelu --- */
  $('form[data-confirm]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      if (!window.confirm(f.getAttribute('data-confirm'))) e.preventDefault();
    });
  });

  /* --- nagłówek kurczy się po przewinięciu --- */
  if (header) {
    var onScroll = function () { header.classList.toggle('scrolled', window.scrollY > 24); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  var hasIO = 'IntersectionObserver' in window;

  /* --- count-up --- */
  function countUp(el) {
    var target = parseInt(el.getAttribute('data-count'), 10);
    var suffix = el.getAttribute('data-suffix') || '';
    if (isNaN(target) || reduce) { el.textContent = target + suffix; return; }
    var steps = 40, i = 0;
    (function tick() {
      i++;
      var eased = 1 - Math.pow(1 - i / steps, 3);
      el.textContent = Math.round(target * eased) + suffix;
      if (i < steps) setTimeout(tick, 40);
    })();
  }
  if (hasIO) {
    var counters = $('[data-count]');
    counters.forEach(function (el) { el.textContent = '0' + (el.getAttribute('data-suffix') || ''); });
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { countUp(e.target); cio.unobserve(e.target); } });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { cio.observe(el); });
  }

  /* --- wjazd sekcji przy scrollu (fade + translateY), karty kolejno co 120 ms --- */
  if (hasIO && !reduce) {
    var targets = [];
    $('main section:not(.hero):not(.page-hero):not(.proof):not(.showcase) > .wrap > *, .showcase-over .wrap > *').forEach(function (el) {
      if (el.classList.contains('grid') || el.classList.contains('thumbs') || el.classList.contains('gallery') || el.classList.contains('proof-row')) {
        $(':scope > *', el).forEach(function (c, i) { targets.push([c, i * 120]); });
      } else { targets.push([el, 0]); }
    });
    $('.proof-row .stat').forEach(function (c, i) { targets.push([c, i * 120]); });
    targets.forEach(function (t) { t[0].classList.add('reveal'); });
    var rio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var item = targets.filter(function (t) { return t[0] === e.target; })[0];
        var delay = item ? item[1] : 0;
        e.target.style.transitionDelay = delay + 'ms';
        e.target.classList.add('in');
        rio.unobserve(e.target);
        // po animacji zdejmujemy klasy, żeby hover nie miał opóźnienia
        setTimeout(function () { e.target.classList.remove('reveal', 'in'); e.target.style.transitionDelay = ''; }, delay + 1000);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    targets.forEach(function (t) { rio.observe(t[0]); });
  }

  /* --- podświetlanie aktywnej sekcji w menu (strona główna) --- */
  if (hasIO && document.body.classList.contains('home')) {
    var links = {};
    $('.nav a').forEach(function (a) { links[a.getAttribute('href')] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var a = links[e.target.getAttribute('data-nav')];
        if (!a) return;
        if (e.isIntersecting) {
          $('.nav a.spy').forEach(function (x) { x.classList.remove('spy'); });
          a.classList.add('spy');
        } else { a.classList.remove('spy'); }
      });
    }, { rootMargin: '-45% 0px -45% 0px' });
    $('[data-nav]').forEach(function (s) { spy.observe(s); });
  }

  /* --- karuzela --- */
  $('[data-carousel]').forEach(function (c) {
    var track = c.querySelector('.track');
    var step = function () { var s = track.querySelector('.slide'); return s ? s.offsetWidth + 18 : 300; };
    var prev = c.querySelector('.prev'), next = c.querySelector('.next');
    if (prev) prev.addEventListener('click', function () { track.scrollBy({ left: -step(), behavior: 'smooth' }); });
    if (next) next.addEventListener('click', function () {
      var atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
      track.scrollTo({ left: atEnd ? 0 : track.scrollLeft + step(), behavior: 'smooth' });
    });
  });

  /* --- paralaksa w hero (tylko desktop z myszą, bez reduced-motion) --- */
  (function () {
    var hero = document.querySelector('.hero-photo');
    if (!hero || reduce || !window.matchMedia) return;
    var desktop = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 901px)');
    var layers = $('[data-depth]', hero).map(function (el) { return { el: el, depth: parseFloat(el.getAttribute('data-depth')) || 0 }; });
    if (!layers.length) return;
    var MAX = 16;                      // maks. przesunięcie w px (dla depth = 1)
    var tx = 0, ty = 0, cx = 0, cy = 0, raf = null;
    function render() {
      cx += (tx - cx) * 0.08;          // wygładzanie
      cy += (ty - cy) * 0.08;
      layers.forEach(function (l) {
        l.el.style.transform = 'translate3d(' + (-cx * MAX * l.depth).toFixed(2) + 'px,' + (-cy * MAX * l.depth).toFixed(2) + 'px,0)';
      });
      raf = (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) ? requestAnimationFrame(render) : null;
    }
    function kick() { if (!raf) raf = requestAnimationFrame(render); }
    function reset() { layers.forEach(function (l) { l.el.style.transform = ''; }); tx = ty = cx = cy = 0; }
    // nasłuch na oknie: stały nagłówek leży nad hero i przechwytywałby zdarzenia
    window.addEventListener('mousemove', function (e) {
      if (!desktop.matches) return;
      var r = hero.getBoundingClientRect();
      if (r.bottom <= 0 || r.top >= window.innerHeight) { tx = 0; ty = 0; kick(); return; } // hero poza ekranem
      tx = (e.clientX / window.innerWidth - 0.5) * 2;    // -1 .. 1
      ty = (e.clientY / window.innerHeight - 0.5) * 2;
      kick();
    }, { passive: true });
    document.documentElement.addEventListener('mouseleave', function () { tx = 0; ty = 0; kick(); });
    var onChange = function () { if (!desktop.matches) reset(); };
    if (desktop.addEventListener) desktop.addEventListener('change', onChange);
  })();

  /* --- formularz zapytania: wstępne wypełnienie z kalkulatora (?kategoria, wymiary, kolor, konfiguracja) --- */
  (function () {
    var form = document.querySelector('form[action$="/zapytanie"]');
    if (!form || !window.URLSearchParams) return;
    var q = new URLSearchParams(window.location.search);
    function fill(name, val, max) {
      var f = form.elements[name];
      if (f && val && !f.value) f.value = val.slice(0, max);
    }
    fill('category', q.get('kategoria'), 20);
    fill('dimensions', q.get('wymiary'), 120);
    fill('color', q.get('kolor'), 120);
    fill('message', q.get('konfiguracja'), 3000);
  })();

  /* --- lightbox --- */
  var lb = null, group = [], idx = 0;
  function build() {
    lb = document.createElement('div');
    lb.className = 'lb';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', 'Powiększone zdjęcie');
    lb.innerHTML = '<button class="x" type="button" aria-label="Zamknij">×</button><button class="p" type="button" aria-label="Poprzednie">‹</button><img alt=""><button class="n" type="button" aria-label="Następne">›</button><div class="c"></div>';
    document.body.appendChild(lb);
    lb.addEventListener('click', function (e) {
      if (e.target === lb || e.target.classList.contains('x')) close();
      else if (e.target.classList.contains('p')) go(-1);
      else if (e.target.classList.contains('n')) go(1);
    });
  }
  function show() {
    var img = group[idx];
    lb.querySelector('img').src = img.currentSrc || img.src;
    lb.querySelector('img').alt = img.alt;
    lb.querySelector('.c').textContent = (idx + 1) + ' / ' + group.length + (img.alt ? ' · ' + img.alt : '');
    var multi = group.length > 1;
    lb.querySelector('.p').style.display = multi ? '' : 'none';
    lb.querySelector('.n').style.display = multi ? '' : 'none';
  }
  function open(img) {
    if (!lb) build();
    var root = img.closest('[data-group], .gallery') || img.parentNode;
    group = $('img[data-lb]', root);
    if (!group.length) group = [img];
    idx = Math.max(0, group.indexOf(img));
    show();
    lb.classList.add('open');
    document.body.style.overflow = 'hidden';
    lb.querySelector('.x').focus();
  }
  function close() { lb.classList.remove('open'); document.body.style.overflow = ''; }
  function go(d) { idx = (idx + d + group.length) % group.length; show(); }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('img[data-lb]');
    if (t) { e.preventDefault(); open(t); }
  });
  document.addEventListener('keydown', function (e) {
    if (!lb || !lb.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') go(-1);
    else if (e.key === 'ArrowRight') go(1);
  });
})();
