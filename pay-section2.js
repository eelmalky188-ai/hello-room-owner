/* هالو روم — أجهزة المحصّل + الباقات والأسعار + الاشتراكات (إضافة جوه لوحة المالك) */
(function () {
  var SB = "https://odevgisxngsbmmaekxgt.supabase.co";
  var KEY = "sb_publishable_BJr8H37bZc4XpYun1rZfxw_Micf-D0M";
  function el(h) { var d = document.createElement("div"); d.innerHTML = h.trim(); return d.firstElementChild; }
  function ago(ts) { if (!ts) return "ولا مرة"; var s = Math.floor((Date.now() - new Date(ts).getTime()) / 1000);
    if (s < 60) return "قبل " + s + " ثانية"; var m = Math.floor(s / 60);
    if (m < 60) return "قبل " + m + " دقيقة"; var h = Math.floor(m / 60);
    if (h < 24) return "قبل " + h + " ساعة"; return "قبل " + Math.floor(h / 24) + " يوم"; }
  function client() { return window.sb || (window.supabase && window.supabase.createClient(SB, KEY)); }
  function money(n) { return (n == null ? "—" : Number(n).toLocaleString("ar-EG") + " ج"); }
  var PLAN = { basic: "أساسي", family: "عائلي", pro: "برو" };

  var devCard = el(`
<div class="card" id="payDevCard">
  <h2><span class="dot"></span> أجهزة المحصّل</h2>
  <p class="muted" style="margin-top:-4px">كل جهاز بيتسجل برقم موبايل وباسورد، ومن هنا تقدر تشوف حالته وتغيّر باسورده.</p>
  <div id="devRows" style="margin-top:10px"></div>
</div>`);

  var priceCard = el(`
<div class="card" id="payPriceCard">
  <h2><span class="dot"></span> الباقات والأسعار</h2>
  <p class="muted" style="margin-top:-4px">أي تعديل هنا بيظهر على صفحة الدفع وعلى التطبيق فورًا — مفيش سعر متخزن في الكود.</p>
  <div id="priceRows" style="margin-top:10px"></div>
</div>`);

  var subCard = el(`
<div class="card" id="paySubCard">
  <h2><span class="dot"></span> الاشتراكات</h2>
  <div id="subRows" style="margin-top:10px"></div>
</div>`);

  function statusPill(d) {
    var m = { online: ["متصل", "#e8f7ee", "#0f9d58"], idle: ["ساكت", "#fef3c7", "#b45309"],
              offline: ["مقفول", "#fee2e2", "#b91c1c"], stopped: ["موقوف", "#f1f5f9", "#64748b"] };
    var s = m[d.status] || ["—", "#f1f5f9", "#64748b"];
    return '<span style="background:' + s[1] + ';color:' + s[2] + ';padding:3px 8px;border-radius:20px;font-size:11px;font-weight:800">' + s[0] + "</span>";
  }

  function renderDevices(list) {
    var box = devCard.querySelector("#devRows");
    if (!list.length) { box.innerHTML = '<div class="muted" style="padding:14px;text-align:center">مفيش أجهزة مسجلة</div>'; return; }
    box.innerHTML = '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13px">' +
      '<tr style="text-align:right;color:#64748b;font-size:12px"><th style="padding:8px 6px">الرقم</th><th>الحالة</th><th>آخر إشارة</th><th>تحويلات</th><th>باسورد</th></tr>' +
      list.map(function (d) {
        return '<tr style="border-top:1px solid #eef2f9">' +
          '<td style="padding:10px 6px;font-weight:800">' + (d.phone || "—") + '</td>' +
          '<td>' + statusPill(d) + '</td>' +
          '<td class="muted">' + ago(d.last_seen_at) + '</td>' +
          '<td>' + (d.transfers || 0) + '</td>' +
          '<td><button class="soft" data-pw="' + d.id + '" style="padding:4px 10px;font-size:12px">' +
          (d.has_password ? "تغيير الباسورد" : "إنشاء باسورد") + '</button></td></tr>';
      }).join("") + '</table></div>';
    box.querySelectorAll("[data-pw]").forEach(function (b) {
      b.onclick = function () { setPassword(b.getAttribute("data-pw")); };
    });
  }

  function setPassword(id) {
    var pw = prompt("اكتب باسورد جديد للجهاز (6 حروف أو أرقام على الأقل):");
    if (!pw) return;
    if (pw.length < 6) { alert("الباسورد قصير — 6 على الأقل"); return; }
    client().rpc("pay_admin_set_password", { p_device_id: id, p_password: pw }).then(function (r) {
      var o = r.data || {};
      if (o.ok) { alert("اتغيّر ✓ — أي جلسة قديمة للجهاز ده اتلغت"); loadAll(); }
      else alert("مش قادر: " + (o.message_ar || o.error || (r && r.error && r.error.message) || "خطأ"));
    });
  }

  function renderPrices(list) {
    var box = priceCard.querySelector("#priceRows");
    box.innerHTML = '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13px">' +
      '<tr style="text-align:right;color:#64748b;font-size:12px"><th style="padding:8px 6px">الباقة</th><th>المدة</th><th>السعر</th><th>مفعّلة</th><th></th></tr>' +
      list.map(function (p) {
        var k = p.plan + "|" + p.months;
        return '<tr style="border-top:1px solid #eef2f9">' +
          '<td style="padding:8px 6px;font-weight:800">' + (PLAN[p.plan] || p.plan) + '</td>' +
          '<td>' + p.months + ' شهر</td>' +
          '<td><input data-amt="' + k + '" value="' + p.amount + '" style="width:90px;padding:6px;border:1px solid #e3e9f5;border-radius:8px;text-align:center"> ج</td>' +
          '<td><input type="checkbox" data-act="' + k + '"' + (p.active ? " checked" : "") + '></td>' +
          '<td><button class="soft" data-save="' + k + '" style="padding:4px 10px;font-size:12px">حفظ</button></td></tr>';
      }).join("") + '</table></div>';
    box.querySelectorAll("[data-save]").forEach(function (b) {
      b.onclick = function () {
        var k = b.getAttribute("data-save").split("|");
        var amt = box.querySelector('[data-amt="' + b.getAttribute("data-save") + '"]').value;
        var act = box.querySelector('[data-act="' + b.getAttribute("data-save") + '"]').checked;
        client().rpc("pay_admin_set_price", { p_plan: k[0], p_months: Number(k[1]), p_amount: Number(amt), p_active: act })
          .then(function (r) {
            var o = (r && r.data) || {};
            if (o.ok) { alert("اتحفظ ✓ — السعر الجديد ظاهر دلوقتي على صفحة الدفع"); loadAll(); return; }
            var why = o.message_ar || o.error || (r && r.error && r.error.message) || "خطأ غير معروف";
            alert("مش قادر: " + why);
          })
          .catch(function (e) { alert("مش قادر: " + (e && e.message ? e.message : e)); });
      };
    });
  }

  function renderSubs(list) {
    var box = subCard.querySelector("#subRows");
    if (!list.length) { box.innerHTML = '<div class="muted" style="padding:14px;text-align:center">مفيش اشتراكات</div>'; return; }
    box.innerHTML = '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13px">' +
      '<tr style="text-align:right;color:#64748b;font-size:12px"><th style="padding:8px 6px">الغرفة</th><th>الباقة</th><th>مدفوع لحد</th><th>الحالة</th></tr>' +
      list.map(function (r) {
        var until = r.paid_until ? new Date(r.paid_until).toLocaleDateString("ar-EG") : "—";
        return '<tr style="border-top:1px solid #eef2f9"><td style="padding:10px 6px;font-weight:800">' + (r.name || "—") + '</td>' +
          '<td>' + (PLAN[r.plan] || r.plan || "—") + '</td><td>' + until + '</td>' +
          '<td>' + (r.stopped ? '<span style="color:#64748b">موقوف</span>' : (r.active ? '<span style="color:#0f9d58;font-weight:800">شغال</span>' : '<span style="color:#b91c1c;font-weight:800">منتهي</span>')) + '</td></tr>';
      }).join("") + '</table></div>';
  }

  function loadAll() {
    var c = client(); if (!c) return;
    c.rpc("pay_admin_devices").then(function (r) { renderDevices((r.data && r.data.devices) || []); });
    c.rpc("pay_admin_plans").then(function (r) { renderPrices((r.data && r.data.plans) || []); });
    c.rpc("pay_admin_subscriptions", { p_limit: 100 }).then(function (r) { renderSubs((r.data && r.data.rooms) || []); });
  }

  function mount() {
    if (document.getElementById("payDevCard")) return;
    var host = document.getElementById("payCard");
    var anchor = host || document.querySelector("main") || document.body;
    if (host && host.parentNode) { host.parentNode.insertBefore(devCard, host.nextSibling);
      host.parentNode.insertBefore(priceCard, devCard.nextSibling);
      host.parentNode.insertBefore(subCard, priceCard.nextSibling); }
    else { anchor.appendChild(devCard); anchor.appendChild(priceCard); anchor.appendChild(subCard); }
    loadAll();
    setInterval(loadAll, 30000);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(mount, 1200); });
  else setTimeout(mount, 1200);
})();
