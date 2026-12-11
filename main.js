/* Longview — GSAP + ScrollTrigger + SplitText + Lenis. Every motion grows from the centre outward. */
(function () {
  gsap.registerPlugin(ScrollTrigger, SplitText);
  ScrollTrigger.config({ ignoreMobileResize: true });

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- Lenis smooth scroll, driven by the GSAP ticker ---------- */
  var lenis = null;
  if (!reduce) {
    lenis = new Lenis({ duration: 1.15, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); } });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      var target = id === '#top' ? document.body : $(id);
      if (!target) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(id === '#top' ? 0 : target, { offset: -70, duration: 1.6 });
      else target.scrollIntoView({ behavior: 'smooth' });
    });
  });

  if (reduce) {
    $$('.preloader').forEach(function (p) { p.style.display = 'none'; });
    $$('.chips path,.tick circle,.tick path').forEach(function (p) { p.style.strokeDashoffset = 0; });
    $$('[data-count]').forEach(function (el) { el.textContent = el.getAttribute('data-count'); });
    wireForm(true);
    return;
  }

  function start() {
    var heroSplit = SplitText.create('.h-hero', { type: 'lines,chars', mask: 'lines' });

    /* ---------- 1. Preloader: count up, then a hole opens from the centre ---------- */
    var counter = { v: 0 };
    var cnt = $('.pre-count');
    gsap.set('.nav', { yPercent: -120 });
    gsap.set(['.lead', '.pill', '.facts li'], { autoAlpha: 0 });
    gsap.set('.hero-frame', { autoAlpha: 0 });
    gsap.set(heroSplit.chars, { yPercent: 115 });

    var master = gsap.timeline({ defaults: { ease: 'power3.out' } });
    master
      .fromTo('.pre-logo', { clipPath: 'inset(50% 50% 50% 50%)', scale: .7 }, { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 1.3, ease: 'expo.out' })
      .to(counter, { v: 100, duration: 1.7, ease: 'power2.inOut', onUpdate: function () { cnt.textContent = Math.round(counter.v); } }, 0)
      .to('.pre-inner', { scale: .86, autoAlpha: 0, duration: .5, ease: 'power2.in' }, '>-0.05')
      .to('.preloader', { '--r': '130vmax', duration: 1.5, ease: 'power3.inOut' }, '>-0.25')
      .set('.preloader', { display: 'none' })
      /* ---------- 2. Hero entrance ---------- */
      .addLabel('hero', '-=1.0')
      .to('.nav', { yPercent: 0, duration: 1, ease: 'expo.out' }, 'hero')
      .from('.logo img', { scale: 0, rotation: -40, duration: 1.1, ease: 'back.out(1.8)' }, 'hero+=0.3')
      .to('.hero-frame', { autoAlpha: 1, duration: .2 }, 'hero')
      .fromTo('.hero-img', { clipPath: 'circle(0% at 50% 50%)', scale: 1.35 }, { clipPath: 'circle(75% at 50% 50%)', scale: 1, duration: 2, ease: 'expo.out' }, 'hero')
      .to(heroSplit.chars, { yPercent: 0, duration: 1.1, ease: 'expo.out', stagger: { each: .028, from: 'center' } }, 'hero+=0.15')
      .fromTo('.lead', { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1 }, 'hero+=0.6')
      .fromTo('.pill', { scale: .85, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 1, ease: 'back.out(1.6)' }, 'hero+=0.75')
      .fromTo('.facts li', { y: 16, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .8, stagger: .1 }, 'hero+=0.95')
      .add(function () { if (lenis) lenis.start(); ScrollTrigger.refresh(); }, 'hero+=0.4');

    initScroll();
    initInteractions();
    wireForm(false);
  }

  /* ---------- Scroll animations ---------- */
  function initScroll() {
    /* 3. Scroll progress bar */
    gsap.to('.progress', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: .3 } });

    /* 4. Ember glow drifts across the page */
    gsap.to('.glow', { x: '-45vw', y: '120vh', scale: 1.5, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 1.5 } });

    /* 5. Nav: solid after the hero, hides on scroll down, returns on scroll up */
    var nav = $('.nav');
    ScrollTrigger.create({
      start: 0, end: 'max',
      onUpdate: function (self) {
        nav.classList.toggle('solid', self.scroll() > 60);
        if (self.scroll() < 160) { gsap.to(nav, { yPercent: 0, duration: .5, overwrite: 'auto' }); return; }
        gsap.to(nav, { yPercent: self.direction === 1 ? -120 : 0, duration: .5, ease: 'power3.out', overwrite: 'auto' });
      }
    });

    /* 6. Hero image parallax */
    gsap.to('.hero-img', { yPercent: -10, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

    /* 7. Marquee reacts to scroll speed and direction */
    var loop = gsap.to('.marquee-track', { xPercent: -50, ease: 'none', duration: 28, repeat: -1 });
    ScrollTrigger.create({
      onUpdate: function (self) {
        var boost = 1 + Math.min(Math.abs(self.getVelocity()) / 250, 8);
        gsap.to(loop, { timeScale: self.direction * boost, duration: .2, overwrite: true });
        gsap.to(loop, { timeScale: self.direction, duration: 1.2, delay: .2, overwrite: 'auto' });
      }
    });

    /* 8. Eyebrow lines draw outward from the middle */
    $$('.eyebrow i').forEach(function (line) {
      gsap.from(line, { scaleX: 0, transformOrigin: '50% 50%', duration: 1, ease: 'expo.out', scrollTrigger: { trigger: line, start: 'top 90%', once: true } });
    });

    /* 9. Headlines: words rise from the centre out, re-split on resize */
    $$('[data-split]').forEach(function (el) {
      SplitText.create(el, {
        type: 'lines,words', mask: 'lines', autoSplit: true,
        onSplit: function (self) {
          return gsap.from(self.words, {
            yPercent: 115, duration: 1.1, ease: 'expo.out', stagger: { each: .07, from: 'center' },
            scrollTrigger: { trigger: el, start: 'top 88%', once: true }
          });
        }
      });
    });

    /* 10. Statement: words light up as you scroll */
    var fill = SplitText.create('[data-fill]', { type: 'words' });
    gsap.fromTo(fill.words, { opacity: .14 }, { opacity: 1, ease: 'none', stagger: .12, scrollTrigger: { trigger: '[data-fill]', start: 'top 82%', end: 'bottom 55%', scrub: true } });

    /* 11. Stats: cards pop from the centre, numbers count up */
    gsap.from('.stats li', { scale: .8, autoAlpha: 0, duration: 1, ease: 'back.out(1.5)', stagger: { each: .12, from: 'center' }, scrollTrigger: { trigger: '.stats', start: 'top 85%', once: true } });
    $$('[data-count]').forEach(function (el) {
      var target = +el.getAttribute('data-count'), o = { v: 0 };
      ScrollTrigger.create({
        trigger: el, start: 'top 90%', once: true,
        onEnter: function () { gsap.to(o, { v: target, duration: 1.8, ease: 'power2.out', snap: { v: 1 }, onUpdate: function () { el.textContent = o.v; } }); }
      });
    });

    /* 12. Pinned section: the photo opens from a small centred frame to full screen */
    var ex = gsap.timeline({ scrollTrigger: { trigger: '.expand', start: 'top top', end: '+=140%', pin: true, scrub: 1 } });
    ex.to('.expand-media', { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'power2.inOut', duration: 1 }, 0)
      .fromTo('.expand-media img', { scale: 1.5 }, { scale: 1, ease: 'none', duration: 1.4 }, 0)
      .fromTo('.big', { scale: .55, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, ease: 'power3.out', duration: .8 }, .45)
      .fromTo('.expand-copy p', { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .5 }, .95);

    /* 13. Suite cards: stagger outward from the middle card, photos drift inside */
    gsap.from('.suites .card', { scale: .78, autoAlpha: 0, y: 60, duration: 1.1, ease: 'expo.out', stagger: { each: .14, from: 'center' }, scrollTrigger: { trigger: '.suites .cards', start: 'top 82%', once: true } });

    /* 14. Amenity chips: pop from the centre, check marks draw themselves */
    var chips = $$('.chips li');
    gsap.from(chips, { scale: .6, autoAlpha: 0, duration: .8, ease: 'back.out(1.8)', stagger: { each: .06, from: 'center', grid: 'auto' }, scrollTrigger: { trigger: '.chips', start: 'top 88%', once: true } });
    gsap.from('.chips path', { strokeDashoffset: 1, duration: .7, ease: 'power2.out', stagger: { each: .06, from: 'center', grid: 'auto' }, delay: .35, scrollTrigger: { trigger: '.chips', start: 'top 88%', once: true } });

    /* 15. Paragraphs and buttons rise and soften in */
    gsap.utils.toArray('[data-rise]').forEach(function (el) {
      gsap.from(el, { y: 36, autoAlpha: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });

    /* 16. Photos unveil from their centre and drift at different speeds */
    gsap.utils.toArray('[data-parallax]').forEach(function (box, i) {
      gsap.from(box, { clipPath: 'inset(50% 50% 50% 50% round 24px)', duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: box, start: 'top 88%', once: true } });
      gsap.fromTo($('img', box), { yPercent: i % 2 ? -8 : 0 }, { yPercent: i % 2 ? 0 : -14, ease: 'none', scrollTrigger: { trigger: box, start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    /* 17. Meetings: horizontal scroll while pinned, desktop only */
    var mm = gsap.matchMedia();
    mm.add('(min-width: 900px)', function () {
      var track = $('.m-track'), section = $('.meetings');
      var dist = function () { return Math.max(0, track.scrollWidth - window.innerWidth + 64); };
      var h = gsap.to(track, { x: function () { return -dist(); }, ease: 'none', scrollTrigger: { trigger: section, start: 'top top', end: function () { return '+=' + dist(); }, pin: true, scrub: 1, invalidateOnRefresh: true } });
      gsap.to('.m-progress span', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: section, start: 'top top', end: function () { return '+=' + dist(); }, scrub: true } });
      $$('.m-panel').forEach(function (p) {
        gsap.fromTo($('img', p), { scale: 1.3 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: p, containerAnimation: h, start: 'left 95%', end: 'left 35%', scrub: true } });
        gsap.fromTo($('.m-img', p), { clipPath: 'inset(18% 18% 18% 18% round 28px)' }, { clipPath: 'inset(0% 0% 0% 0% round 28px)', ease: 'none', scrollTrigger: { trigger: p, containerAnimation: h, start: 'left 98%', end: 'left 55%', scrub: true } });
      });
    });
    mm.add('(max-width: 899px)', function () {
      gsap.from('.m-panel', { scale: .85, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: .12, scrollTrigger: { trigger: '.m-track', start: 'top 85%', once: true } });
    });

    /* 18. Leisure cards tip up in 3D */
    gsap.from('.big-card', { rotationX: -18, y: 80, autoAlpha: 0, transformPerspective: 900, transformOrigin: '50% 100%', duration: 1.3, ease: 'expo.out', stagger: .18, scrollTrigger: { trigger: '.duo', start: 'top 82%', once: true } });

    /* 19. Enquiry form: fields cascade in */
    gsap.from('.enq > *', { y: 30, autoAlpha: 0, duration: .9, ease: 'power3.out', stagger: .08, scrollTrigger: { trigger: '.form-card', start: 'top 80%', once: true } });
    gsap.from('.contact-card', { scale: .9, autoAlpha: 0, duration: 1, ease: 'back.out(1.4)', scrollTrigger: { trigger: '.contact-card', start: 'top 90%', once: true } });

    /* 20. Footer logo opens from its centre as it scrolls into view */
    gsap.fromTo('.foot-logo img', { clipPath: 'inset(50% 50% 50% 50%)', scale: .8 }, { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top 95%', end: 'top 45%', scrub: true } });

    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  }

  /* ---------- Pointer interactions ---------- */
  function initInteractions() {
    if (!finePointer) return;

    /* 21. Custom cursor with a label that grows over photos */
    var cur = $('.cursor'), dot = $('.cursor span');
    var cx = gsap.quickTo(cur, 'x', { duration: .45, ease: 'power3' });
    var cy = gsap.quickTo(cur, 'y', { duration: .45, ease: 'power3' });
    window.addEventListener('mousemove', function (e) { cx(e.clientX); cy(e.clientY); });
    $$('[data-cursor]').forEach(function (el) {
      el.addEventListener('mouseenter', function () { dot.textContent = el.getAttribute('data-cursor'); gsap.to(dot, { width: 78, height: 78, margin: '-39px 0 0 -39px', duration: .5, ease: 'expo.out' }); });
      el.addEventListener('mouseleave', function () { dot.textContent = ''; gsap.to(dot, { width: 14, height: 14, margin: '-7px 0 0 -7px', duration: .5, ease: 'expo.out' }); });
    });
    $$('a,button,input,select,textarea').forEach(function (el) {
      el.addEventListener('mouseenter', function () { gsap.to(dot, { scale: .5, duration: .3 }); });
      el.addEventListener('mouseleave', function () { gsap.to(dot, { scale: 1, duration: .3 }); });
    });

    /* 22. Magnetic buttons */
    $$('.mag').forEach(function (b) {
      var qx = gsap.quickTo(b, 'x', { duration: .7, ease: 'elastic.out(1, .45)' });
      var qy = gsap.quickTo(b, 'y', { duration: .7, ease: 'elastic.out(1, .45)' });
      b.addEventListener('mousemove', function (e) {
        var r = b.getBoundingClientRect();
        qx((e.clientX - (r.left + r.width / 2)) * .35);
        qy((e.clientY - (r.top + r.height / 2)) * .35);
      });
      b.addEventListener('mouseleave', function () { qx(0); qy(0); });
    });

    /* 23. 3D tilt on suite cards */
    $$('[data-tilt]').forEach(function (c) {
      var rx = gsap.quickTo(c, 'rotationX', { duration: .6, ease: 'power3' });
      var ry = gsap.quickTo(c, 'rotationY', { duration: .6, ease: 'power3' });
      gsap.set(c, { transformPerspective: 900 });
      c.addEventListener('mousemove', function (e) {
        var r = c.getBoundingClientRect();
        ry(((e.clientX - r.left) / r.width - .5) * 10);
        rx(-((e.clientY - r.top) / r.height - .5) * 10);
      });
      c.addEventListener('mouseleave', function () { rx(0); ry(0); });
    });

    /* 24. Photos zoom from their centre on hover */
    $$('.pimg,.m-img').forEach(function (p) {
      var img = $('img', p);
      p.addEventListener('mouseenter', function () { gsap.to(img, { scale: 1.07, duration: 1.1, ease: 'expo.out', overwrite: 'auto' }); });
      p.addEventListener('mouseleave', function () { gsap.to(img, { scale: 1, duration: 1.1, ease: 'expo.out', overwrite: 'auto' }); });
    });
  }

  /* ---------- Form: submit bursts outward from the centre ---------- */
  function wireForm(isReduced) {
    var form = $('.enq'), ok = $('.success'), burst = $('.burst'), again = $('.again');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (isReduced) { form.style.display = 'none'; ok.style.display = 'flex'; return; }
      gsap.to(form, {
        scale: .94, autoAlpha: 0, duration: .5, ease: 'power3.in',
        onComplete: function () {
          form.style.display = 'none'; ok.style.display = 'flex';
          burst.innerHTML = '';
          var dots = [];
          for (var i = 0; i < 22; i++) { var d = document.createElement('b'); burst.appendChild(d); dots.push(d); }
          gsap.set($$('.success > :not(.burst)'), { autoAlpha: 0 });
          var tl = gsap.timeline();
          tl.fromTo('.tick', { scale: 0, autoAlpha: 1, rotation: -90 }, { scale: 1, rotation: 0, duration: .8, ease: 'back.out(1.8)' })
            .fromTo('.tick circle', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .8, ease: 'power2.out' }, 0)
            .fromTo('.tick path', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .6, ease: 'power2.out' }, .45)
            .fromTo(dots, { x: 0, y: 0, scale: 1, autoAlpha: 1 }, {
              x: function (i) { return Math.cos(i / 22 * Math.PI * 2) * (90 + (i % 3) * 36); },
              y: function (i) { return Math.sin(i / 22 * Math.PI * 2) * (90 + (i % 3) * 36); },
              scale: 0, autoAlpha: 0, duration: 1.1, ease: 'expo.out'
            }, .4)
            .fromTo('.success h3', { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .8, ease: 'power3.out' }, .6)
            .fromTo('.success p', { y: 20, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .8, ease: 'power3.out' }, .72)
            .fromTo('.again', { scale: .6, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .7, ease: 'back.out(1.8)' }, .85);
        }
      });
    });
    again.addEventListener('click', function () {
      ok.style.display = 'none'; form.style.display = 'flex'; form.reset();
      if (!isReduced) gsap.fromTo(form, { scale: .94, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .7, ease: 'expo.out' });
    });
  }

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(start); else start();
})();
