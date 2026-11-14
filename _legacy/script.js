/* ============================================================
   VCyber redesign — vanilla JS
   Ported directly from the `class Component` in VCyber Home.dc.html:
   interactive dotted globe (fibonacci sphere + earth-marble land
   detection), Vietnam highlight, orbiting nodes, info card,
   scroll-reveal, card hover lift, and a mobile menu toggle.
   No frameworks, no build step.
   ============================================================ */
(function () {
  "use strict";

  /* -------- language state -------- */
  var currentLang = "vi";

  /* -------- node data (service + product stars), per language -------- */
  var NODE_ICONS = ["ic-security.svg", "ic-erp.svg", "ic-web.svg", "ic-ai.svg",
    "elabel-icon.png", "oki.svg", "oka.svg", "chua-viet.svg"];
  var NODE_HREFS = ["#dich-vu", "#dich-vu", "#dich-vu", "#dich-vu", "#san-pham", "#san-pham", "#san-pham", "#san-pham"];

  var nodesI18n = {
    vi: [
      { kind: "DỊCH VỤ", title: "Bảo mật & An toàn dữ liệu số",
        desc: "Đánh giá an ninh, xây dựng phần mềm bảo mật và giám sát 24/7 — bảo vệ toàn diện tài sản số của doanh nghiệp bạn." },
      { kind: "DỊCH VỤ", title: "Phát triển Web & Mobile",
        desc: "Ứng dụng hiệu suất cao, ưu tiên trải nghiệm người dùng và khả năng mở rộng linh hoạt trên nền tảng bảo mật." },
      { kind: "DỊCH VỤ", title: "Phần mềm doanh nghiệp & ERP",
        desc: "Tối ưu quy trình nội bộ, CRM và hệ thống vận hành thông qua tích hợp thông minh." },
      { kind: "DỊCH VỤ", title: "Giải pháp AI & Blockchain",
        desc: "Tự động hóa tác vụ bằng AI/LLM và phát triển dApps, Smart Contracts minh bạch, đột phá." },
      { kind: "SẢN PHẨM", title: "Nhãn Điện Tử Quốc Gia",
        desc: "Hệ thống nhãn điện tử quốc gia: số hóa thông tin hàng hóa, minh bạch nguồn gốc và tuân thủ pháp luật." },
      { kind: "SẢN PHẨM", title: "OKI — Chat Bảo Mật",
        desc: "Giao tiếp nội bộ bảo mật cho doanh nghiệp — khách hàng hoàn toàn tự quản lý nội dung và dữ liệu trò chuyện." },
      { kind: "SẢN PHẨM", title: "OKA — Cloud Storage",
        desc: "Lưu trữ đám mây mã hóa đầu cuối, đảm bảo toàn vẹn và quyền riêng tư tuyệt đối cho tài liệu doanh nghiệp." },
      { kind: "SẢN PHẨM", title: "Tinh Hoa Việt",
        desc: "Nền tảng số hóa và lan tỏa các giá trị văn hóa, tinh hoa Việt trên môi trường số một cách bền vững." }
    ],
    en: [
      { kind: "SERVICE", title: "Security & digital data safety",
        desc: "Security assessment, secure software development and 24/7 monitoring — comprehensive protection for your company's digital assets." },
      { kind: "SERVICE", title: "Web & Mobile development",
        desc: "High-performance applications that prioritize user experience and flexible scalability on a secure foundation." },
      { kind: "SERVICE", title: "Enterprise software & ERP",
        desc: "Optimize internal processes, CRM and operations through smart integration." },
      { kind: "SERVICE", title: "AI & Blockchain solutions",
        desc: "Automate tasks with AI/LLM and build transparent, breakthrough dApps and smart contracts." },
      { kind: "PRODUCT", title: "National E-Label",
        desc: "The national e-label system: digitizing product information, transparent origin and legal compliance." },
      { kind: "PRODUCT", title: "OKI — Secure Chat",
        desc: "Secure internal communication for enterprises — customers fully control their own chat content and data." },
      { kind: "PRODUCT", title: "OKA — Cloud Storage",
        desc: "End-to-end encrypted cloud storage ensuring absolute integrity and privacy for enterprise documents." },
      { kind: "PRODUCT", title: "Tinh Hoa Việt",
        desc: "A platform to digitize and spread Vietnamese cultural values and heritage sustainably in the digital space." }
    ]
  };
  function nodeAt(i) {
    var n = nodesI18n[currentLang][i];
    return { kind: n.kind, title: n.title, desc: n.desc, icon: NODE_ICONS[i], href: NODE_HREFS[i] };
  }

  /* -------- Vietnam border polygon (lon, lat) -------- */
  var vnPoly = [
    [102.2, 22.5], [103.2, 22.9], [105.3, 23.4], [106.7, 22.8], [108.1, 21.6],
    [106.6, 20.4], [106.1, 18.8], [107.6, 16.7], [109.4, 13.6], [109.0, 11.7],
    [107.0, 10.3], [106.7, 9.4], [104.8, 8.5], [104.6, 9.6], [105.1, 10.9],
    [105.9, 11.9], [106.5, 13.9], [107.6, 15.4], [107.1, 16.6], [106.1, 17.7],
    [105.6, 19.0], [104.9, 20.2], [104.2, 21.9], [102.9, 22.3]
  ];

  function pointInPoly(x, y, poly) {
    var inside = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if (((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }

  /* ============================================================
     GLOBE
     ============================================================ */
  function Globe() {
    this.stageEl = document.getElementById("globe-stage");
    this.canvasEl = document.getElementById("globe-canvas");
    this.rootEl = document.getElementById("page-root");
    this.vnEl = this.stageEl ? this.stageEl.querySelector("[data-vnmarker]") : null;
    this.selected = null;
    this.frozen = false;
    this.landPts = null;
    this._nodes = [];
  }

  Globe.prototype.start = function () {
    if (!this.stageEl || !this.canvasEl) return;

    // fallback fibonacci sphere points (sparkle field while map loads)
    var N = 760, off = 2 / N, inc = Math.PI * (3 - Math.sqrt(5));
    this.pts = [];
    for (var i = 0; i < N; i++) {
      var y = i * off - 1 + off / 2;
      var r = Math.sqrt(Math.max(0, 1 - y * y));
      var phi = i * inc;
      this.pts.push({ x: Math.cos(phi) * r, y: y, z: Math.sin(phi) * r });
    }

    this.yaw = 0;
    this.last = performance.now();

    var toVec = function (la, lo) {
      la *= Math.PI / 180; lo *= Math.PI / 180;
      return { x: Math.cos(la) * Math.cos(lo), y: Math.sin(la), z: Math.cos(la) * Math.sin(lo) };
    };
    this._vnVec = toVec(21.3, 105.6);
    this._marks = [toVec(16.5, 112), toVec(9.5, 114)]; // Hoàng Sa, Trường Sa

    // aim the globe so Vietnam faces the viewer (front-center) on load
    var yA = Math.atan2(-this._vnVec.x, this._vnVec.z);
    var z1 = -this._vnVec.x * Math.sin(yA) + this._vnVec.z * Math.cos(yA);
    if (z1 < 0) yA += Math.PI;
    this.yaw = yA;
    this._holdUntil = performance.now() + 2000;

    this.loadEarth();
    this.wireNodes();

    // pause rotation while pointer is over the stage
    var self = this;
    this.stageEl.addEventListener("mouseenter", function () { self.frozen = true; });
    this.stageEl.addEventListener("mouseleave", function () { self.frozen = false; });

    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
  };

  Globe.prototype.wireNodes = function () {
    var orbits = [
      { rx: 0.39, ry: 0.42, a: 0.2, speed: 0.30 },
      { rx: 0.42, ry: 0.38, a: 1.9, speed: -0.26 },
      { rx: 0.40, ry: 0.43, a: 3.5, speed: 0.28 },
      { rx: 0.43, ry: 0.39, a: 5.1, speed: -0.24 },
      { rx: 0.47, ry: 0.45, a: 0.9, speed: 0.19 },
      { rx: 0.45, ry: 0.47, a: 2.7, speed: -0.17 },
      { rx: 0.47, ry: 0.44, a: 4.2, speed: 0.16 },
      { rx: 0.44, ry: 0.47, a: 5.7, speed: -0.20 }
    ];
    var self = this;
    var els = this.stageEl.querySelectorAll("[data-node]");
    els.forEach(function (el) {
      var i = parseInt(el.getAttribute("data-index"), 10);
      var o = orbits[i] || orbits[0];
      self._nodes.push({ el: el, i: i, rx: o.rx, ry: o.ry, a: o.a, speed: o.speed });
      el.addEventListener("click", function (e) {
        e.preventDefault();
        self.select(i);
      });
    });
  };

  Globe.prototype.loadEarth = function () {
    var self = this;
    var img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = function () {
      try {
        var W = 400, H = 200;
        var oc = document.createElement("canvas");
        oc.width = W; oc.height = H;
        var octx = oc.getContext("2d");
        octx.drawImage(img, 0, 0, W, H);
        var data = octx.getImageData(0, 0, W, H).data;
        var land = [];
        var N = 17000, inc = Math.PI * (3 - Math.sqrt(5));
        for (var i = 0; i < N; i++) {
          var y = 1 - (i / (N - 1)) * 2;
          var rad = Math.sqrt(Math.max(0, 1 - y * y));
          var phi = i * inc;
          var x = Math.cos(phi) * rad, z = Math.sin(phi) * rad;
          if (Math.abs(y) > 0.97) continue; // trim poles
          var lat = Math.asin(y), lon = Math.atan2(z, x);
          var px = Math.min(W - 1, Math.max(0, Math.floor(((lon + Math.PI) / (2 * Math.PI)) * W)));
          var py = Math.min(H - 1, Math.max(0, Math.floor(((Math.PI / 2 - lat) / Math.PI) * H)));
          var idx = (py * W + px) * 4;
          var r = data[idx], g = data[idx + 1], b = data[idx + 2], a = data[idx + 3];
          if (a < 10) continue;
          var isOcean = b > r + 6 && b >= g; // blue-dominant = water
          if (isOcean) continue;
          var latDeg = (lat * 180) / Math.PI, lonDeg = (lon * 180) / Math.PI;
          var vn = pointInPoly(lonDeg, latDeg, vnPoly);
          land.push({ x: x, y: y, z: z, vn: vn });
        }
        // Dense Vietnam sampling so the S-shape reads as ONE solid red strip.
        // We intentionally do NOT test the texture colour here: central Vietnam
        // is narrower than a single texture pixel and gets mis-read as ocean,
        // which left a gap in the middle. Every point inside the VN polygon is
        // forced red, giving a continuous strip.
        for (var latD = 7.5; latD <= 24; latD += 0.3) {
          for (var lonD = 101; lonD <= 111; lonD += 0.3) {
            if (!pointInPoly(lonD, latD, vnPoly)) continue;
            var la = (latD * Math.PI) / 180, lo = (lonD * Math.PI) / 180;
            land.push({ x: Math.cos(la) * Math.cos(lo), y: Math.sin(la), z: Math.cos(la) * Math.sin(lo), vn: true });
          }
        }
        if (land.length > 300) self.landPts = land;
      } catch (e) {
        // getImageData taints on file:// — keep the sparkle fallback.
        // Serve over http (or GitHub Pages) to see the real land map.
      }
    };
    img.onerror = function () {};
    img.src = "earth-marble.jpg";
  };

  Globe.prototype.select = function (i) {
    this.selected = i;
    showCard(i);
  };
  Globe.prototype.deselect = function () {
    this.selected = null;
  };

  Globe.prototype.loop = function (t) {
    var dt = Math.min(48, t - this.last); this.last = t;
    var cv = this.canvasEl, stage = this.stageEl;
    if (cv && stage) {
      var w = stage.clientWidth, h = stage.clientHeight;
      if (w > 0) {
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
        var ctx = cv.getContext("2d");
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        var cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.30, S = Math.min(w, h);
        var active = this.selected != null;
        var dim = active ? 0.32 : 1;
        if (!active && !this.frozen && t > this._holdUntil) this.yaw += 0.00056 * dt;

        var tilt = -0.34, cT = Math.cos(tilt), sT = Math.sin(tilt);
        var cY = Math.cos(this.yaw), sY = Math.sin(this.yaw);
        var proj = function (x, y, z) {
          var x1 = x * cY + z * sY;
          var z1 = -x * sY + z * cY;
          var y1 = y * cT - z1 * sT;
          var z2 = y * sT + z1 * cT;
          return { sx: cx - x1 * R, sy: cy - y1 * R, dep: (z2 + 1) / 2 };
        };

        // atmosphere ring
        ctx.save();
        ctx.globalAlpha = 0.55 * dim;
        ctx.shadowColor = "#8B63F4"; ctx.shadowBlur = 28;
        ctx.strokeStyle = "rgba(170,140,255,0.4)"; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.2832); ctx.stroke();
        ctx.restore();

        var hasLand = !!this.landPts;
        var gA = hasLand ? 0.4 : 1;
        var drawCurve = function (getPt, steps) {
          var prev = null;
          for (var i = 0; i <= steps; i++) {
            var p = getPt(i / steps);
            var q = proj(p.x, p.y, p.z);
            if (prev) {
              var d = (prev.dep + q.dep) / 2;
              ctx.globalAlpha = (0.05 + 0.42 * d) * dim * gA;
              ctx.strokeStyle = d > 0.5 ? "#9E86E8" : "#4C3F86";
              ctx.lineWidth = 0.5 + 0.7 * d;
              ctx.beginPath(); ctx.moveTo(prev.sx, prev.sy); ctx.lineTo(q.sx, q.sy); ctx.stroke();
            }
            prev = q;
          }
        };
        var NM = 12;
        for (var m = 0; m < NM; m++) {
          var lon = (m / NM) * Math.PI * 2, cl = Math.cos(lon), sl = Math.sin(lon);
          (function (cl, sl) {
            drawCurve(function (tt) { var lat = -Math.PI / 2 + tt * Math.PI, r = Math.cos(lat); return { x: r * cl, y: Math.sin(lat), z: r * sl }; }, 34);
          })(cl, sl);
        }
        var NP = 7;
        for (var pI = 1; pI < NP; pI++) {
          var lat0 = -Math.PI / 2 + (pI / NP) * Math.PI, r0 = Math.cos(lat0), yy = Math.sin(lat0);
          (function (r0, yy) {
            drawCurve(function (tt) { var lon = tt * Math.PI * 2; return { x: r0 * Math.cos(lon), y: yy, z: r0 * Math.sin(lon) }; }, 46);
          })(r0, yy);
        }

        if (hasLand) {
          var lp = this.landPts;
          for (var k = 0; k < lp.length; k++) {
            var P = lp[k], q = proj(P.x, P.y, P.z);
            if (q.dep < 0.5) continue; // only front hemisphere
            var f = (q.dep - 0.5) * 2; // 0..1
            if (P.vn) {
              ctx.save();
              ctx.globalAlpha = (0.85 + 0.15 * f) * dim;
              ctx.shadowColor = "#FF3B3B"; ctx.shadowBlur = 7;
              ctx.fillStyle = "#FF4D4D";
              ctx.beginPath(); ctx.arc(q.sx, q.sy, 1.0 + 1.0 * f, 0, 6.2832); ctx.fill();
              ctx.restore();
            } else {
              ctx.globalAlpha = (0.32 + 0.6 * f) * dim;
              ctx.fillStyle = f > 0.5 ? "#D8C9FF" : "#9F86E8";
              ctx.beginPath(); ctx.arc(q.sx, q.sy, 0.55 + 0.85 * f, 0, 6.2832); ctx.fill();
            }
          }
          // Hoàng Sa & Trường Sa markers
          ctx.save();
          ctx.shadowColor = "#FFC53D"; ctx.shadowBlur = 11;
          for (var mi = 0; mi < this._marks.length; mi++) {
            var mk = this._marks[mi], qm = proj(mk.x, mk.y, mk.z);
            if (qm.dep < 0.5) continue;
            var fm = (qm.dep - 0.5) * 2;
            ctx.globalAlpha = (0.75 + 0.25 * fm) * dim;
            ctx.fillStyle = "#FFD24D";
            ctx.beginPath(); ctx.arc(qm.sx, qm.sy, 2.7 + 1.4 * fm, 0, 6.2832); ctx.fill();
          }
          ctx.restore();
          ctx.globalAlpha = 1;
        } else {
          // fallback sparkle field while map loads
          for (var kk = 0; kk < this.pts.length; kk += 2) {
            var sp = this.pts[kk], qs = proj(sp.x, sp.y, sp.z);
            if (qs.dep < 0.34) continue;
            ctx.globalAlpha = (0.14 + 0.6 * qs.dep) * dim;
            ctx.fillStyle = qs.dep > 0.62 ? "#E4DAFF" : "#8B7BD0";
            ctx.beginPath(); ctx.arc(qs.sx, qs.sy, 0.5 + 1.1 * qs.dep, 0, 6.2832); ctx.fill();
          }
        }
        ctx.globalAlpha = 1;

        // orbiting nodes
        var move = !active && !this.frozen;
        for (var ni = 0; ni < this._nodes.length; ni++) {
          var n = this._nodes[ni];
          if (move) n.a += n.speed * dt * 0.001;
          var nx = cx + Math.cos(n.a) * S * n.rx;
          var ny = cy + Math.sin(n.a) * S * n.ry;
          var depth = Math.sin(n.a);
          var tnorm = (depth + 1) / 2;
          var isSel = this.selected === n.i;
          n.el.style.left = nx + "px";
          n.el.style.top = ny + "px";
          n.el.style.transform = "translate(-50%,-50%) scale(" + (0.82 + 0.26 * tnorm) + ")";
          n.el.style.opacity = active ? (isSel ? 1 : 0.25) : (0.5 + 0.5 * tnorm);
          n.el.style.zIndex = depth > 0 ? 8 : 2;
        }

        // Vietnam marker follows the globe
        if (this.vnEl && this.landPts) {
          var qv = proj(this._vnVec.x, this._vnVec.y, this._vnVec.z);
          if (!active && qv.dep > 0.54) {
            var fv = (qv.dep - 0.5) * 2;
            this.vnEl.style.display = "flex";
            this.vnEl.style.left = qv.sx + "px";
            this.vnEl.style.top = qv.sy + "px";
            this.vnEl.style.opacity = Math.min(1, 0.35 + fv);
          } else {
            this.vnEl.style.display = "none";
          }
        }
      }
    }
    this.raf = requestAnimationFrame(this.loop);
  };

  /* ============================================================
     INFO CARD
     ============================================================ */
  var cardEl = document.getElementById("info-card");
  var globe; // set in init

  function showCard(index) {
    if (!cardEl) return;
    var node = nodeAt(index);
    document.getElementById("info-icon-img").src = node.icon;
    document.getElementById("info-kind").textContent = node.kind;
    document.getElementById("info-title").textContent = node.title;
    document.getElementById("info-desc").textContent = node.desc;
    document.getElementById("info-link").setAttribute("href", node.href);
    cardEl.hidden = false;
    // re-trigger the cardIn animation each open
    cardEl.style.animation = "none";
    void cardEl.offsetWidth;
    cardEl.style.animation = "";
  }
  function closeCard() {
    if (cardEl) cardEl.hidden = true;
    if (globe) globe.deselect();
  }

  /* ============================================================
     SCROLL REVEAL + CARD HOVER LIFT
     ============================================================ */
  function initReveal() {
    var items = document.querySelectorAll("[data-reveal]");
    items.forEach(function (el) {
      el.style.opacity = "0";
      el.style.transform = "translateY(26px)";
      el.style.transition = "opacity .7s ease, transform .7s ease";
    });
    if (!("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.style.opacity = "1"; el.style.transform = "none"; });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.style.opacity = "1";
          en.target.style.transform = "none";
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });

    // card hover lift
    document.querySelectorAll("[data-card]").forEach(function (el) {
      el.addEventListener("mouseenter", function () {
        el.style.transform = "translateY(-5px)";
        el.style.background = "rgba(255,255,255,.06)";
      });
      el.addEventListener("mouseleave", function () {
        el.style.transform = "none";
        el.style.background = "";
      });
    });
  }

  /* ============================================================
     MOBILE MENU
     ============================================================ */
  function initMenu() {
    var toggle = document.getElementById("menu-toggle");
    var nav = document.getElementById("primary-nav");
    if (!toggle || !nav) return;
    var setOpen = function (open) {
      nav.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Đóng menu" : "Mở menu");
    };
    toggle.addEventListener("click", function () {
      setOpen(!nav.classList.contains("is-open"));
    });
    // close when a nav link is tapped
    nav.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { setOpen(false); });
    });
    // close on outside click
    document.addEventListener("click", function (e) {
      if (!nav.classList.contains("is-open")) return;
      if (nav.contains(e.target) || toggle.contains(e.target)) return;
      setOpen(false);
    });
  }

  /* ============================================================
     LANGUAGE (VI / EN)
     ============================================================ */
  var I18N = {
    vi: {
      _title: "VCyber — Kiến tạo giải pháp bảo mật & phần mềm đột phá",
      nav_home: "Trang chủ", nav_products: "Sản phẩm", nav_services: "Dịch vụ",
      nav_about: "Giới thiệu", nav_contact: "Liên hệ", cta_contact: "Liên hệ ngay",
      hero_eyebrow: "BẢO MẬT · PHẦN MỀM · AI & BLOCKCHAIN",
      hero_title: "Kiến tạo giải pháp bảo mật & phần mềm đột phá cho doanh nghiệp",
      hero_sub: "VCyber xây dựng những giải pháp công nghệ mạnh mẽ, giúp doanh nghiệp bứt phá trong kỷ nguyên số và vững vàng trước mọi thách thức an ninh mạng.",
      hero_cta1: "Bắt đầu dự án", hero_cta2: "Khám phá dịch vụ",
      node_0: "Bảo mật", node_1: "Web & Mobile", node_2: "ERP", node_3: "AI & Blockchain",
      node_4: "Nhãn Điện Tử", node_5: "OKI", node_6: "OKA", node_7: "Tinh Hoa Việt",
      vn_marker: "VIỆT NAM", learn_more: "Tìm hiểu thêm",
      globe_hint: "Chạm vào các điểm sáng để khám phá dịch vụ",
      stat_1: "Kinh nghiệm chuyên gia", stat_2: "Cam kết bảo mật",
      stat_3: "Quy trình khép kín", stat_4: "Hỗ trợ kỹ thuật",
      security_h2: 'Dữ liệu số của doanh nghiệp<br>đảm bảo <span class="text-grad-purple">100% tính bảo mật</span>',
      security_p: "VCyber đồng hành xuyên suốt cùng doanh nghiệp trong quá trình chuyển đổi số an toàn — từ đánh giá an ninh, xây dựng phần mềm bảo mật tương thích đến giám sát 24/7.",
      services_eyebrow: "// DỊCH VỤ", services_title: "Công nghệ tiên phong",
      services_lead: "Giải pháp toàn diện cho hành trình số hóa an toàn.",
      svc1_t: "Bảo mật & An toàn dữ liệu số", svc1_d: "Từ đánh giá an ninh đến giám sát 24/7, chúng tôi bảo vệ tài sản số của bạn trước mọi thách thức an ninh mạng.",
      svc2_t: "Phát triển Web & Mobile", svc2_d: "Ứng dụng hiệu suất cao, ưu tiên trải nghiệm người dùng và khả năng mở rộng linh hoạt trên nền tảng bảo mật.",
      svc3_t: "Phần mềm doanh nghiệp & ERP", svc3_d: "Tối ưu hóa quy trình nội bộ, CRM và hệ thống vận hành thông qua tích hợp thông minh, nâng cao chất lượng đầu vào/ra.",
      svc4_t: "Giải pháp AI & Blockchain", svc4_d: "Tích hợp AI/LLM để tự động hóa tác vụ và phát triển dApps, Smart Contracts minh bạch và đột phá.",
      products_eyebrow: "// SẢN PHẨM", products_title: "Sản phẩm tiêu biểu", see_more: "Xem thêm",
      prod_badge: "★ NỔI BẬT",
      prod1_t: "Nhãn Điện Tử Quốc Gia", prod1_d: "VCyber là đối tác tin cậy xây dựng và vận hành hệ thống nhãn điện tử quốc gia — số hóa thông tin hàng hóa, tuân thủ pháp luật và minh bạch nguồn gốc sản phẩm.",
      prod2_t: "OKI — Chat Bảo Mật", prod2_d: "Giải pháp giao tiếp nội bộ đặc biệt cho doanh nghiệp, nơi khách hàng hoàn toàn tự quản lý nội dung trò chuyện và dữ liệu của mình.",
      prod3_t: "OKA — Cloud Storage", prod3_d: "Lưu trữ đám mây thế hệ mới với mã hóa đầu cuối, đảm bảo tính toàn vẹn và quyền riêng tư tuyệt đối cho tài liệu doanh nghiệp.",
      about_eyebrow: "// GIỚI THIỆU", why_title: "Tại sao lại chọn VCyber?",
      why_banner: "Nơi sản phẩm công nghệ giải quyết nỗi lo về bảo mật!",
      why1_t: "Chuyên môn An ninh mạng",
      why1_d: '<a class="accent" href="https://ducnha.work" target="_blank" rel="noopener">Tiến sĩ Nguyễn Đình Đức Nhã</a> trực tiếp tham gia xây dựng sản phẩm cùng các cộng sự hàng đầu trong lĩnh vực Khoa học máy tính.',
      why2_t: "Lấy khách hàng làm trung tâm",
      why2_d: '<span class="accent">VCyber</span> lắng nghe khó khăn của khách hàng trong quản lý dữ liệu, từ đó cung cấp giải pháp phù hợp với mức chi phí tối ưu nhất.',
      why3_t: "Đổi mới liên tục",
      why3_d: 'Đội ngũ <span class="accent">VCyber</span> không ngừng tham gia các dự án khoa học quốc tế về an ninh mạng và kỹ thuật phần mềm để cập nhật kiến thức mới nhất.',
      ceo_quote: "Đích đến cuối cùng là sự ra đời của VCyber — nơi tận dụng tri thức để giúp doanh nghiệp Việt bứt phá hiệu suất và bảo mật thông tin.",
      ceo_name: '<a class="accent" href="https://ducnha.work" target="_blank" rel="noopener">Tiến sĩ Nguyễn Đình Đức Nhã</a>',
      ceo_role: "CEO & Chuyên gia An ninh mạng",
      eco_lead: "Khám phá Hệ sinh thái Công nghệ từ VCyber", eco_feature: "NHÃN ĐIỆN TỬ QUỐC GIA",
      footer_location: "Hà Nội, Việt Nam", footer_copy: "© 2026 VCyber. Thiết kế bởi VCyber."
    },
    en: {
      _title: "VCyber — Building breakthrough security & software solutions",
      nav_home: "Home", nav_products: "Products", nav_services: "Services",
      nav_about: "About", nav_contact: "Contact", cta_contact: "Contact now",
      hero_eyebrow: "SECURITY · SOFTWARE · AI & BLOCKCHAIN",
      hero_title: "Building breakthrough security & software solutions for enterprises",
      hero_sub: "VCyber builds powerful technology solutions that help businesses break through in the digital era and stay resilient against every cybersecurity challenge.",
      hero_cta1: "Start a project", hero_cta2: "Explore services",
      node_0: "Security", node_1: "Web & Mobile", node_2: "ERP", node_3: "AI & Blockchain",
      node_4: "E-Label", node_5: "OKI", node_6: "OKA", node_7: "Tinh Hoa Việt",
      vn_marker: "VIETNAM", learn_more: "Learn more",
      globe_hint: "Tap the glowing points to explore our services",
      stat_1: "Expert experience", stat_2: "Security commitment",
      stat_3: "End-to-end process", stat_4: "Technical support",
      security_h2: 'Your business’s digital data is<br><span class="text-grad-purple">100% secured</span>',
      security_p: "VCyber accompanies businesses throughout a safe digital transformation — from security assessment and building compatible secure software to 24/7 monitoring.",
      services_eyebrow: "// SERVICES", services_title: "Pioneering technology",
      services_lead: "Comprehensive solutions for a safe digitalization journey.",
      svc1_t: "Security & digital data safety", svc1_d: "From security assessment to 24/7 monitoring, we protect your digital assets against every cybersecurity threat.",
      svc2_t: "Web & Mobile development", svc2_d: "High-performance applications that prioritize user experience and flexible scalability on a secure foundation.",
      svc3_t: "Enterprise software & ERP", svc3_d: "Optimize internal processes, CRM and operations through smart integration, improving input/output quality.",
      svc4_t: "AI & Blockchain solutions", svc4_d: "Integrate AI/LLM to automate tasks and build transparent, breakthrough dApps and smart contracts.",
      products_eyebrow: "// PRODUCTS", products_title: "Featured products", see_more: "See more",
      prod_badge: "★ FEATURED",
      prod1_t: "National E-Label", prod1_d: "VCyber is a trusted partner building and operating the national e-label system — digitizing product information, ensuring legal compliance and transparent product origin.",
      prod2_t: "OKI — Secure Chat", prod2_d: "A dedicated internal communication solution for enterprises, where customers fully control their own chat content and data.",
      prod3_t: "OKA — Cloud Storage", prod3_d: "A next-generation cloud storage with end-to-end encryption, ensuring absolute integrity and privacy for enterprise documents.",
      about_eyebrow: "// ABOUT", why_title: "Why choose VCyber?",
      why_banner: "Where technology products solve your security worries!",
      why1_t: "Cybersecurity expertise",
      why1_d: '<a class="accent" href="https://ducnha.work" target="_blank" rel="noopener">Dr. Nguyễn Đình Đức Nhã</a> directly takes part in building products alongside leading colleagues in Computer Science.',
      why2_t: "Customer-centric",
      why2_d: '<span class="accent">VCyber</span> listens to customers’ data-management challenges and delivers suitable solutions at the most optimal cost.',
      why3_t: "Continuous innovation",
      why3_d: 'The <span class="accent">VCyber</span> team continuously joins international scientific projects in cybersecurity and software engineering to keep up with the latest knowledge.',
      ceo_quote: "The ultimate destination is the birth of VCyber — where knowledge is harnessed to help Vietnamese enterprises break through in performance and information security.",
      ceo_name: '<a class="accent" href="https://ducnha.work" target="_blank" rel="noopener">Dr. Nguyễn Đình Đức Nhã</a>',
      ceo_role: "CEO & Cybersecurity Expert",
      eco_lead: "Explore VCyber’s Technology Ecosystem", eco_feature: "NATIONAL E-LABEL",
      footer_location: "Hanoi, Vietnam", footer_copy: "© 2026 VCyber. Designed by VCyber."
    }
  };

  function applyLang(lang) {
    if (lang !== "vi" && lang !== "en") lang = "vi";
    currentLang = lang;
    var dict = I18N[lang];

    document.documentElement.lang = lang;
    if (dict._title) document.title = dict._title;

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var v = dict[el.getAttribute("data-i18n")];
      if (v != null) el.textContent = v;
    });
    document.querySelectorAll("[data-i18n-html]").forEach(function (el) {
      var v = dict[el.getAttribute("data-i18n-html")];
      if (v != null) el.innerHTML = v;
    });

    // highlight the active option in the VI/EN pill
    document.querySelectorAll(".lang-btn [data-lang-opt]").forEach(function (el) {
      el.classList.toggle("is-off", el.getAttribute("data-lang-opt") !== lang);
    });

    // re-render an open info card in the new language
    if (globe && globe.selected != null) showCard(globe.selected);

    try { localStorage.setItem("vc_lang", lang); } catch (e) {}
  }

  function initLang() {
    var saved = "vi";
    try { saved = localStorage.getItem("vc_lang") || "vi"; } catch (e) {}
    // allow ?lang=en / ?lang=vi to override (handy for deep links)
    try {
      var m = location.search.match(/[?&]lang=(vi|en)/);
      if (m) saved = m[1];
    } catch (e) {}
    applyLang(saved);
    var btn = document.getElementById("lang-btn");
    if (btn) {
      btn.addEventListener("click", function () {
        applyLang(currentLang === "vi" ? "en" : "vi");
      });
    }
  }

  /* ============================================================
     INIT
     ============================================================ */
  function init() {
    var closeBtn = document.getElementById("info-close");
    if (closeBtn) closeBtn.addEventListener("click", closeCard);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeCard();
    });

    globe = new Globe();
    globe.start();
    initReveal();
    initMenu();
    initLang();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
