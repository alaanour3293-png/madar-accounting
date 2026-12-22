/* Madar accounting demo — customers, invoices with VAT, payments, profit summary. */
(function () {
  function iso(n) { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }
  window.SEED = {
    firm_ar: "مكتب مَدار للمحاسبة", firm_en: "Madar Accounting",
    vat: 0.14,
    customers: [
      { id: "c1", name_ar: "شركة النيل للمقاولات", name_en: "Nile Contracting", phone: "01223456789" },
      { id: "c2", name_ar: "مخابز الصفا", name_en: "Al Safa Bakeries", phone: "01256789012" },
      { id: "c3", name_ar: "عيادات الشفاء", name_en: "Al Shifa Clinics", phone: "01145678901" },
      { id: "c4", name_ar: "مؤسسة الأمل التجارية", name_en: "Al Amal Trading", phone: "01034567890" }
    ],
    invoices: [
      { id: "i1", no: "INV-501", customerId: "c1", date: iso(-18), dueDate: iso(12), items: [{ desc_ar: "مراجعة حسابات الربع", desc_en: "Quarterly audit", qty: 1, price: 8000 }], payments: [{ id: "p1", date: iso(-10), amount: 5000, method: "bank" }] },
      { id: "i2", no: "INV-502", customerId: "c2", date: iso(-12), dueDate: iso(-2), items: [{ desc_ar: "إقرار ضريبي شهري", desc_en: "Monthly tax filing", qty: 3, price: 1500 }], payments: [] },
      { id: "i3", no: "INV-503", customerId: "c3", date: iso(-6), dueDate: iso(8), items: [{ desc_ar: "دفتر يومية وترحيل", desc_en: "Bookkeeping", qty: 1, price: 4200 }, { desc_ar: "استشارة ضريبية", desc_en: "Tax consultation", qty: 2, price: 900 }], payments: [{ id: "p2", date: iso(-4), amount: 6000, method: "instapay" }] },
      { id: "i4", no: "INV-504", customerId: "c4", date: iso(-2), dueDate: iso(12), items: [{ desc_ar: "تأسيس دفاتر شركة", desc_en: "Company books setup", qty: 1, price: 5500 }], payments: [] }
    ],
    expenses: [
      { id: "e1", date: iso(-15), desc_ar: "إيجار المكتب", desc_en: "Office rent", amount: 4000 },
      { id: "e2", date: iso(-9), desc_ar: "رواتب", desc_en: "Salaries", amount: 3000 },
      { id: "e3", date: iso(-3), desc_ar: "اشتراك برنامج محاسبة", desc_en: "Accounting software", amount: 900 }
    ]
  };
})();
