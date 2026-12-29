/* قسم التحويلات — هالو روم باي (إضافة فوق لوحة المالك، مش بتلمس أي قسم قديم) */
(function () {
  var SB = "https://odevgisxngsbmmaekxgt.supabase.co";
  var KEY = "sb_publishable_BJr8H37bZc4XpYun1rZfxw_Micf-D0M";
  var started = false;

  function el(html) { var d = document.createElement("div"); d.innerHTML = html.trim(); return d.firstElementChild; }
  function ago(ts) { if (!ts) return "ولا مرة"; var s = Math.floor((Date.now() - new Date(ts).getTime()) / 1000); if (s < 60) return "قبل " + s + " ثانية"; var m = Math.floor(s / 60); if (m < 60) return "قبل " + m + " دقيقة"; var h = Math.floor(m / 60); if (h < 24) return "قبل " + h + " ساعة"; return "قبل " + Math.floor(h / 24) + " يوم"; }
  function client() { return window.sb || (window.supabase && window.supabase.createClient(SB, KEY)); }

  function build() {
    var card = el(`
<div class="card" id="payCard">
  <h2><span class="dot"></span> التحويلات (فودافون كاش)</h2>
  <p class="muted" style="margin-top:-4px">كل تحويل بيوصل على شريحة الخدمة بيتطابق لوحده، واللي مش مطابق بيستنى مراجعتك.</p>

  <div class="grid" style="margin-top:10px">
    <div><label>حالة الخدمة</label><div id="payService" style="font-weight:800;font-size:15px">—</div><div class="muted" id="payLastSeen"></div></div>
    <div><label>محصّل النهاردة</label><div id="payToday" style="font-weight:800;font-size:15px">—</div></div>
    <div><label>مستنية مراجعة</label><div id="paySusp" style="font-weight:800;font-size:15px;color:#b45309">—</div></div>
    <div><label>رصيد الخط</label><div id="payBal" style="font-weight:800;font-size:15px">—</div><div class="muted" id="payBalAt"></div></div>
  </div>

  <div class="row" style="margin-top:14px;gap:8px;flex-wrap:wrap">
    <button id="payRefresh" class="soft">تحديث</button>
    <span class="muted" style="align-self:center">الجهاز:</span>
    <span id="payDev" style="font-weight:700">—</span>
    <button id="payNewDev" class="soft" style="margin-inline-start:auto">إنشاء توكن جهاز جديد</button>
  </div>
  <div id="payTokenBox" class="muted" style="display:none;margin-top:8px;background:#f6f8ff;border-radius:10px;padding:10px">
    <div>الصق التوكن ده في تطبيق Collector مرة واحدة:</div>
    <div id="payTokenVal" style="font-family:ui-monospace,monospace;word-break:break-all;font-weight:800;color:#1b4bd8;margin-top:4px"></div>
  </div>

  <div class="row" style="margin-top:14px;gap:6px;flex-wrap:wrap">
    <button class="soft pay-filter" data-f="all" style="background:#eaf0ff;color:#2f6bff">الكل</button>
    <button class="soft pay-filter" data-f="suspicious">مراجعة</button>
    <button class="soft pay-filter" data-f="new">مفيش طلب</button>
    <button class="soft pay-filter" data-f="used">مدفوع</button>
  </div>

  <div id="payRows" style="margin-top:10px;overflow-x:auto"></div>
</div>`);
    return card;
  }

  var all = [], filter = "all", card;

  function pill(t) {
    if (t.status === "used") return '<span style="background:#e8f7ee;color:#0f9d58;padding:3px 8px;border-radius:20px;font-size:11px;font-weight:800">مدفوع</span>';
    if (t.status === "suspicious") return '<span style="background:#fef3c7;color:#b45309;padding:3px 8px;border-radius:20px;font-size:11px;font-weight:800">مراجعة</span>';
    if (t.status === "rejected") return '<span style="background:#fee2e2;color:#b91c1c;padding:3px 8px;border-radius:20px;font-size:11px;font-weight:800">مرفوض</span>';
    return '<span style="background:#f1f5f9;color:#64748b;padding:3px 8px;border-radius:20px;font-size:11px;font-weight:800">مفيش طلب</span>';
  }
  function render() {
    var list = all.filter(function (t) { return filter === "all" || t.status === filter; });
    var box = card.querySelector("#payRows");
    if (!list.length) { box.innerHTML = '<div class="muted" style="padding:16px;text-align:center">مفيش تحويلات</div>'; return; }
    var rows = list.map(function (t) {
      var d = new Date(t.received_at);
      var when = d.toLocaleString("ar-EG", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" });
      var act = t.status === "used" ? "—" :
        '<button class="soft pay-ok" data-id="' + t.id + '" style="color:#0f9d58;border-color:#86efac">اعتماد</button> ' +
        '<button class="soft pay-no" data-id="' + t.id + '" style="color:#b91c1c;border-color:#fca5a5">رفض</button>';
      return '<tr><td>' + when + '</td><td style="direction:ltr;text-align:right">' + (t.sender_phone || "—") + '</td><td><b>' + t.amount + '</b></td>' +
        '<td style="direction:ltr;text-align:right">' + (t.order_code || "—") + '</td><td>' + (t.balance_after != null ? t.balance_after : "—") + '</td>' +
        '<td>' + pill(t) + '</td><td>' + act + '</td></tr>';
    }).join("");
    box.innerHTML = '<table><thead><tr><th>الوقت</th><th>من رقم</th><th>المبلغ</th><th>الطلب</th><th>الرصيد</th><th>الحالة</th><th>إجراء</th></tr></thead><tbody>' + rows + '</tbody></table>';
  }

  async function load() {
    if (!card) return;
    var sb = client(); if (!sb) return;
    try {
      var r = await sb.rpc("pay_admin_overview");
      var ov = r.data;
      if (r.error || !ov || ov.ok === false) { card.querySelector("#payService").textContent = "مش قادر أقرأ الحالة"; return; }
      var up = !!ov.service_up;
      card.querySelector("#payService").innerHTML = up
        ? '<span style="color:#0f9d58">شغالة ✓</span>' : '<span style="color:#b91c1c">واقفة</span>';
      card.querySelector("#payLastSeen").textContent = ov.last_seen_at ? ("آخر إشارة " + ago(ov.last_seen_at)) : "مفيش جهاز متصل";
      card.querySelector("#payToday").textContent = (ov.collected_today || 0) + " ج.م";
      card.querySelector("#paySusp").textContent = (ov.suspicious_count || 0);
      var line = (ov.lines && ov.lines[0]) || null;
      card.querySelector("#payBal").textContent = line && line.balance != null ? line.balance + " ج.م" : "—";
      card.querySelector("#payBalAt").textContent = line && line.balance_at ? ("آخر تحديث " + ago(line.balance_at)) : "";
      var dev = (ov.devices && ov.devices[0]) || null;
      card.querySelector("#payDev").textContent = dev ? (dev.label + " — " + ago(dev.last_seen_at)) : "مفيش جهاز مسجل";
      var t = await sb.rpc("pay_admin_transfers", { p_limit: 100 });
      if (!t.error && t.data && t.data.ok) { all = t.data.transfers || []; render(); }
    } catch (e) { }
  }

  async function review(id, action) {
    var sb = client();
    var r = await sb.rpc("pay_admin_review", { p_transfer: id, p_action: action, p_room: null });
    if (r.error || !r.data || r.data.ok === false) {
      var why = (r.data && r.data.error) || (r.error && r.error.message) || "خطأ";
      if (why === "need_room") alert("التحويل ده مفيش له طلب مطابق. لازم تحدد البيت من شاشة الأعضاء الأول.");
      else alert("مش عارف أنفّذ: " + why);
      return;
    }
    load();
  }

  function mount() {
    if (started) return; started = true;
    if (document.getElementById("payCard")) return;
    var panel = document.getElementById("panel");
    if (!panel) { started = false; return; }
    card = build();
    panel.insertBefore(card, panel.firstElementChild);
    card.querySelector("#payRefresh").onclick = load;
    card.querySelectorAll(".pay-filter").forEach(function (b) {
      b.onclick = function () {
        card.querySelectorAll(".pay-filter").forEach(function (x) { x.style.background = ""; x.style.color = ""; });
        b.style.background = "#eaf0ff"; b.style.color = "#2f6bff";
        filter = b.getAttribute("data-f"); render();
      };
    });
    card.addEventListener("click", function (ev) {
      var ok = ev.target.getAttribute && ev.target.getAttribute("data-id");
      if (ev.target.classList.contains("pay-ok")) { ev.target.disabled = true; review(ok, "approve"); }
      if (ev.target.classList.contains("pay-no")) { ev.target.disabled = true; review(ok, "reject"); }
    });
    card.querySelector("#payNewDev").onclick = async function () {
      if (!confirm("إنشاء توكن جهاز جديد؟ القديم هيفضل شغال.")) return;
      var sb = client();
      var r = await sb.rpc("pay_device_create", { p_label: "collector", p_line: "01069467717" });
      if (r.error || !r.data || r.data.ok === false) { alert("فشل: " + ((r.data && r.data.error) || (r.error && r.error.message) || "")); return; }
      var box = card.querySelector("#payTokenBox");
      box.style.display = "block";
      card.querySelector("#payTokenVal").textContent = r.data.token;
    };
    load();
    setInterval(load, 30000);
  }

  // بنستنى لحد ما لوحة المالك تظهر بعد تسجيل الدخول
  var iv = setInterval(function () {
    var p = document.getElementById("panel");
    if (p && !p.classList.contains("hide")) { mount(); clearInterval(iv); }
  }, 800);
})();

/* تحميل قسم الأجهزة والباقات والاشتراكات (ملف منفصل) */
(function () {
  function go() {
    if (document.getElementById("paySec2")) return;
    var s = document.createElement("script");
    s.id = "paySec2";
    s.src = "pay-section2.js?v=1";
    document.body.appendChild(s);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(go, 800); });
  else setTimeout(go, 800);
})();
