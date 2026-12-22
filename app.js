/* Madar accounting — simple: invoices with VAT, payments, profit summary. */
(function () {
  "use strict";
  var KEY = "madar_accounting_v1", LANG_KEY = "madar_lang";
  var lang = localStorage.getItem(LANG_KEY) || "ar";
  var T = {
    ar: {
      demoBar: "نسخة تجريبية — الفواتير والمدفوعات بيانات تجريبية ومحفوظة في متصفحك فقط",
      brandSub: "محاسبة وفواتير",
      nav_inv: "الفواتير", nav_sum: "الملخص",
      s_inv: "فواتير", s_sum: "ملخص",
      invTitle: "الفواتير", invSub: "كل فاتورة بعميلها وضريبتها والمتبقي عليها",
      sumTitle: "الملخص", sumSub: "المفوتر والمحصل والمصروفات والربح",
      newInvoice: "فاتورة جديدة", customer: "العميل", date: "التاريخ", dueDate: "الاستحقاق",
      item: "البند", qty: "الكمية", price: "السعر", subtotal: "قبل الضريبة", vat: "ضريبة ١٤٪",
      total: "الإجمالي", paid: "المدفوع", remaining: "المتبقي", status: "الحالة",
      pay: "تسجيل دفعة", amount: "المبلغ", method: "طريقة الدفع", cash: "كاش", bank: "تحويل", instapay: "إنستاباي",
      save: "حفظ", cancel: "إلغاء", addLine: "+ بند",
      invoiced: "إجمالي المفوتر", collected: "المحصل", outstanding: "المتبقي على العملاء",
      expenses: "المصروفات", profit: "الربح", invoices: "فواتير", unpaid: "غير مدفوعة",
      partial: "مدفوعة جزئيًا", paidFull: "مدفوعة", overdue: "متأخرة",
      reset: "رجّع البيانات التجريبية", confirmReset: "هترجع البيانات من الأول؟",
      foot: "نسخة تجريبية من مَدار. البيانات في المتصفح ده بس.", required: "اختار العميل والبند",
      noPay: "مفيش مدفوعات على الفاتورة دي.", details: "تفاصيل الفاتورة"
    },
    en: {
      demoBar: "Demo — invoices and payments are sample data, stored in your browser only",
      brandSub: "Accounting",
      nav_inv: "Invoices", nav_sum: "Summary",
      s_inv: "Invoices", s_sum: "Summary",
      invTitle: "Invoices", invSub: "Every invoice with its customer, VAT and balance",
      sumTitle: "Summary", sumSub: "Invoiced, collected, expenses and profit",
      newInvoice: "New invoice", customer: "Customer", date: "Date", dueDate: "Due",
      item: "Item", qty: "Qty", price: "Price", subtotal: "Subtotal", vat: "VAT 14%",
      total: "Total", paid: "Paid", remaining: "Remaining", status: "Status",
      pay: "Record payment", amount: "Amount", method: "Method", cash: "Cash", bank: "Transfer", instapay: "InstaPay",
      save: "Save", cancel: "Cancel", addLine: "+ line",
      invoiced: "Invoiced", collected: "Collected", outstanding: "Owed by customers",
      expenses: "Expenses", profit: "Profit", invoices: "invoices", unpaid: "Unpaid",
      partial: "Part paid", paidFull: "Paid", overdue: "Overdue",
      reset: "Reset demo data", confirmReset: "Reset the demo data?",
      foot: "A Madar demo. Data stays in this browser.", required: "Pick the customer and an item",
      noPay: "No payments on this invoice.", details: "Invoice details"
    }
  };
  function t(k) { return (T[lang] && T[lang][k]) || T.ar[k] || k; }
  function pick(o, f) { return !o ? "" : (lang === "en" ? (o[f + "_en"] || o[f + "_ar"] || "") : (o[f + "_ar"] || o[f + "_en"] || "")); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function uid(p) { return p + Math.random().toString(36).slice(2, 7); }
  function money(n) { var s = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(Math.round(n || 0)); return lang === "en" ? "EGP " + s : s + " ج.م"; }
  function todayISO() { return new Date().toISOString().slice(0, 10); }
  function shiftISO(n) { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }
  var MON_AR = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  var MON_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function fmtDate(iso) { var p = String(iso).split("-"); return p[2] + " " + (lang === "en" ? MON_EN[+p[1] - 1] : MON_AR[+p[1] - 1]); }
  var VAT = 0.14;

  var state;
  function load() { try { var r = localStorage.getItem(KEY); if (r) return JSON.parse(r); } catch (e) {} return JSON.parse(JSON.stringify(window.SEED)); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  state = load();
  function cust(id) { return state.customers.filter(function (c) { return c.id === id; })[0]; }
  function totals(inv) {
    var sub = inv.items.reduce(function (a, i) { return a + i.qty * i.price; }, 0);
    var paid = (inv.payments || []).reduce(function (a, p) { return a + p.amount; }, 0);
    return { sub: sub, vat: sub * VAT, total: sub * (1 + VAT), paid: paid, due: Math.max(0, sub * (1 + VAT) - paid) };
  }
  function status(inv) {
    var x = totals(inv);
    if (x.due <= 0.5) return "paidFull";
    if (inv.dueDate < todayISO()) return "overdue";
    return x.paid > 0 ? "partial" : "unpaid";
  }
  var PILL = { paidFull: "p-green", partial: "p-amber", unpaid: "p-gray", overdue: "p-red" };

  var IC = {
    inv: '<svg viewBox="0 0 24 24"><path d="M6 3.5h9l4 4V20a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20V5A1.5 1.5 0 0 1 6.5 3.5z"/><path d="M14.5 3.5V8h4.5M8.5 13h7M8.5 17h4.5"/></svg>',
    sum: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v9M9.6 10c0-1.2 1.1-1.9 2.4-1.9s2.4.7 2.4 1.9c0 2.6-4.8 1.4-4.8 4 0 1.2 1.1 1.9 2.4 1.9s2.4-.7 2.4-1.9"/></svg>'
  };
  var NAV = ["inv", "sum"];
  function paintChrome(route) {
    document.documentElement.lang = lang; document.documentElement.dir = lang === "en" ? "ltr" : "rtl";
    document.getElementById("demoBar").textContent = t("demoBar");
    document.getElementById("brandName").textContent = lang === "en" ? "Madar" : "مَدار";
    document.getElementById("brandSub").textContent = t("brandSub");
    document.getElementById("langBtn").textContent = lang === "en" ? "عربي" : "EN";
    document.getElementById("coName").textContent = lang === "en" ? state.firm_en : state.firm_ar;
    document.getElementById("side").innerHTML = NAV.map(function (k) { return '<a href="#/' + k + '"' + (k === route ? ' aria-current="page"' : "") + ">" + IC[k] + "<span>" + t("nav_" + k) + "</span></a>"; }).join("");
    document.getElementById("tabbar").innerHTML = NAV.map(function (k) { return '<a href="#/' + k + '"' + (k === route ? ' aria-current="page"' : "") + ">" + IC[k] + "<span>" + t("s_" + k) + "</span></a>"; }).join("");
  }
  function head(title, sub, actions) { return '<div class="phead"><div><h1>' + title + '</h1><p class="sub">' + sub + "</p></div>" + (actions ? '<div class="btn-row">' + actions + "</div>" : "") + "</div>"; }

  function viewInvoices() {
    var list = state.invoices.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var html = head(t("invTitle"), t("invSub"), '<button class="btn btn-primary btn-sm" data-action="new">' + t("newInvoice") + "</button>");
    html += '<div class="rows">' + list.map(function (i) {
      var c = cust(i.customerId), x = totals(i), st = status(i);
      return '<div class="row-card"><div class="who"><b>' + esc(i.no) + " · " + esc(pick(c, "name")) + "</b><span>" + fmtDate(i.date) + " · " + t("dueDate") + " " + fmtDate(i.dueDate) + " · " + money(x.total) + '</span></div>' +
        '<div class="end"><span class="pill ' + PILL[st] + '">' + t(st) + '</span><b class="amt mono"' + (x.due > 0 ? ' style="color:#b42318"' : "") + ">" + money(x.due) + "</b>" +
        (x.due > 0.5 ? '<button class="btn btn-sm btn-primary" data-action="pay" data-id="' + i.id + '">' + t("pay") + "</button>" : "") + "</div></div>";
    }).join("") + "</div>";
    html += '<p class="foot-note">' + t("foot") + ' · <button type="button" data-action="reset">' + t("reset") + "</button></p>";
    return html;
  }

  function viewSummary() {
    var invoiced = state.invoices.reduce(function (a, i) { return a + totals(i).total; }, 0);
    var collected = state.invoices.reduce(function (a, i) { return a + totals(i).paid; }, 0);
    var due = state.invoices.reduce(function (a, i) { return a + totals(i).due; }, 0);
    var exp = state.expenses.reduce(function (a, e) { return a + e.amount; }, 0);
    var html = head(t("sumTitle"), t("sumSub"));
    html += '<div class="grid g4">' +
      '<div class="kpi ink"><div class="lab">' + t("invoiced") + '</div><div class="val mono">' + money(invoiced) + "</div></div>" +
      '<div class="kpi good"><div class="lab">' + t("collected") + '</div><div class="val mono">' + money(collected) + "</div></div>" +
      '<div class="kpi bad"><div class="lab">' + t("outstanding") + '</div><div class="val mono">' + money(due) + "</div></div>" +
      '<div class="kpi"><div class="lab">' + t("expenses") + '</div><div class="val mono">' + money(exp) + "</div></div></div>";
    html += '<div class="grid g2" style="margin-top:12px">' +
      '<div class="kpi ' + (collected - exp >= 0 ? "good" : "bad") + '"><div class="lab">' + t("profit") + '</div><div class="val mono">' + money(collected - exp) + '</div><div class="note">' + t("collected") + " − " + t("expenses") + "</div></div>" +
      '<div class="kpi"><div class="lab">' + t("invoices") + '</div><div class="val mono">' + state.invoices.length + "</div></div></div>";
    html += '<div class="section"><h2>' + t("expenses") + '</h2><div class="rows">' + state.expenses.map(function (e) {
      return '<div class="row-card"><div class="who"><b>' + esc(pick(e, "desc")) + "</b><span>" + fmtDate(e.date) + '</span></div><div class="end"><b class="amt mono">' + money(e.amount) + "</b></div></div>";
    }).join("") + "</div></div>";
    return html;
  }

  function lineRow() {
    return '<div class="line" style="grid-template-columns:1fr 60px 90px 30px"><input name="desc" placeholder="' + t("item") + '"><input name="qty" type="number" min="1" step="1" value="1"><input name="price" type="number" min="0" step="1" value="0"><button type="button" class="rm" data-action="rm-line">✕</button></div>';
  }
  function recalc() {
    var sub = 0;
    Array.prototype.forEach.call(document.querySelectorAll("#ilines .line"), function (r) { sub += (+r.querySelector('[name="qty"]').value || 0) * (+r.querySelector('[name="price"]').value || 0); });
    var box = document.getElementById("itotals"); if (!box) return;
    box.innerHTML = "<div><span>" + t("subtotal") + '</span><b>' + money(sub) + '</b></div><div><span>' + t("vat") + '</span><b>' + money(sub * VAT) + '</b></div><div class="grand"><span>' + t("total") + "</span><b>" + money(sub * (1 + VAT)) + "</b></div>";
  }

  function openModal(html) { document.getElementById("modalCard").innerHTML = html; document.getElementById("modal").hidden = false; document.body.style.overflow = "hidden"; }
  function closeModal() { document.getElementById("modal").hidden = true; document.getElementById("modalCard").innerHTML = ""; document.body.style.overflow = ""; }

  function invoiceForm() {
    var opts = state.customers.map(function (c) { return '<option value="' + c.id + '">' + esc(pick(c, "name")) + "</option>"; }).join("");
    return '<div class="modal-head"><h2>' + t("newInvoice") + '</h2><button class="x" data-action="close">✕</button></div>' +
      '<form id="fi"><label class="field"><span>' + t("customer") + "</span><select name=\"customerId\">" + opts + "</select></label>" +
      '<div class="f2"><label class="field"><span>' + t("date") + '</span><input name="date" type="date" value="' + todayISO() + '"></label>' +
      '<label class="field"><span>' + t("dueDate") + '</span><input name="dueDate" type="date" value="' + shiftISO(14) + '"></label></div>' +
      '<div class="lines" id="ilines"><div class="lines-head"><span>' + t("item") + "</span><span>" + t("qty") + "</span><span>" + t("price") + '</span><span></span></div>' + lineRow() + '<button type="button" class="lines-add" data-action="add-line">' + t("addLine") + "</button></div>" +
      '<div class="totals" id="itotals"></div>' +
      '<div class="modal-foot"><button type="button" class="btn btn-ghost" data-action="close">' + t("cancel") + '</button><button class="btn btn-primary" type="submit">' + t("save") + "</button></div></form>";
  }
  function payForm(inv) {
    var x = totals(inv);
    return '<div class="modal-head"><h2>' + t("pay") + '</h2><button class="x" data-action="close">✕</button></div>' +
      '<form id="fp" data-inv="' + inv.id + '"><p class="small muted">' + esc(inv.no) + " · " + t("remaining") + ": <b>" + money(x.due) + "</b></p>" +
      '<label class="field"><span>' + t("amount") + '</span><input name="amount" type="number" min="1" step="1" value="' + Math.round(x.due) + '"></label>' +
      '<label class="field"><span>' + t("method") + '</span><select name="method"><option value="cash">' + t("cash") + '</option><option value="bank">' + t("bank") + '</option><option value="instapay">' + t("instapay") + "</option></select></label>" +
      '<div class="modal-foot"><button type="button" class="btn btn-ghost" data-action="close">' + t("cancel") + '</button><button class="btn btn-primary" type="submit">' + t("save") + "</button></div></form>";
  }

  var routes = { inv: viewInvoices, sum: viewSummary };
  function currentRoute() { var p = (location.hash || "#/inv").replace(/^#\/?/, "").split("/"); return routes[p[0]] ? p[0] : "inv"; }
  function render() { var r = currentRoute(); paintChrome(r); document.getElementById("app").innerHTML = routes[r](); recalc(); }

  document.addEventListener("click", function (e) {
    var el = e.target.closest("[data-action]"); if (!el) return;
    var a = el.getAttribute("data-action"), id = el.getAttribute("data-id");
    if (a === "close") { closeModal(); return; }
    if (a === "reset") { if (confirm(t("confirmReset"))) { state = JSON.parse(JSON.stringify(window.SEED)); save(); render(); } return; }
    if (a === "new") { openModal(invoiceForm()); recalc(); return; }
    if (a === "pay") { var inv = state.invoices.filter(function (i) { return i.id === id; })[0]; if (inv) openModal(payForm(inv)); return; }
    if (a === "add-line") { var host = document.getElementById("ilines"); var d = document.createElement("div"); d.innerHTML = lineRow(); host.insertBefore(d.firstChild, host.querySelector(".lines-add")); recalc(); return; }
    if (a === "rm-line") { var row = el.closest(".line"); var w = row.parentNode; row.remove(); if (!w.querySelector(".line")) { var d2 = document.createElement("div"); d2.innerHTML = lineRow(); w.insertBefore(d2.firstChild, w.querySelector(".lines-add")); } recalc(); return; }
  });
  document.addEventListener("input", function (e) { if (e.target.closest("#ilines")) recalc(); });

  document.addEventListener("submit", function (e) {
    if (e.target.id === "fi") {
      e.preventDefault();
      var fd = new FormData(e.target);
      var items = Array.prototype.map.call(document.querySelectorAll("#ilines .line"), function (r) {
        var d = r.querySelector('[name="desc"]').value.trim();
        return d ? { desc_ar: d, desc_en: d, qty: +r.querySelector('[name="qty"]').value || 0, price: +r.querySelector('[name="price"]').value || 0 } : null;
      }).filter(Boolean);
      if (!items.length) { alert(t("required")); return; }
      var nums = state.invoices.map(function (i) { return +String(i.no).replace(/\D/g, ""); });
      state.invoices.push({ id: uid("i"), no: "INV-" + (Math.max.apply(null, nums.concat([500])) + 1), customerId: fd.get("customerId"), date: fd.get("date") || todayISO(), dueDate: fd.get("dueDate") || shiftISO(14), items: items, payments: [] });
      save(); closeModal(); render(); return;
    }
    if (e.target.id === "fp") {
      e.preventDefault();
      var fd2 = new FormData(e.target);
      var inv = state.invoices.filter(function (i) { return i.id === e.target.getAttribute("data-inv"); })[0];
      var amt = +fd2.get("amount") || 0;
      if (!inv || amt <= 0) return;
      inv.payments = inv.payments || [];
      inv.payments.push({ id: uid("p"), date: todayISO(), amount: amt, method: fd2.get("method") });
      save(); closeModal(); render(); return;
    }
  });
  document.getElementById("langBtn").addEventListener("click", function () { lang = lang === "ar" ? "en" : "ar"; localStorage.setItem(LANG_KEY, lang); render(); });
  window.addEventListener("hashchange", render);
  render();
})();
