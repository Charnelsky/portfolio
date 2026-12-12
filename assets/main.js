(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* gentle fade-in on scroll */
  var els = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.08 });
    els.forEach(function (e) { io.observe(e); });
  } else {
    els.forEach(function (e) { e.classList.add('in'); });
  }

  /* automated lighting: sections are zones with their own dim level.
     lit = the zone you are in, mid = visible nearby, dim = out of view */
  var zones = document.querySelectorAll('.hero,.section,.project,.page-head');
  function randomSide(z) {
    z.style.setProperty('--side', Math.random() < 0.5 ? '-1' : '1');
  }
  zones.forEach(function (z) {
    z.classList.add('zone');
    randomSide(z);
    z.setAttribute('data-light', 'dim');
  });
  root.classList.add('zones-ready');

  if (reduce || !('IntersectionObserver' in window)) {
    zones.forEach(function (z) { z.setAttribute('data-light', 'mid'); });
    root.classList.add('lights-on');
    return;
  }

  /* the lights come on by themselves shortly after the page opens */
  setTimeout(function () { root.classList.add('lights-on'); }, 400);

  var visible = new Set();
  var center = new Set();
  function apply(z) {
    var next = center.has(z) ? 'lit' : (visible.has(z) ? 'mid' : 'dim');
    if (z.getAttribute('data-light') === next) return;
    /* when a zone goes dark, its light parks on a random side, left or right,
       and slides back in from that side the next time the zone lights up */
    if (next === 'dim') randomSide(z);
    z.setAttribute('data-light', next);
  }
  var visObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) visible.add(e.target); else visible.delete(e.target);
      apply(e.target);
    });
  }, { threshold: 0 });
  var midObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) center.add(e.target); else center.delete(e.target);
      apply(e.target);
    });
  }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
  zones.forEach(function (z) { visObs.observe(z); midObs.observe(z); });
})();

/* image viewer: tap any project image to open it large; tap again to zoom */
(function () {
  var SEL = '.gallery a, .media img, .intro img';
  var lb, stage, img, btnClose, btnPrev, btnNext;
  var group = [], idx = 0, lastFocus = null, startX = null;

  function build() {
    lb = document.createElement('div');
    lb.className = 'lb';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', 'Image viewer');
    lb.innerHTML =
      '<button class="lb-btn lb-close" aria-label="Close image">&times;</button>' +
      '<button class="lb-btn lb-prev" aria-label="Previous image">&#8249;</button>' +
      '<button class="lb-btn lb-next" aria-label="Next image">&#8250;</button>' +
      '<img alt="">';
    document.body.appendChild(lb);
    img = lb.querySelector('img');
    btnClose = lb.querySelector('.lb-close');
    btnPrev = lb.querySelector('.lb-prev');
    btnNext = lb.querySelector('.lb-next');

    btnClose.addEventListener('click', close);
    btnPrev.addEventListener('click', function (e) { e.stopPropagation(); step(-1); });
    btnNext.addEventListener('click', function (e) { e.stopPropagation(); step(1); });
    img.addEventListener('click', function (e) { e.stopPropagation(); img.classList.toggle('full'); });
    lb.addEventListener('click', close);
    lb.addEventListener('touchstart', function (e) { startX = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (startX === null || img.classList.contains('full')) return;
      var dx = e.changedTouches[0].clientX - startX;
      startX = null;
      if (Math.abs(dx) > 60) step(dx < 0 ? 1 : -1);
    }, { passive: true });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
    });
  }

  function show() {
    var src = group[idx];
    img.classList.remove('full');
    img.src = src.currentSrc || src.src;
    img.alt = src.alt || '';
    var multi = group.length > 1;
    btnPrev.style.display = multi ? '' : 'none';
    btnNext.style.display = multi ? '' : 'none';
    lb.scrollTop = 0;
    lb.scrollLeft = 0;
  }

  function open(list, i) {
    if (!lb) build();
    group = list;
    idx = i;
    lastFocus = document.activeElement;
    show();
    lb.classList.add('open');
    document.documentElement.classList.add('lb-lock');
    btnClose.focus();
  }

  function step(d) {
    idx = (idx + d + group.length) % group.length;
    show();
  }

  function close() {
    lb.classList.remove('open');
    document.documentElement.classList.remove('lb-lock');
    img.removeAttribute('src');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest(SEL);
    if (!t) return;
    var el = t.tagName === 'IMG' ? t : t.querySelector('img');
    if (!el) return;
    e.preventDefault();
    var gal = t.closest('.gallery');
    var list = gal ? Array.prototype.slice.call(gal.querySelectorAll('a img')) : [el];
    open(list, Math.max(0, list.indexOf(el)));
  });
})();

/* contact: copy the email address */
(function () {
  var btn = document.querySelector('.copy-btn');
  if (!btn) return;
  var status = document.querySelector('.copy-status');
  var text = btn.getAttribute('data-copy');

  function done(msg) {
    if (status) status.textContent = msg;
    setTimeout(function () { if (status) status.textContent = ''; }, 2200);
  }

  function legacyCopy() {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    if (ok) { done('Copied'); return; }
    var link = document.querySelector('.btn-main');
    if (link && window.getSelection) {
      var range = document.createRange();
      range.selectNodeContents(link);
      var sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    }
    done('Press Ctrl+C');
  }

  btn.addEventListener('click', function () {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done('Copied'); }, legacyCopy);
    } else {
      legacyCopy();
    }
  });
})();
