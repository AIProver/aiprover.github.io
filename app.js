/* AIProver project page: tabs, nav, scroll-spy, reveal, spotlight walkthroughs, chart tooltips, copy. Progressive: the page reads without JS. */
(function () {
  'use strict';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* tabs: one panel at a time, chosen by the URL hash. #orchestration and #harness pick a tab; any section id (say #results) opens the tab that holds it. */
  var panels = Array.prototype.slice.call(document.querySelectorAll('.panel'));
  var tabLinks = Array.prototype.slice.call(document.querySelectorAll('.tabs a[data-panel]'));
  var spies = {}, active = null;
  panels.forEach(function (panel) {
    var nav = panel.querySelector('.nav'), rail = panel.querySelector('.rail');
    var links = nav ? Array.prototype.slice.call(nav.querySelectorAll('.links a[href^="#"]')) : [];
    var railLinks = rail ? Array.prototype.slice.call(rail.querySelectorAll('a[href^="#"]')) : [];
    spies[panel.id] = {
      nav: nav, rail: rail, railLinks: railLinks,
      progress: nav ? nav.querySelector('.progress') : null,
      marker: rail ? rail.querySelector('.rail-marker') : null,
      spied: links.concat(railLinks).map(function (a) { return { a: a, el: document.getElementById(a.getAttribute('href').slice(1)) }; }).filter(function (x) { return x.el; })
    };
  });
  var pending = false;
  function update() {
    pending = false;
    var S = active && spies[active.id]; if (!S) return;
    if (S.nav) S.nav.classList.toggle('show', window.scrollY > 320);
    if (S.rail) S.rail.classList.toggle('show', window.scrollY > 320);
    if (S.progress) { var max = document.documentElement.scrollHeight - window.innerHeight; S.progress.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, window.scrollY / max) : 0) + ')'; }
    var cur = null;
    S.spied.forEach(function (x) { if (x.el.getBoundingClientRect().top <= 130) cur = x; });
    if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 2 && S.spied.length) cur = S.spied[S.spied.length - 1];
    var curId = cur ? cur.el.id : null;
    S.spied.forEach(function (x) { x.a.classList.toggle('active', !!curId && x.el.id === curId); });
    /* keep the current link in view when the top bar's links scroll sideways */
    if (S.nav && curId !== S.lastId) {
      S.lastId = curId;
      var bar = S.nav.querySelector('.links'), on = bar && bar.querySelector('a.active');
      if (on && bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: on.offsetLeft - bar.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2, behavior: reduced ? 'auto' : 'smooth' });
    }
    if (S.rail) {
      S.rail.classList.toggle('has-current', !!curId);
      S.railLinks.forEach(function (a) {
        var on = !!curId && a.getAttribute('href') === '#' + curId;
        if (on && S.marker) { S.marker.style.height = (a.offsetHeight - 10) + 'px'; S.marker.style.transform = 'translateY(' + (a.offsetTop + 5) + 'px)'; }
      });
    }
  }
  function activate(panel) {
    active = panel;
    panels.forEach(function (p) { p.classList.toggle('active', p === panel); });
    tabLinks.forEach(function (a) { if (a.dataset.panel === panel.id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (panel.dataset.title) document.title = panel.dataset.title;
    update();
  }
  function route(initial) {
    var id = ''; try { id = decodeURIComponent(location.hash.slice(1)); } catch (e) {}
    var el = id ? document.getElementById(id) : null;
    var panel = el ? el.closest('.panel') : null;
    var changed = !!panel && panel !== active;
    activate(panel || active || panels[0]);
    if (el && el.classList.contains('panel')) window.scrollTo({ top: 0, behavior: 'instant' });
    else if (el && (changed || initial)) el.scrollIntoView({ behavior: 'instant' });
    else if (!el && changed) window.scrollTo({ top: 0, behavior: 'instant' });
  }
  window.addEventListener('hashchange', function () { route(false); });
  window.addEventListener('scroll', function () { if (!pending) { pending = true; requestAnimationFrame(update); } }, { passive: true });
  window.addEventListener('resize', update);
  route(true);

  /* reveal on scroll */
  var targets = document.querySelectorAll('.reveal');
  if (reduced || !('IntersectionObserver' in window)) {
    targets.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    targets.forEach(function (el) { io.observe(el); });
  }

  /* walkthroughs: a spotlight moves over a figure, driven by the step list. Each step carries its box as data-region="left,top,width,height" (percent of the figure). */
  function initPipe(pipe) {
    var steps = Array.prototype.slice.call(pipe.querySelectorAll('.steps li[data-step]'));
    var spot = pipe.querySelector('.spot');
    var regions = steps.map(function (li) { return li.dataset.region.split(',').map(Number); });
    var cur = 0, timer = null, playing = !reduced;
    function render(i) {
      cur = i; var r = regions[i];
      if (spot) { spot.style.left = r[0] + '%'; spot.style.top = r[1] + '%'; spot.style.width = r[2] + '%'; spot.style.height = r[3] + '%'; }
      steps.forEach(function (li, k) { li.classList.toggle('on', k === i); li.setAttribute('aria-current', k === i ? 'true' : 'false'); });
    }
    function next() { render((cur + 1) % regions.length); }
    function schedule() { clearTimeout(timer); if (playing) timer = setTimeout(function () { next(); schedule(); }, 3200); }
    steps.forEach(function (li, k) {
      li.setAttribute('tabindex', '0');
      li.addEventListener('click', function () { render(k); schedule(); });
      li.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); render(k); schedule(); } });
    });
    var btn = pipe.querySelector('.ctl button');
    if (btn) {
      btn.textContent = playing ? 'Pause' : 'Play';
      btn.addEventListener('click', function () { playing = !playing; btn.textContent = playing ? 'Pause' : 'Play'; schedule(); });
    }
    pipe.addEventListener('mouseenter', function () { clearTimeout(timer); });
    pipe.addEventListener('mouseleave', function () { schedule(); });
    render(0); schedule();
  }
  Array.prototype.forEach.call(document.querySelectorAll('.pipe'), initPipe);

  /* embedded examples that load on request */
  Array.prototype.forEach.call(document.querySelectorAll('.embed .gate button[data-src]'), function (b) {
    b.addEventListener('click', function () {
      var f = document.createElement('iframe');
      f.src = b.dataset.src; f.title = 'Interactive replay of an orchestration run'; f.style.height = '760px';
      var gate = b.closest('.gate'); gate.parentNode.insertBefore(f, gate); gate.remove();
    });
  });

  /* cost chart: three-stage build-up (coding agents alone, prior Lean agents, AIProver), driven by the step list */
  var cw = document.getElementById('costwrap');
  if (cw) {
    var csvg = cw.querySelector('.chart');
    var csteps = Array.prototype.slice.call(cw.querySelectorAll('.steps li[data-step]'));
    var ccur = 0, ctimer = null, cstarted = false;
    function crender(i) {
      ccur = i; if (csvg) csvg.setAttribute('data-stage', String(i + 1));
      csteps.forEach(function (li, k) { li.classList.remove('on'); li.setAttribute('aria-current', k === i ? 'true' : 'false'); });
      void csteps[i].offsetWidth; csteps[i].classList.add('on'); /* restart the progress bar */
    }
    function cschedule() { clearTimeout(ctimer); if (ccur < csteps.length - 1) ctimer = setTimeout(function () { crender(ccur + 1); cschedule(); }, 3000); }
    csteps.forEach(function (li, k) {
      li.setAttribute('tabindex', '0');
      li.addEventListener('click', function () { crender(k); cschedule(); });
      li.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); crender(k); cschedule(); } });
    });
    var cbtn = cw.querySelector('.ctl button');
    if (cbtn) cbtn.addEventListener('click', function () { crender(0); cschedule(); });
    cw.addEventListener('mouseenter', function () { clearTimeout(ctimer); cw.classList.add('paused'); });
    cw.addEventListener('mouseleave', function () { cw.classList.remove('paused'); if (cstarted) cschedule(); });
    if (reduced || !('IntersectionObserver' in window)) { crender(csteps.length - 1); cstarted = true; }
    else {
      crender(0);
      var cio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting && !cstarted) { cstarted = true; cschedule(); cio.disconnect(); } }); }, { threshold: 0.45 });
      cio.observe(cw);
    }
  }

  /* chart tooltips */
  var tip = document.getElementById('tip');
  if (tip) {
    document.querySelectorAll('.chart').forEach(function (chart) {
      chart.querySelectorAll('.hit').forEach(function (hit) {
        hit.setAttribute('tabindex', '0'); hit.setAttribute('role', 'img');
        hit.setAttribute('aria-label', (hit.dataset.name || '') + ': ' + (hit.dataset.val || ''));
        var mark = hit.previousElementSibling;
        function enter() {
          tip.textContent = '';
          var v = document.createElement('span'); v.className = 'v';
          var sw = document.createElement('i'); sw.style.background = hit.dataset.color || '#333';
          v.appendChild(sw); v.appendChild(document.createTextNode(hit.dataset.val || ''));
          var n = document.createElement('span'); n.className = 'n'; n.textContent = hit.dataset.name || '';
          tip.appendChild(v); tip.appendChild(n);
          if (hit.dataset.sub) { var s = document.createElement('span'); s.className = 's'; s.textContent = hit.dataset.sub; tip.appendChild(s); }
          var r = hit.getBoundingClientRect();
          tip.style.left = Math.max(160, Math.min(window.innerWidth - 160, r.left + r.width / 2)) + 'px';
          tip.style.top = (r.top - 10) + 'px';
          tip.classList.add('on'); chart.classList.add('dim');
          if (mark && mark.classList.contains('mark')) mark.classList.add('on');
        }
        function leave() { tip.classList.remove('on'); chart.classList.remove('dim'); if (mark) mark.classList.remove('on'); }
        hit.addEventListener('mouseenter', enter); hit.addEventListener('mouseleave', leave);
        hit.addEventListener('focus', enter); hit.addEventListener('blur', leave);
        hit.addEventListener('touchstart', enter, { passive: true }); hit.addEventListener('touchend', leave);
      });
    });
  }

  /* top bar: clicking the link for the current hash still scrolls to it */
  document.querySelectorAll('.tabs a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) { if (a.getAttribute('href') === location.hash) { e.preventDefault(); route(true); } });
  });

  /* figure pop-up: clicking a zoomable figure opens it over the page; click or Esc closes */
  var lb = document.createElement('div'); lb.className = 'lightbox'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true');
  lb.innerHTML = '<img alt=""><button type="button" class="lbclose" aria-label="Close">&times;</button>';
  document.body.appendChild(lb);
  var lbImg = lb.querySelector('img');
  function lbClose() { lb.classList.remove('on'); document.documentElement.classList.remove('lb-open'); }
  document.querySelectorAll('.cfig a').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var img = a.querySelector('img'); lbImg.src = a.getAttribute('href'); lbImg.alt = img ? img.alt : '';
      lb.classList.add('on'); document.documentElement.classList.add('lb-open');
    });
  });
  lb.addEventListener('click', lbClose);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') lbClose(); });

  /* copy BibTeX */
  document.querySelectorAll('.copybtn').forEach(function (b) {
    b.addEventListener('click', function () {
      var pre = b.parentNode.querySelector('pre'); if (!pre) return;
      var done = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy'; }, 1600); };
      if (navigator.clipboard) { navigator.clipboard.writeText(pre.textContent).then(done, done); }
      else {
        var r = document.createRange(); r.selectNodeContents(pre); var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
        try { document.execCommand('copy'); } catch (e) {}
        sel.removeAllRanges(); done();
      }
    });
  });
})();
