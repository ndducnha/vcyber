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
  var revealSel = '.dates li, .plan, .tool, .datamap__col, .sec-head, .card, .sol-card, .prod-card, .flow__step, .steps li, .journey li, .module, .layers li, .faq__item, .related li, .checklist li, .article-card, .timeline li, .statement, .research li, .numlist li, .values > div, .cta-band .wrap, .bridge, .milestones li';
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
    var checked = function (name) {
      return Array.prototype.slice.call(form.querySelectorAll('input[name="' + name + '"]:checked'));
    };
    var labelsOf = function (name) {
      return checked(name).map(function (i) { return i.nextElementSibling.textContent; }).join(', ');
    };

    // Chọn sẵn nhu cầu theo ?topic=… từ các nút CTA
    var topic = new URLSearchParams(location.search).get('topic');
    if (topic) {
      topic = (alias[topic] || topic).replace(/[^\w-]/g, '');
      var box = form.querySelector('input[name="interest"][value="' + topic + '"]');
      if (box) box.checked = true;
    }

    function setErr(name, msg) {
      var wrap = form.querySelector('[data-field="' + name + '"]');
      var p = document.getElementById('e-' + name);
      if (!wrap || !p) return;
      wrap.classList.toggle('has-error', !!msg);
      p.hidden = !msg;
      p.textContent = msg || '';
      var input = form.elements[name];
      if (input && input.setAttribute) input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    }

    function validate() {
      var f = form.elements, bad = [];
      var v = function (n) { return (f[n].value || '').trim(); };
      var checks = {
        name: v('name').length >= 2,
        phone: v('phone') ? /^[+()\d\s.-]{8,20}$/.test(v('phone')) : !!v('email'),
        email: !v('email') || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('email')),
        interest: checked('interest').length > 0,
        consent: f.consent.checked,
      };
      Object.keys(checks).forEach(function (k) { setErr(k, checks[k] ? '' : errors[k]); if (!checks[k]) bad.push(k); });
      return bad;
    }

    form.addEventListener('change', function (e) {
      var wrap = e.target.name && form.querySelector('[data-field="' + e.target.name + '"]');
      if (wrap && wrap.classList.contains('has-error')) validate();
    });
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
        var first = form.querySelector('[data-field="' + bad[0] + '"] input, [data-field="' + bad[0] + '"] textarea');
        if (first) setTimeout(function () { first.focus(); }, 50);
        return;
      }
      summary.hidden = true;
      var f = form.elements;
      var need = labelsOf('interest');
      var lines = [
        labels.name + ': ' + f.name.value.trim(),
        labels.org + ': ' + (f.org.value.trim() || '-'),
        labels.phone + ': ' + (f.phone.value.trim() || '-'),
        labels.email + ': ' + (f.email.value.trim() || '-'),
        labels.product + ': ' + (f.product.value.trim() || '-'),
        labels.market + ': ' + (labelsOf('market') || '-'),
        labels.interest + ': ' + need,
        '',
        labels.message + ':',
        f.message.value.trim() || '-',
      ];
      window.location.href = 'mailto:' + form.dataset.to +
        '?subject=' + encodeURIComponent(form.dataset.subject + ': ' + need) +
        '&body=' + encodeURIComponent(lines.join('\n'));
      status.hidden = false;
    });
  }

  /* ---------- công cụ miễn phí (chạy hoàn toàn trên trình duyệt) ---------- */
  var tools = document.querySelector('[data-tools]');
  if (tools) {
    var M = JSON.parse(tools.dataset.tools);
    var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var fmt = function (t, o) { return esc(t).replace(/\{(\w+)\}/g, function (_, k) { return esc(o[k]); }).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>'); };
    var num = function (n) { return Number(n).toLocaleString(document.documentElement.lang === 'vi' ? 'vi-VN' : 'en-US'); };
    var show = function (name, html, kind) {
      var o = tools.querySelector('[data-out="' + name + '"]');
      o.className = 'tool__out' + (kind ? ' tool__out--' + kind : '');
      o.innerHTML = html;
      o.hidden = false;
    };
    // Số kiểm tra GS1 (mod 10, trọng số 3/1 tính từ phải sang)
    var checkDigit = function (body) {
      var sum = 0;
      for (var i = body.length - 1, w = 3; i >= 0; i--, w = 4 - w) sum += Number(body[i]) * w;
      return (10 - (sum % 10)) % 10;
    };
    var gtinState = function (raw) {
      var d = String(raw || '').replace(/[\s-]/g, '');
      if (!/^\d+$/.test(d) || [8, 12, 13, 14].indexOf(d.length) < 0) return { ok: false, len: true, d: d };
      var cd = checkDigit(d.slice(0, -1));
      return { ok: cd === Number(d.slice(-1)), cd: cd, d: d, fixed: d.slice(0, -1) + cd };
    };

    tools.addEventListener('submit', function (e) {
      var f = e.target, t = f.dataset.tool;
      if (!t) return;
      e.preventDefault();
      var el = f.elements;

      if (t === 'gtin') {
        var g = gtinState(el.gtin.value);
        if (g.len) return show('gtin', esc(M.gtin.len), 'bad');
        var html = g.ok ? esc(M.gtin.ok) : fmt(M.gtin.bad, { d: g.cd, code: g.fixed });
        var d13 = g.d.length === 14 ? g.d.slice(1) : g.d;
        if (/^893/.test(d13)) html += '<br><small>' + esc(M.gtin.vn) + '</small>';
        show('gtin', html, g.ok ? 'ok' : 'bad');
      }

      if (t === 'count') {
        var n = Math.max(1, +el.products.value || 1) * Math.max(1, +el.sizes.value || 1) * Math.max(1, +el.variants.value || 1);
        var need = Math.ceil(n * (1 + Math.max(0, +el.reserve.value || 0) / 100));
        // Tiền tố L số (gồm 893) → còn 12 − L chữ số cho mã mặt hàng
        var opts = [[12, 1], [10, 100], [9, 1000], [8, 10000], [7, 100000]];
        var pick = opts.filter(function (o) { return o[1] >= need; })[0];
        if (!pick) return show('count', esc(M.count.over), 'bad');
        show('count', fmt(M.count.out, { n: num(need), p: pick[0], cap: num(pick[1]) }), 'ok');
      }

      if (t === 'dlink') {
        var gg = gtinState(el.gtin.value);
        if (!gg.ok) return show('dlink', esc(M.dlink.bad), 'bad');
        var dom = (el.domain.value.trim() || 'https://id.gs1.org').replace(/\/+$/, '');
        if (!/^https?:\/\//.test(dom)) dom = 'https://' + dom;
        var url = dom + '/01/' + ('00000000000000' + gg.d).slice(-14);
        if (el.lot.value.trim()) url += '/10/' + encodeURIComponent(el.lot.value.trim());
        if (el.serial.value.trim()) url += '/21/' + encodeURIComponent(el.serial.value.trim());
        show('dlink', '<code class="tool__code">' + esc(url) + '</code> <button type="button" class="btn btn--secondary btn--sm" data-copy="' + esc(url) + '">' + esc(M.labels.copy) + '</button>', 'ok');
      }

      if (t === 'qr') {
        var s = el.qr.value.trim();
        if (!s) return;
        var dl = s.match(/^https?:\/\/[^\s]+?\/01\/(\d{14})(?:\/|\?|$)/);
        var gt = dl ? dl[1] : (s.match(/\(01\)\s?(\d{14})/) || s.match(/^(?:\]Q3|\]C1|\]d2)?01(\d{14})/) || [])[1];
        var hasG = !!gt && gtinState(gt).ok;
        var hasL = /\/10\/[^\/?\s]+/.test(s) || /\(10\)/.test(s);
        var isDl = !!dl && hasG;
        var row = function (ok, label) { return '<li class="' + (ok ? 'is-ok' : 'is-no') + '">' + (ok ? '✓ ' : '✗ ') + esc(label) + '</li>'; };
        var verdict = hasG && hasL && isDl ? M.qr.good : hasG ? M.qr.mid : M.qr.weak;
        show('qr', '<p><strong>' + esc(verdict) + '</strong></p><ul class="tool__checks">' + row(hasG, M.qr.hasGtin) + row(hasL, M.qr.hasLot) + row(isDl, M.qr.isDl) + '</ul>', hasG && hasL && isDl ? 'ok' : 'bad');
      }

      if (t === 'ready') {
        var groups = M.ready.groups, score = 0, todo = [], k = 0;
        groups.forEach(function (gr) {
          gr.q.forEach(function (q) {
            k++;
            var v = f.querySelector('input[name="q' + k + '"]:checked');
            if (v && v.value === '1') score++; else todo.push(gr.name + ': ' + q);
          });
        });
        var perGroup = groups.map(function (gr, gi) {
          var yes = f.querySelectorAll('input[data-group="' + gi + '"][value="1"]:checked').length;
          return '<li><span>' + esc(gr.name) + '</span><b>' + yes + '/' + gr.q.length + '</b></li>';
        }).join('');
        var body = M.ready.title + '\n' + fmt(M.ready.score, { n: score }).replace(/<[^>]+>/g, '') + '\n\n' + M.ready.todo + ':\n' + todo.map(function (x) { return '- ' + x; }).join('\n');
        var mail = 'mailto:' + tools.dataset.mail + '?subject=' + encodeURIComponent(M.ready.sendSubject) + '&body=' + encodeURIComponent(body);
        show('ready', '<p class="tool__score">' + fmt(M.ready.score, { n: score }) + '</p><ul class="tool__groups">' + perGroup + '</ul>' +
          (todo.length ? '<p><strong>' + esc(M.ready.todo) + '</strong></p><ul class="tool__todo">' + todo.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '<p>' + esc(M.ready.allGood) + '</p>') +
          '<p><a class="btn btn--primary" href="' + esc(mail) + '">' + esc(M.ready.send) + '</a></p>', score >= 13 ? 'ok' : '');
      }
    });

    tools.addEventListener('click', function (e) {
      var b = e.target.closest('[data-copy]');
      if (!b || !navigator.clipboard) return;
      navigator.clipboard.writeText(b.dataset.copy).then(function () { b.textContent = M.labels.copied; });
    });
  }
})();
