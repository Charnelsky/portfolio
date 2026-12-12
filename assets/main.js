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
