/* VCyber Technology: tương tác giao diện (JS thuần, không phụ thuộc thư viện) */
(function () {
  'use strict';
  var doc = document.documentElement;
  doc.classList.add('js');

  /* ---------- header: bóng đổ khi cuộn ---------- */
  var header = document.querySelector('[data-header]');
  function onScroll() { if (header) header.classList.toggle('is-scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- menu mobile ---------- */
  var nav = document.querySelector('[data-nav]');
  var menuBtn = document.querySelector('[data-menu-btn]');
  function setMenu(open) {
    if (!nav || !menuBtn) return;
    nav.classList.toggle('is-open', open);
    document.body.classList.toggle('nav-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.querySelector('.sr-only').textContent = open ? menuBtn.dataset.close : menuBtn.dataset.open;
  }
  if (menuBtn) menuBtn.addEventListener('click', function () { setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });

  /* ---------- dropdown ---------- */
  var triggers = Array.prototype.slice.call(document.querySelectorAll('.nav__trigger'));
  function closeAll(except) {
    triggers.forEach(function (t) {
      if (t === except) return;
      t.setAttribute('aria-expanded', 'false');
      t.parentElement.classList.remove('is-open');
    });
  }
  triggers.forEach(function (t) {
    t.addEventListener('click', function () {
      var open = t.getAttribute('aria-expanded') !== 'true';
      closeAll(t);
      t.setAttribute('aria-expanded', String(open));
      t.parentElement.classList.toggle('is-open', open);
    });
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.nav__item--sub') && window.matchMedia('(min-width: 981px)').matches) closeAll();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var openTrigger = triggers.filter(function (t) { return t.getAttribute('aria-expanded') === 'true'; })[0];
    if (openTrigger) { closeAll(); openTrigger.focus(); return; }
    if (nav && nav.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); }
  });
  // Rời khỏi dropdown bằng Tab → đóng (desktop)
  document.querySelectorAll('.nav__item--sub').forEach(function (item) {
    item.addEventListener('focusout', function (e) {
      if (!item.contains(e.relatedTarget) && window.matchMedia('(min-width: 981px)').matches) {
        item.classList.remove('is-open');
        item.querySelector('.nav__trigger').setAttribute('aria-expanded', 'false');
      }
    });
  });
  // Bấm link anchor trong menu mobile → đóng menu
  if (nav) nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  window.addEventListener('resize', function () { if (window.innerWidth > 980) setMenu(false); });

  /* ---------- hiệu ứng xuất hiện ---------- */
  var revealSel = '.sec-head, .card, .sol-card, .prod-card, .flow__step, .steps li, .journey li, .module, .layers li, .faq__item, .related li, .checklist li, .article-card, .timeline li, .statement, .research li, .numlist li, .values > div, .cta-band .wrap, .bridge, .milestones li';
  var revealEls = document.querySelectorAll(revealSel);
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    revealEls.forEach(function (el, i) {
      el.setAttribute('data-reveal', '');
      var sib = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
      el.style.transitionDelay = Math.min(sib, 5) * 60 + 'ms';
      io.observe(el);
    });
  }

  /* ---------- lọc bài viết ---------- */
  var filterBar = document.querySelector('[data-filter]');
  if (filterBar) {
    var cards = document.querySelectorAll('[data-filter-list] > li');
    var empty = document.querySelector('[data-filter-empty]');
    filterBar.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-cat]');
      if (!b) return;
      filterBar.querySelectorAll('button').forEach(function (x) { x.classList.toggle('is-on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
      var cat = b.dataset.cat, shown = 0;
      cards.forEach(function (c) { var ok = cat === '*' || c.dataset.cat === cat; c.hidden = !ok; if (ok) shown++; });
      if (empty) empty.hidden = shown > 0;
    });
  }

  /* ---------- form liên hệ: validation + soạn email (mailto) ---------- */
  var form = document.getElementById('contact-form');
  if (form) {
    var errors = JSON.parse(form.dataset.errors || '{}');
    var labels = JSON.parse(form.dataset.labels || '{}');
    var alias = JSON.parse(form.dataset.alias || '{}');
    var summary = form.querySelector('.form__summary');
    var status = form.querySelector('.form__status');

    // Chọn sẵn lĩnh vực theo ?topic=… từ các nút CTA
    var topic = new URLSearchParams(location.search).get('topic');
    if (topic) {
      topic = alias[topic] || topic;
      var sel = form.elements.interest;
      if (sel && sel.querySelector('option[value="' + topic.replace(/[^\w-]/g, '') + '"]')) sel.value = topic;
    }

    function setErr(name, msg) {
      var wrap = form.querySelector('[data-field="' + name + '"]');
      var p = document.getElementById('e-' + name);
      var input = form.elements[name];
      if (!wrap || !p) return;
      wrap.classList.toggle('has-error', !!msg);
      p.hidden = !msg;
      p.textContent = msg || '';
      if (input) input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    }

    function validate() {
      var f = form.elements, bad = [];
      var v = function (n) { return (f[n].value || '').trim(); };
      var checks = {
        name: v('name').length >= 2,
        email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('email')),
        phone: !v('phone') || /^[+()\d\s.-]{8,20}$/.test(v('phone')),
        interest: !!v('interest'),
        message: v('message').length >= 20,
        consent: f.consent.checked,
      };
      Object.keys(checks).forEach(function (k) { setErr(k, checks[k] ? '' : errors[k]); if (!checks[k]) bad.push(k); });
      return bad;
    }

    form.addEventListener('input', function (e) {
      var n = e.target.name;
      var wrap = n && form.querySelector('[data-field="' + n + '"]');
      if (wrap && wrap.classList.contains('has-error')) validate();
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      status.hidden = true;
      if (form.elements.website.value) return; // bẫy spam
      var bad = validate();
      if (bad.length) {
        summary.hidden = false;
        summary.focus();
        var first = form.elements[bad[0]];
        if (first) setTimeout(function () { first.focus(); }, 50);
        return;
      }
      summary.hidden = true;
      var f = form.elements;
      var interestText = f.interest.options[f.interest.selectedIndex].text;
      var lines = [
        labels.name + ': ' + f.name.value.trim(),
        labels.org + ': ' + (f.org.value.trim() || '-'),
        labels.email + ': ' + f.email.value.trim(),
        labels.phone + ': ' + (f.phone.value.trim() || '-'),
        labels.interest + ': ' + interestText,
        '',
        labels.message + ':',
        f.message.value.trim(),
      ];
      var href = 'mailto:' + form.dataset.to +
        '?subject=' + encodeURIComponent(form.dataset.subject + ': ' + interestText) +
        '&body=' + encodeURIComponent(lines.join('\n'));
      window.location.href = href;
      status.hidden = false;
    });
  }
})();
