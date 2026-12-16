/* ============================================================
   راصد — المخرجات الورقية والطباعة
   ============================================================ */
import { escapeHtml, formatHijri, formatHijriLong, formatGregorianLong, weekdayName, todayISO, fmt, classLabel, stageName, activeTermRange, displayPhone } from "./core.js";

export function schoolHeader(settings, title = "") {
  const s = settings?.school || {};
  return `<div class="official-head">
    <div class="side right">
      <div>المملكة العربية السعودية</div>
      <div>وزارة التعليم</div>
      <div>${escapeHtml(s.region || "الإدارة العامة للتعليم بمنطقة مكة المكرمة")}</div>
      <div>${escapeHtml(s.name || "")}</div>
    </div>
    <div class="center">
      <div class="moj">${escapeHtml(s.ministry || "وزارة التعليم")}</div>
      <div class="year">العام الدراسي ${escapeHtml(settings?.academicYear || "1448")}هـ — ${escapeHtml(activeTermRange(settings).short)}</div>
    </div>
    <div class="side left">
      <div>${escapeHtml(s.city || "مكة المكرمة")}</div>
      <div>${escapeHtml(s.principal ? "قائد المدرسة: " + s.principal : "")}</div>
    </div>
  </div>`;
}

export function printDocument({ title = "", body = "", settings = {}, landscape = false, extraCSS = "", includeHeader = true } = {}) {
  const css = `
    @page { size: A4 portrait; margin: 12mm 10mm; }
    * { box-sizing: border-box; }
    body { font-family: "Tajawal", "Segoe UI", Tahoma, Arial, sans-serif; color: #111; margin: 0; padding: 0; font-size: 10pt; line-height: 1.55; direction: rtl; }
    .official-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 5mm; border-bottom: 2px solid #0f6b4f; padding-bottom: 2.5mm; margin-bottom: 4mm; }
    .official-head .side { width: 33%; font-size: 8.5pt; line-height: 1.45; }
    .official-head .right { text-align: right; }
    .official-head .left { text-align: left; }
    .official-head .center { text-align: center; width: 34%; }
    .moj { font-weight: 800; font-size: 10pt; color: #0f6b4f; }
    .doc-title { font-size: 14pt; font-weight: 800; margin: 1.5mm 0 1mm; }
    .year { font-size: 8.5pt; color: #555; }
    h2 { font-size: 12pt; margin: 3mm 0 1.5mm; color: #0b513d; }
    h3 { font-size: 11pt; margin: 3mm 0 1.5mm; }
    p { margin: 0 0 2mm; }
    .lead { font-size: 11pt; line-height: 1.75; }
    .meta-line { display: flex; justify-content: space-between; font-size: 9pt; color: #333; margin: 2mm 0; gap: 4mm; }
    table { width: 100%; border-collapse: collapse; margin: 2mm 0; font-size: 8.2pt; table-layout: fixed; }
    th, td { border: 1px solid #888; padding: 1.2mm 1.4mm; text-align: right; vertical-align: top; word-break: break-word; overflow-wrap: anywhere; }
    th { background: #edf3ee; font-weight: 800; font-size: 8pt; }
    .num { font-variant-numeric: tabular-nums; font-weight: 700; }
    .red { color: #b3261e; font-weight: 800; }
    .green { color: #0f6b4f; font-weight: 800; }
    .box { border: 1px solid #999; border-radius: 2mm; padding: 2mm 3mm; margin: 2mm 0; }
    .signatures { display: flex; justify-content: space-between; gap: 8mm; margin-top: 10mm; font-size: 9.5pt; }
    .signatures .sig { width: 30%; text-align: center; }
    .signatures .line { border-top: 1px dotted #555; margin-top: 11mm; padding-top: 1mm; }
    .footer { margin-top: 7mm; border-top: 1px solid #ccc; padding-top: 1.5mm; font-size: 7.5pt; color: #777; text-align: center; }
    .small { font-size: 8pt; color: #555; }
    .list { margin: 1.5mm 0; padding-inline-start: 5mm; }
    .list li { margin-bottom: 1mm; }
    .notice-title { text-align: center; font-size: 16pt; font-weight: 800; margin: 2mm 0 4mm; letter-spacing: -.3px; }
    ${extraCSS}
  `;
  const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>${css}</style></head><body>
    ${includeHeader ? schoolHeader(settings, title) : ""}
    ${body}
    <div class="footer">أُنشئ هذا المستند من نظام «راصد» — ${formatHijri(todayISO())}هـ — ${escapeHtml(settings?.school?.name || "")}</div>
  </body></html>`;
  const iframe = document.createElement("iframe");
  iframe.style.cssText = "position:fixed;inset:0;width:0;height:0;border:0;opacity:0;pointer-events:none";
  document.body.appendChild(iframe);
  const doc = iframe.contentWindow.document;
  doc.open(); doc.write(html); doc.close();
  const run = () => {
    try {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } catch (e) { console.warn(e); }
    setTimeout(() => iframe.remove(), 2500);
  };
  if (doc.readyState === "complete") setTimeout(run, 250);
  else iframe.onload = () => setTimeout(run, 250);
  return iframe;
}

export function signatures(settings, roles = ["الموجه الطلابي", "قائد المدرسة"]) {
  return `<div class="signatures">
    ${roles.map(r => `<div class="sig"><div>${escapeHtml(r)}</div><div class="line">${r === "قائد المدرسة" ? escapeHtml(settings?.school?.principal || "") : ""}</div></div>`).join("")}
  </div>`;
}

export function printAbsenceByStage({ date, records = [], students = [], settings = {}, totals = new Map(), title = "تقرير الغياب التفصيلي" } = {}) {
  const smap = new Map(students.map(s => [s.id, s]));
  const shortName = full => {
    const parts = String(full || "").trim().split(/\s+/).filter(Boolean);
    if (parts.length <= 2) return parts.join(" ");
    let family = parts[parts.length - 1];
    if (["عبد", "حسب", "أبو", "ابو"].includes(parts[parts.length - 2])) family = `${parts[parts.length - 2]} ${family}`;
    return [parts[0], parts[1], family].filter(Boolean).join(" ");
  };
  const byStage = { 1: [], 2: [], 3: [] };
  for (const r of records) {
    if (r.status !== "absent") continue;
    const s = smap.get(r.studentId);
    if (!s) continue;
    (byStage[s.stageId] || byStage[1]).push(s);
  }
  for (const st of [1, 2, 3]) {
    byStage[st].sort((a, b) => a.classNo - b.classNo || a.name.localeCompare(b.name, "ar"));
  }
  const maxRows = Math.max(byStage[1].length, byStage[2].length, byStage[3].length);
  const dense = maxRows > 42;
  const total = byStage[1].length + byStage[2].length + byStage[3].length;
  const col = st => {
    const list = byStage[st];
    const headRow = `<div class="sr-head"><span></span><span></span><span class="h-name">الطالب <small>الإجمالي</small></span><span title="غياب بعذر">بعذر</span><span title="غياب بدون عذر">بدون</span><span title="تأخر">تأخر</span></div>`;
    return `<section class="stage-col">
      <h3><span>${escapeHtml(stageName(st))}</span><b>${fmt(list.length)}</b></h3>
      <div class="stage-rows">
        ${headRow}
        ${list.length ? list.map((s, i) => {
          const t = totals.get(s.id) || {};
          return `<div class="sr"><span class="sr-i">${i + 1}</span><span class="sr-c">${escapeHtml(classLabel(s.classNo, s.stageId))}</span><span class="sr-n"><span class="sr-namewrap"><span class="nm">${escapeHtml(shortName(s.name))}</span><small class="sr-phone">${escapeHtml(displayPhone(s.phone))}</small></span><span class="sr-t" title="إجمالي أيام الغياب">${fmt(Number(t.absent || 0))}</span></span><span class="sr-x" title="غياب بعذر">${fmt(Number(t.excused || 0))}</span><span class="sr-u" title="غياب بدون عذر">${fmt(Number(t.unexcused || 0))}</span><span class="sr-l" title="تأخر">${fmt(Number(t.late || 0))}</span></div>`;
        }).join("") : `<div class="stage-empty">لا يوجد غياب</div>`}
      </div>
    </section>`;
  };
  const body = `
    <div class="report-head-row">
      <div class="notice-title">${escapeHtml(title)}</div>
      <div class="report-date"><b>${escapeHtml(weekdayName(date))}</b> ${formatHijri(date)}هـ — ${formatGregorianLong(date)}<span>إجمالي الغياب: ${fmt(total)}</span></div>
    </div>
    <div class="stage-report ${dense ? "dense" : ""}">
      ${col(1)}${col(2)}${col(3)}
    </div>
    <div class="signatures inline-sigs">
      <div class="sig"><div><b>وكيل شؤون الطلاب</b> / ${escapeHtml("الحسن بن عمر المعشي")}</div><div class="line"></div></div>
      <div class="sig"><div><b>قائد المدرسة</b> / ${escapeHtml(settings?.school?.principal || "")}</div><div class="line"></div></div>
    </div>`;
  const extraCSS = `
    @page { margin: 7mm 15mm 7mm 8mm; }
    .official-head { padding-bottom: 1.5mm; margin-bottom: 2mm; }
    .report-head-row { position: relative; display: flex; align-items: center; justify-content: flex-start; min-height: 9mm; margin: 0 0 2mm; }
    .report-head-row .notice-title { position: absolute; inset-inline: 0; z-index: 1; margin: 0; font-size: 15pt; text-align: center; pointer-events: none; }
    .report-date { position: relative; z-index: 2; margin-inline-start: auto; background: #fff; text-align: left; font-size: 8.5pt; line-height: 1.5; color: #333; padding-inline-start: 1mm; }
    .report-date b { color: #0b513d; font-size: 9pt; }
    .report-date span { display: block; color: #555; font-size: 8pt; }
    .stage-report { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 2.5mm; align-items: start; margin-top: 2mm; }
    .stage-col { border: 1px solid #7d8d84; border-radius: 2mm; overflow: hidden; break-inside: avoid; }
    .stage-col h3 { margin: 0; padding: 1.3mm 1.8mm; background: #0f6b4f; color: #fff; display: flex; justify-content: space-between; align-items: center; font-size: 9.2pt; }
    .stage-col h3 b { background: rgba(255,255,255,.2); border-radius: 99px; min-width: 6mm; text-align: center; padding: 0 1.2mm; font-size: 8.2pt; }
    .stage-rows { padding: .8mm 1mm; }
    .sr-head { display: grid; grid-template-columns: 4.5mm 9mm minmax(0,1fr) 4.2mm 4.2mm 4.2mm; gap: .45mm; align-items: center; padding: .5mm .2mm; border-bottom: 1px solid #9eb0a6; background: #f0f5f1; font-size: 5.7pt; font-weight: 800; color: #40564b; text-align: center; }
    .sr-head .h-name { text-align: right; padding-inline-start: .5mm; }
    .sr-head small { font-weight: 500; font-size: 5pt; color: #6a7e73; }
    .sr { display: grid; grid-template-columns: 4.5mm 9mm minmax(0,1fr) 4.2mm 4.2mm 4.2mm; gap: .45mm; align-items: center; padding: .62mm 0; border-bottom: 1px dotted #c9d2cc; font-size: 7.5pt; line-height: 1.15; }
    .sr:last-child { border-bottom: 0; }
    .sr-i { text-align: center; color: #4c5d54; font-weight: 700; }
    .sr-c { font-weight: 700; white-space: nowrap; color: #073b2d; }
    .sr-n { min-width: 0; display: flex; align-items: center; gap: .45mm; }
    .sr-namewrap { min-width: 0; display: flex; flex-direction: column; line-height: 1.05; }
    .sr-n .nm { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 8.2pt; font-weight: 700; color: #111; }
    .sr-phone { font-size: 5.1pt; font-weight: 500; color: #5d6c64; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; direction: ltr; text-align: right; }
    .sr-t { flex: none; color: #b3261e; font-weight: 800; font-size: 7.2pt; font-variant-numeric: tabular-nums; }
    .sr-x, .sr-u, .sr-l { text-align: center; font-weight: 800; font-size: 7.7pt; font-variant-numeric: tabular-nums; }
    .sr-x { color: #a46a00; }
    .sr-u { color: #b3261e; }
    .sr-l { color: #12618a; }
    .stage-empty { padding: 3mm 1mm; text-align: center; color: #7a8a81; font-size: 7.5pt; }
    .stage-report.dense { gap: 2mm; }
    .stage-report.dense .sr { font-size: 6.6pt; padding: .38mm 0; grid-template-columns: 4mm 8.5mm minmax(0,1fr) 3.8mm 3.8mm 3.8mm; }
    .stage-report.dense .sr-n .nm { font-size: 7.2pt; }
    .stage-report.dense .sr-t { font-size: 6.5pt; }
    .stage-report.dense .sr-x, .stage-report.dense .sr-u, .stage-report.dense .sr-l { font-size: 6.8pt; }
    .stage-report.dense .sr-head { grid-template-columns: 4mm 8.5mm minmax(0,1fr) 3.8mm 3.8mm 3.8mm; font-size: 5.2pt; }
    .stage-report.dense .stage-col h3 { padding: 1mm 1.5mm; font-size: 8pt; }
    .inline-sigs { margin-top: 4mm; font-size: 9pt; gap: 5mm; }
    .inline-sigs .sig { width: 45%; }
    .inline-sigs .sig b { color: #073b2d; }
    .inline-sigs .line { margin-top: 7mm; }
    .footer { margin-top: 3mm; padding-top: 1mm; }
    @media print { .stage-report { break-inside: avoid; } }
  `;
  return printDocument({ title, body, settings, extraCSS });
}

export function printLateByStage({ date, records = [], students = [], settings = {}, totals = new Map(), title = "تقرير تأخر اليوم" } = {}) {
  const smap = new Map(students.map(s => [s.id, s]));
  const shortName = full => {
    const parts = String(full || "").trim().split(/\s+/).filter(Boolean);
    if (parts.length <= 2) return parts.join(" ");
    let family = parts[parts.length - 1];
    if (["عبد", "حسب", "أبو", "ابو"].includes(parts[parts.length - 2])) family = `${parts[parts.length - 2]} ${family}`;
    return [parts[0], parts[1], family].filter(Boolean).join(" ");
  };
  const byStage = { 1: [], 2: [], 3: [] };
  for (const r of records) {
    if (r.status !== "late") continue;
    const s = smap.get(r.studentId);
    if (!s) continue;
    (byStage[s.stageId] || byStage[1]).push(s);
  }
  for (const st of [1, 2, 3]) {
    byStage[st].sort((a, b) => a.classNo - b.classNo || a.name.localeCompare(b.name, "ar"));
  }
  const maxRows = Math.max(byStage[1].length, byStage[2].length, byStage[3].length);
  const dense = maxRows > 45;
  const total = byStage[1].length + byStage[2].length + byStage[3].length;
  const col = st => {
    const list = byStage[st];
    const headRow = `<div class="sr-head late"><span></span><span></span><span class="h-name">الطالب</span><span title="عدد مرات التأخر">مرات التأخر</span></div>`;
    return `<section class="stage-col">
      <h3><span>${escapeHtml(stageName(st))}</span><b>${fmt(list.length)}</b></h3>
      <div class="stage-rows">
        ${headRow}
        ${list.length ? list.map((s, i) => `<div class="sr late-sr"><span class="sr-i">${i + 1}</span><span class="sr-c">${escapeHtml(classLabel(s.classNo, s.stageId))}</span><span class="sr-n"><span class="sr-namewrap"><span class="nm">${escapeHtml(shortName(s.name))}</span><small class="sr-phone">${escapeHtml(displayPhone(s.phone))}</small></span></span><span class="sr-t late-count" title="عدد مرات التأخر">${fmt(Number(totals.get(s.id)?.late || 0))}</span></div>`).join("") : `<div class="stage-empty">لا يوجد تأخر</div>`}
      </div>
    </section>`;
  };
  const body = `
    <div class="report-head-row">
      <div class="notice-title">${escapeHtml(title)}</div>
      <div class="report-date"><b>${escapeHtml(weekdayName(date))}</b> ${formatHijri(date)}هـ — ${formatGregorianLong(date)}<span>إجمالي المتأخرين: ${fmt(total)}</span></div>
    </div>
    <div class="stage-report ${dense ? "dense" : ""}">
      ${col(1)}${col(2)}${col(3)}
    </div>
    <div class="signatures inline-sigs">
      <div class="sig"><div><b>وكيل شؤون الطلاب</b> / ${escapeHtml("الحسن بن عمر المعشي")}</div><div class="line"></div></div>
      <div class="sig"><div><b>قائد المدرسة</b> / ${escapeHtml(settings?.school?.principal || "")}</div><div class="line"></div></div>
    </div>`;
  const extraCSS = `
    @page { margin: 7mm 15mm 7mm 8mm; }
    .official-head { padding-bottom: 1.5mm; margin-bottom: 2mm; }
    .report-head-row { position: relative; display: flex; align-items: center; justify-content: flex-start; min-height: 9mm; margin: 0 0 2mm; }
    .report-head-row .notice-title { position: absolute; inset-inline: 0; z-index: 1; margin: 0; font-size: 15pt; text-align: center; pointer-events: none; }
    .report-date { position: relative; z-index: 2; margin-inline-start: auto; background: #fff; text-align: left; font-size: 8.5pt; line-height: 1.5; color: #333; padding-inline-start: 1mm; }
    .report-date b { color: #0b513d; font-size: 9pt; }
    .report-date span { display: block; color: #555; font-size: 8pt; }
    .stage-report { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 2.5mm; align-items: start; margin-top: 2mm; }
    .stage-col { border: 1px solid #7d8d84; border-radius: 2mm; overflow: hidden; break-inside: avoid; }
    .stage-col h3 { margin: 0; padding: 1.3mm 1.8mm; background: #0f6b4f; color: #fff; display: flex; justify-content: space-between; align-items: center; font-size: 9.2pt; }
    .stage-col h3 b { background: rgba(255,255,255,.2); border-radius: 99px; min-width: 6mm; text-align: center; padding: 0 1.2mm; font-size: 8.2pt; }
    .stage-rows { padding: .8mm 1mm; }
    .sr-head { display: grid; grid-template-columns: 4.5mm 9mm minmax(0,1fr) 13mm; gap: .55mm; align-items: center; padding: .5mm .2mm; border-bottom: 1px solid #9eb0a6; background: #f0f5f1; font-size: 5.8pt; font-weight: 800; color: #40564b; text-align: center; }
    .sr-head .h-name { text-align: right; padding-inline-start: .5mm; }
    .sr { display: grid; grid-template-columns: 4.5mm 9mm minmax(0,1fr) 13mm; gap: .55mm; align-items: center; padding: .62mm 0; border-bottom: 1px dotted #c9d2cc; font-size: 7.5pt; line-height: 1.15; }
    .sr:last-child { border-bottom: 0; }
    .sr-i { text-align: center; color: #4c5d54; font-weight: 700; }
    .sr-c { font-weight: 700; white-space: nowrap; color: #073b2d; }
    .sr-n { min-width: 0; display: flex; align-items: center; }
    .sr-namewrap { min-width: 0; display: flex; flex-direction: column; line-height: 1.05; }
    .sr-n .nm { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 8.4pt; font-weight: 700; color: #111; }
    .sr-phone { font-size: 5.2pt; font-weight: 500; color: #5d6c64; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; direction: ltr; text-align: right; }
    .late-count { text-align: center; font-weight: 800; color: #12618a; font-size: 8.2pt; font-variant-numeric: tabular-nums; }
    .stage-empty { padding: 3mm 1mm; text-align: center; color: #7a8a81; font-size: 7.5pt; }
    .stage-report.dense { gap: 2mm; }
    .stage-report.dense .sr { font-size: 6.8pt; padding: .4mm 0; grid-template-columns: 4mm 8.5mm minmax(0,1fr) 11mm; }
    .stage-report.dense .sr-n .nm { font-size: 7.5pt; }
    .stage-report.dense .stage-col h3 { padding: 1mm 1.5mm; font-size: 8pt; }
    .inline-sigs { margin-top: 4mm; font-size: 9pt; gap: 5mm; }
    .inline-sigs .sig { width: 45%; }
    .inline-sigs .sig b { color: #073b2d; }
    .inline-sigs .line { margin-top: 7mm; }
    .footer { margin-top: 3mm; padding-top: 1mm; }
    @media print { .stage-report { break-inside: avoid; } }
  `;
  return printDocument({ title, body, settings, extraCSS });
}

export function printWeeklyAbsence({ days = [], records = [], students = [], settings = {}, title = "التقرير الأسبوعي للغياب" } = {}) {
  const dayList = days.slice(0, 5);
  const smap = new Map(students.map(s => [s.id, s]));
  const daySet = new Set(dayList);
  const byStage = { 1: new Map(), 2: new Map(), 3: new Map() };
  for (const r of records) {
    if (r.status !== "absent" || !daySet.has(r.date)) continue;
    const s = smap.get(r.studentId);
    if (!s || !byStage[s.stageId]) continue;
    const key = s.id;
    if (!byStage[s.stageId].has(key)) byStage[s.stageId].set(key, { student: s, days: new Map() });
    byStage[s.stageId].get(key).days.set(r.date, r);
  }
  const shortName = full => {
    const parts = String(full || "").trim().split(/\s+/).filter(Boolean);
    if (parts.length <= 2) return parts.join(" ");
    let family = parts[parts.length - 1];
    if (["عبد", "حسب", "أبو", "ابو"].includes(parts[parts.length - 2])) family = `${parts[parts.length - 2]} ${family}`;
    return [parts[0], parts[1], family].filter(Boolean).join(" ");
  };
  const dayLabel = date => {
    const full = weekdayName(date);
    const map = { "الأحد": "الأحد", "الاثنين": "الاثنين", "الثلاثاء": "الثلاثاء", "الأربعاء": "الأربعاء", "الخميس": "الخميس" };
    return map[full] || full;
  };
  const maxRows = Math.max(...[1, 2, 3].map(st => byStage[st].size));
  const col = st => {
    const list = Array.from(byStage[st].values())
      .sort((a, b) => a.student.classNo - b.student.classNo || a.student.name.localeCompare(b.student.name, "ar"));
    const head = `<div class="wk-head"><span class="wk-name">الطالب / الفصل</span>${dayList.map(d => `<span class="wk-day">${escapeHtml(dayLabel(d))}<small>${escapeHtml(formatHijri(d).slice(5))}</small></span>`).join("")}<span class="wk-total">المجموع</span></div>`;
    const body = list.length ? list.map((x, i) => {
      const cells = dayList.map(d => {
        const r = x.days.get(d);
        if (!r) return `<span class="wk-mark empty"></span>`;
        return `<span class="wk-mark ${r.excused ? "excused" : "absent"}" title="${r.excused ? "غياب بعذر" : "غياب بدون عذر"}">${r.excused ? "ب" : "غ"}</span>`;
      }).join("");
      return `<div class="wk-row"><span class="wk-n"><b>${escapeHtml(shortName(x.student.name))}</b><small>${escapeHtml(classLabel(x.student.classNo, x.student.stageId))} · ${escapeHtml(displayPhone(x.student.phone))}</small></span>${cells}<span class="wk-count">${fmt(x.days.size)}</span></div>`;
    }).join("") : `<div class="wk-empty">لا يوجد غياب</div>`;
    return `<section class="wk-stage"><h3><span>${escapeHtml(stageName(st))}</span><b>${fmt(list.length)}</b></h3>${head}${body}</section>`;
  };
  const body = `
    <div class="notice-title">${escapeHtml(title)}</div>
    <div class="meta-line"><span>${escapeHtml(dayLabel(dayList[0] || ""))} ${formatHijri(dayList[0] || todayISO())}هـ</span><span>إلى ${escapeHtml(dayLabel(dayList[dayList.length - 1] || ""))} ${formatHijri(dayList[dayList.length - 1] || todayISO())}هـ</span><span>عدد الأيام: ${fmt(dayList.length)}</span></div>
    <div class="wk-legend"><span><i class="wk-dot red"></i> غ = غياب بدون عذر</span><span><i class="wk-dot gold"></i> ب = غياب بعذر</span><span>الأسبوع من الأحد إلى الخميس</span></div>
    <div class="wk-report ${maxRows > 38 ? "dense" : ""}">${col(1)}${col(2)}${col(3)}</div>
    <div class="signatures inline-sigs">
      <div class="sig"><div><b>وكيل شؤون الطلاب</b> / ${escapeHtml("الحسن بن عمر المعشي")}</div><div class="line"></div></div>
      <div class="sig"><div><b>قائد المدرسة</b> / ${escapeHtml(settings?.school?.principal || "")}</div><div class="line"></div></div>
    </div>`;
  const extraCSS = `
    @page { margin: 7mm 12mm 7mm 8mm; }
    .official-head { padding-bottom: 1.5mm; margin-bottom: 2mm; }
    .notice-title { margin: 1mm 0 2mm; font-size: 15pt; }
    .meta-line { font-size: 8.5pt; margin: 0 0 2mm; }
    .wk-legend { display: flex; gap: 5mm; align-items: center; font-size: 7.5pt; color: #40564b; margin-bottom: 2mm; }
    .wk-dot { display: inline-block; width: 2.5mm; height: 2.5mm; border-radius: 50%; margin-inline-end: 1mm; }
    .wk-dot.red { background: #d94a3d; } .wk-dot.gold { background: #c9971a; }
    .wk-report { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 2mm; align-items: start; }
    .wk-stage { border: 1px solid #7d8d84; border-radius: 1.5mm; overflow: hidden; break-inside: avoid; }
    .wk-stage h3 { margin: 0; padding: 1.1mm 1.5mm; background: #0f6b4f; color: #fff; display: flex; justify-content: space-between; font-size: 8.4pt; }
    .wk-stage h3 b { background: rgba(255,255,255,.2); border-radius: 99px; padding: 0 1.2mm; font-size: 7.4pt; }
    .wk-head, .wk-row { display: grid; grid-template-columns: minmax(0,1fr) repeat(5, 5.2mm) 5.5mm; gap: .3mm; align-items: center; }
    .wk-head { background: #eef4ef; color: #40564b; font-size: 4.9pt; font-weight: 800; text-align: center; padding: .7mm .8mm; border-bottom: 1px solid #9eb0a6; }
    .wk-head .wk-name { text-align: right; font-size: 5.5pt; }
    .wk-head .wk-day { display: flex; flex-direction: column; line-height: 1.1; }
    .wk-head .wk-day small { font-size: 4.2pt; font-weight: 500; color: #64786d; }
    .wk-row { padding: .55mm .8mm; border-bottom: 1px dotted #d3ddd6; font-size: 6.5pt; }
    .wk-row:last-child { border-bottom: 0; }
    .wk-n { min-width: 0; display: flex; align-items: center; gap: .6mm; }
    .wk-n b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 6.8pt; color: #111; }
    .wk-n small { flex: none; font-size: 5pt; color: #5d6c64; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .wk-mark { display: grid; place-items: center; font-size: 6.2pt; font-weight: 900; width: 4mm; height: 4mm; margin: auto; border-radius: 50%; }
    .wk-mark.absent { color: #fff; background: #d94a3d; }
    .wk-mark.excused { color: #5b4300; background: #f0d48a; }
    .wk-mark.empty { background: transparent; }
    .wk-count { text-align: center; font-size: 6.8pt; font-weight: 800; color: #0b513d; }
    .wk-empty { padding: 3mm 1mm; text-align: center; color: #7a8a81; font-size: 7pt; }
    .wk-report.dense { gap: 1.5mm; }
    .wk-report.dense .wk-row { padding: .3mm .6mm; }
    .wk-report.dense .wk-n b { font-size: 6pt; }
    .wk-report.dense .wk-mark { width: 3.4mm; height: 3.4mm; font-size: 5.4pt; }
    .inline-sigs { margin-top: 3mm; font-size: 8.5pt; gap: 4mm; }
    .inline-sigs .sig { width: 46%; }
    .inline-sigs .line { margin-top: 6mm; }
    .footer { margin-top: 2mm; }
    @media print { .wk-report { break-inside: avoid; } }
  `;
  return printDocument({ title, body, settings, extraCSS });
}

export function printWeeklyAbsenceByDay({ days = [], records = [], students = [], settings = {}, title = "تقرير الغياب الأسبوعي" } = {}) {
  const dayList = days.slice(0, 5);
  const smap = new Map(students.map(s => [s.id, s]));
  const shortName = full => {
    const parts = String(full || "").trim().split(/\s+/).filter(Boolean);
    if (parts.length <= 2) return parts.join(" ");
    let family = parts[parts.length - 1];
    if (["عبد", "حسب", "أبو", "ابو"].includes(parts[parts.length - 2])) family = `${parts[parts.length - 2]} ${family}`;
    return [parts[0], parts[1], family].filter(Boolean).join(" ");
  };
  const dayPages = dayList.map((date, di) => {
    const byStage = { 1: new Map(), 2: new Map(), 3: new Map() };
    for (const r of records) {
      if (r.status !== "absent" || r.date !== date) continue;
      const s = smap.get(r.studentId);
      if (!s || !byStage[s.stageId]) continue;
      byStage[s.stageId].set(s.id, { student: s, record: r });
    }
    const total = Object.values(byStage).reduce((n, m) => n + m.size, 0);
    const stageCol = st => {
      const list = Array.from(byStage[st].values()).sort((a, b) => a.student.classNo - b.student.classNo || a.student.name.localeCompare(b.student.name, "ar"));
      return `<section class="wkd-stage">
        <h3><span>${escapeHtml(stageName(st))}</span><b>${fmt(list.length)}</b></h3>
        <div class="wkd-head"><span>م</span><span>الفصل</span><span>اسم الطالب</span><span>الحالة</span></div>
        <div class="wkd-rows">
          ${list.length ? list.map((x, i) => `<div class="wkd-row"><span class="wkd-i">${i + 1}</span><span class="wkd-c">${escapeHtml(classLabel(x.student.classNo, x.student.stageId))}</span><span class="wkd-n">${escapeHtml(shortName(x.student.name))}</span><span class="wkd-s ${x.record.excused ? "excused" : "absent"}">${x.record.excused ? "بعذر" : "بدون عذر"}</span></div>`).join("") : `<div class="wkd-empty">لا يوجد غياب</div>`}
        </div>
      </section>`;
    };
    return `<section class="wkd-page">
      <div class="wkd-title">تقرير الغياب اليومي</div>
      <div class="wkd-meta">
        <span><b>اليوم:</b> ${escapeHtml(weekdayName(date))}</span>
        <span><b>التاريخ:</b> ${formatHijri(date)}هـ — ${escapeHtml(formatGregorianLong(date))}</span>
        <span class="wkd-total"><b>عدد الغياب:</b> ${fmt(total)}</span>
      </div>
      <div class="wkd-report">${stageCol(1)}${stageCol(2)}${stageCol(3)}</div>
      <div class="signatures inline-sigs">
        <div class="sig"><div><b>وكيل شؤون الطلاب</b> / ${escapeHtml("الحسن بن عمر المعشي")}</div><div class="line"></div></div>
        <div class="sig"><div><b>قائد المدرسة</b> / ${escapeHtml(settings?.school?.principal || "")}</div><div class="line"></div></div>
      </div>
      ${di < dayList.length - 1 ? "" : ""}
    </section>`;
  }).join("");
  const extraCSS = `
    @page { margin: 7mm 10mm 7mm 8mm; }
    .official-head { padding-bottom: 1.5mm; margin-bottom: 2mm; }
    .wkd-page { page-break-after: always; break-after: page; }
    .wkd-page:last-of-type { page-break-after: auto; break-after: auto; }
    .wkd-title { text-align: center; font-size: 15pt; font-weight: 800; color: #0b3d2e; margin: 1mm 0 2mm; }
    .wkd-meta { display: flex; justify-content: space-between; align-items: center; gap: 3mm; font-size: 8.6pt; color: #333; margin-bottom: 2.5mm; border-bottom: 1px solid #9eb0a6; padding-bottom: 1.5mm; }
    .wkd-total { color: #b3261e; font-weight: 800; }
    .wkd-report { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 2.5mm; align-items: start; }
    .wkd-stage { border: 1px solid #7d8d84; border-radius: 1.5mm; overflow: hidden; break-inside: avoid; }
    .wkd-stage h3 { margin: 0; padding: 1.2mm 1.6mm; background: #0f6b4f; color: #fff; display: flex; justify-content: space-between; align-items: center; font-size: 8.8pt; }
    .wkd-stage h3 b { background: rgba(255,255,255,.2); border-radius: 99px; padding: 0 1.2mm; font-size: 7.8pt; }
    .wkd-head, .wkd-row { display: grid; grid-template-columns: 4.5mm 9mm minmax(0,1fr) 11mm; gap: .5mm; align-items: center; }
    .wkd-head { background: #eef4ef; color: #40564b; font-size: 5.5pt; font-weight: 800; text-align: center; padding: .7mm .8mm; border-bottom: 1px solid #9eb0a6; }
    .wkd-head span:nth-child(3) { text-align: right; }
    .wkd-rows { padding: .5mm .8mm; }
    .wkd-row { padding: .75mm 0; border-bottom: 1px dotted #d3ddd6; font-size: 7.3pt; }
    .wkd-row:last-child { border-bottom: 0; }
    .wkd-i { text-align: center; color: #4c5d54; font-weight: 700; }
    .wkd-c { font-weight: 700; color: #073b2d; white-space: nowrap; }
    .wkd-n { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 7.8pt; font-weight: 700; }
    .wkd-s { text-align: center; font-size: 5.8pt; font-weight: 800; border-radius: 99px; padding: .3mm 0; }
    .wkd-s.absent { color: #8f1d17; background: #ffe3df; }
    .wkd-s.excused { color: #6a4b00; background: #f7e7b5; }
    .wkd-empty { padding: 4mm 1mm; text-align: center; color: #7a8a81; font-size: 7.5pt; }
    .inline-sigs { margin-top: 5mm; font-size: 8.8pt; gap: 4mm; }
    .inline-sigs .sig { width: 46%; }
    .inline-sigs .line { margin-top: 7mm; }
    .footer { margin-top: 3mm; }
  `;
  return printDocument({ title, body: dayPages, settings, extraCSS });
}

export function printPerfectCertificates({ students = [], settings = {}, from = "", to = "", title = "شهادات شكر وتقدير" } = {}) {
  const pages = (students || []).map(s => `<section class="cert-page">
    <div class="cert-inner">
      <div class="cert-top">المملكة العربية السعودية</div>
      <div class="cert-school">${escapeHtml(settings?.school?.name || "")}</div>
      <div class="cert-bism">بسم الله الرحمن الرحيم</div>
      <div class="cert-title">شهادة شكر وتقدير</div>
      <div class="cert-student-label">تُمنح هذه الشهادة للطالب</div>
      <div class="cert-name">${escapeHtml(s.name)}</div>
      <div class="cert-class">${escapeHtml(stageName(s.stageId))} — ${escapeHtml(classLabel(s.classNo, s.stageId))}</div>
      <p class="cert-text">تقديراً لانتظامه في الحضور وعدم تسجيل أي غياب أو تأخر خلال الفترة من <b>${formatHijriLong(from)}</b> إلى <b>${formatHijriLong(to)}</b>.</p>
      <p class="cert-dua">سائلاً الله له دوام التوفيق والنجاح.</p>
      <div class="cert-sigs">
        <div class="cert-sig"><b>قائد المدرسة</b><div class="cert-line"></div><span>${escapeHtml(settings?.school?.principal || "")}</span></div>
        <div class="cert-sig"><b>وكيل شؤون الطلاب</b><div class="cert-line"></div><span>الحسن بن عمر المعشي</span></div>
      </div>
      <div class="cert-date">${formatHijri(todayISO())}هـ</div>
    </div>
  </section>`).join("");
  const extraCSS = `
    @page { size: A4 portrait; margin: 0; }
    .footer { display: none; }
    .cert-page { width: 210mm; height: 297mm; padding: 12mm; box-sizing: border-box; page-break-after: always; break-after: page; background: #fff; }
    .cert-page:last-child { page-break-after: auto; break-after: auto; }
    .cert-inner { height: 100%; border: 4px double #0b6b4f; border-radius: 5mm; padding: 14mm 16mm; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; position: relative; background: linear-gradient(180deg, #fbfdfb 0%, #f2f8f3 100%); }
    .cert-inner::before { content: ""; position: absolute; inset: 5mm; border: 1px solid #c4a34a; border-radius: 3mm; pointer-events: none; }
    .cert-top { font-size: 11pt; color: #5c6b61; margin-bottom: 1mm; }
    .cert-school { font-size: 15pt; font-weight: 800; color: #0b513d; margin-bottom: 7mm; }
    .cert-bism { font-size: 12pt; color: #7a6330; margin-bottom: 5mm; }
    .cert-title { font-size: 34pt; font-weight: 900; color: #0b513d; margin: 2mm 0 9mm; letter-spacing: -.5px; }
    .cert-student-label { font-size: 13pt; color: #40564b; margin-bottom: 3mm; }
    .cert-name { font-size: 30pt; font-weight: 900; color: #111; border-bottom: 2px solid #c4a34a; min-width: 130mm; padding: 0 10mm 3mm; margin-bottom: 4mm; line-height: 1.3; }
    .cert-class { font-size: 14pt; color: #334155; margin-bottom: 9mm; }
    .cert-text { font-size: 14pt; line-height: 2; color: #222; max-width: 150mm; margin: 0 0 4mm; }
    .cert-dua { font-size: 14pt; color: #0b513d; font-weight: 700; margin-bottom: 12mm; }
    .cert-sigs { display: flex; justify-content: space-between; gap: 20mm; width: 145mm; margin-bottom: 7mm; }
    .cert-sig { width: 62mm; font-size: 11pt; color: #334155; }
    .cert-line { border-top: 1px dotted #555; margin: 13mm 0 1.5mm; }
    .cert-sig span { font-size: 10pt; color: #555; }
    .cert-date { font-size: 10pt; color: #6b7280; }
  `;
  return printDocument({ title, body: pages, settings, includeHeader: false, extraCSS });
}

export function printDailyReport({ date, records, students, settings, totals = new Map(), mode = "absence" }) {
  if (mode === "absence") return printAbsenceByStage({ date, records, students, settings, totals });
  const rows = records.map((r, i) => {
    const s = students.find(x => x.id === r.studentId);
    return `<tr><td class="num">${i + 1}</td><td>${escapeHtml(s?.name || "")}</td><td>${escapeHtml(stageName(s?.stageId || r.stageId))}</td><td>${escapeHtml(classLabel(s?.classNo || r.classNo, s?.stageId || r.stageId))}</td><td>${escapeHtml(s?.studentId || "")}</td><td>${r.excused ? "بعذر" : "بدون عذر"}</td></tr>`;
  }).join("");
  const body = `
    <div class="notice-title">كشف ${mode === "late" ? "التأخر" : "الغياب"} اليومي</div>
    <div class="meta-line"><span>اليوم: ${weekdayName(date)}</span><span>التاريخ: ${formatHijri(date)}هـ — ${formatGregorianLong(date)}</span><span>عدد الحالات: ${fmt(records.length)}</span></div>
    <table><thead><tr><th>م</th><th>اسم الطالب</th><th>المرحلة</th><th>الفصل</th><th>رقم الطالب</th><th>الحالة</th></tr></thead><tbody>
      ${rows || `<tr><td colspan="6" style="text-align:center">لا توجد حالات</td></tr>`}
    </tbody></table>
    ${signatures(settings, ["الموجه الطلابي", "قائد المدرسة"])}`;
  return printDocument({ title: `كشف ${mode === "late" ? "التأخر" : "الغياب"} اليومي`, body, settings });
}

export function printRangeReport({ title, from, to, rows, summary, settings, columns }) {
  const head = columns.map(c => `<th>${escapeHtml(c.label)}</th>`).join("");
  const bodyRows = rows.map((r, i) => `<tr>${columns.map((c, j) => `<td class="${j === 0 ? "num" : ""}">${c.render ? c.render(r, i) : escapeHtml(r[c.key] ?? "")}</td>`).join("")}</tr>`).join("");
  const body = `
    <div class="notice-title">${escapeHtml(title)}</div>
    <div class="meta-line"><span>من: ${formatHijri(from)}هـ</span><span>إلى: ${formatHijri(to)}هـ</span><span>عدد السجلات: ${fmt(rows.length)}</span></div>
    ${summary ? `<div class="box">${summary}</div>` : ""}
    <table><thead><tr>${head}</tr></thead><tbody>${bodyRows || `<tr><td colspan="${columns.length}" style="text-align:center">لا توجد بيانات</td></tr>`}</tbody></table>
    ${signatures(settings)}`;
  return printDocument({ title, body, settings });
}

export function printGuardianNotice({ student, stats, settings, level = 3, mode = "absence" }) {
  const days = stats.absent || stats.late || 0;
  const procedures = level >= 10
    ? ["مخاطبة الجهات ذات الاختصاص حيال تطبيق ما ورد في نظام حماية الطفل ونظام الحماية من الإيذاء ولائحتهما التنفيذية.", "إشعار إدارة التعليم بذلك.", "متابعة الإجراءات والتنسيق مع الجهات ذات الاختصاص."]
    : level >= 5
      ? ["استدعاء ولي الأمر لمناقشة أسباب الغياب.", "إحالة الطالب إلى لجنة التوجيه الطلابي لمراجعة الخطة التربوية والعلاجية.", "تنبيه ولي الأمر بالإجراءات التربوية المترتبة على استمرار الغياب."]
      : ["تحويل الطالب إلى الموجه الطلابي لدراسة الحالة وتقديم الخدمات التربوية المناسبة.", "استدعاء ولي الأمر وعقد اجتماع لتقييم الخدمات والخطة العلاجية.", "أخذ التعهد الخطي بالالتزام بالخطة."];
  const body = `
    <div class="notice-title">إشعار ولي أمر الطالب</div>
    <p class="lead">السلام عليكم ورحمة الله وبركاته،</p>
    <p class="lead">ولي أمر الطالب: <b>${escapeHtml(student.name)}</b> — ${escapeHtml(stageName(student.stageId))} / ${escapeHtml(classLabel(student.classNo, student.stageId))} — رقم الطالب: ${escapeHtml(student.studentId)}</p>
    <p class="lead">نفيدكم بأن ابنكم تغيب عن المدرسة <span class="red">${fmt(days)} ${mode === "late" ? "مرة تأخر" : "أيام"}</span> خلال الفترة من ${formatHijri(activeTermRange(settings).from)}هـ إلى ${formatHijri(todayISO())}هـ، ونظراً لتجاوزه حد المتابعة النظامي (${level} أيام) فقد تم اتخاذ الإجراءات التربوية التالية:</p>
    <div class="box"><ol class="list">${procedures.map(p => `<li>${escapeHtml(p)}</li>`).join("")}</ol></div>
    <p class="lead">نأمل منكم التعاون ومتابعة انتظام ابنكم، ومراجعة المدرسة في أقرب وقت لمناقشة الخطة التربوية والعلاجية، وتوقيع التعهد اللازم.</p>
    <p class="lead">وتقبلوا تحياتنا.</p>
    ${signatures(settings, ["الموجه الطلابي", "قائد المدرسة"])}`;
  return printDocument({ title: "إشعار ولي الأمر", body, settings });
}

export function absenceDaysTable(records = []) {
  const rows = (records || [])
    .filter(r => r && (r.status === "absent" || r.status === "late"))
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date));
  const body = rows.length
    ? rows.map((r, i) => `<tr><td class="num">${i + 1}</td><td>${escapeHtml(weekdayName(r.date))}</td><td class="num">${formatHijri(r.date)}هـ</td><td class="num">${escapeHtml(formatGregorianLong(r.date))}</td><td>${r.mode === "late" ? "تأخر" : (r.excused ? "غياب بعذر" : "غياب بدون عذر")}</td></tr>`).join("")
    : `<tr><td colspan="5" style="text-align:center">لا توجد أيام مسجلة</td></tr>`;
  return `<table class="referral-days"><thead><tr><th style="width:8%">م</th><th style="width:18%">اليوم</th><th style="width:24%">التاريخ الهجري</th><th style="width:30%">التاريخ الميلادي</th><th>الحالة</th></tr></thead><tbody>${body}</tbody></table>`;
}

export function printReferral({ student, stats, settings, level = 3, records = [] }) {
  const total = Number(stats.absent || stats.late || 0);
  const excused = Number(stats.excused || 0);
  const unexcused = Number(stats.unexcused || 0);
  const body = `
    <div class="notice-title">إحالة إلى الموجه الطلابي</div>
    <p class="lead">إلى: الموجه الطلابي بمدرسة ${escapeHtml(settings?.school?.name || "")}</p>
    <p class="lead">السلام عليكم ورحمة الله وبركاته،</p>
    <p class="lead">نحيل إليكم الطالب: <b>${escapeHtml(student.name)}</b> — ${escapeHtml(stageName(student.stageId))} / ${escapeHtml(classLabel(student.classNo, student.stageId))} — رقم الطالب: ${escapeHtml(student.studentId)}، وذلك لتكرار غيابه <span class="red">${fmt(total)}</span> ${stats.late ? "مرة تأخر" : "يوماً"} خلال العام الدراسي، وتجاوزه حد ${level} أيام.</p>
    <div class="box"><b>إحصائية الغياب:</b> بعذر <b>${fmt(excused)}</b> — بدون عذر <b>${fmt(unexcused)}</b> — الإجمالي <b>${fmt(total)}</b>.</div>
    <h3>إجراءات الموجه الطلابي</h3>
    <p class="lead">آملين دراسة الحالة وتقديم الخدمات التربوية المناسبة، وعقد الاجتماع اللازم مع ولي الأمر، وإفادتنا بما يتم من إجراءات.</p>
    <div class="referral-blank">${'<div class="referral-line"></div>'.repeat(5)}</div>
    <div class="box"><b>المرفقات:</b> كشف الغياب التفصيلي للطالب — ${formatHijri(todayISO())}هـ</div>
    ${signatures(settings, ["وكيل المدرسة", "قائد المدرسة"])}`;
  const extraCSS = `
    .referral-blank { margin: 3mm 0 3mm; }
    .referral-line { border-bottom: 1px dotted #666; height: 7mm; }
  `;
  return printDocument({ title: "إحالة إلى الموجه الطلابي", body, settings, extraCSS });
}

export function printPledge({ student, stats, settings }) {
  const body = `
    <div class="notice-title">تعهد خطي</div>
    <p class="lead">أقر أنا ولي أمر الطالب: <b>${escapeHtml(student.name)}</b> — ${escapeHtml(stageName(student.stageId))} / ${escapeHtml(classLabel(student.classNo, student.stageId))}، بأن ابني قد تغيب عن المدرسة ${fmt(stats.absent || 0)} أيام، وأتعهد بالالتزام بانتظامه في المدرسة واتباع الخطة التربوية والعلاجية المتفق عليها مع المدرسة.</p>
    <div class="box"><b>عدد أيام الغياب:</b> ${fmt(stats.absent || 0)} — <b>بعذر:</b> ${fmt(stats.excused || 0)} — <b>بدون عذر:</b> ${fmt(stats.unexcused || 0)}</div>
    <p class="lead">والله على ما أقول شهيد.</p>
    <div class="signatures">
      <div class="sig"><div>اسم ولي الأمر</div><div class="line"></div></div>
      <div class="sig"><div>التوقيع</div><div class="line"></div></div>
      <div class="sig"><div>التاريخ</div><div class="line">${formatHijri(todayISO())}هـ</div></div>
    </div>
    ${signatures(settings, ["الموجه الطلابي", "قائد المدرسة"])}`;
  return printDocument({ title: "تعهد خطي", body, settings });
}

export function printStudentReport({ student, stats, records, settings }) {
  const rows = records.map((r, i) => `<tr><td class="num">${i + 1}</td><td>${formatHijri(r.date)}هـ</td><td>${weekdayName(r.date)}</td><td>${r.mode === "late" ? "تأخر" : "غياب"}</td><td>${r.excused ? "بعذر" : "بدون عذر"}</td><td>${escapeHtml(stageName(r.stageId))}</td><td>${escapeHtml(classLabel(r.classNo, r.stageId))}</td></tr>`).join("");
  const body = `
    <div class="notice-title">تقرير الطالب</div>
    <div class="meta-line"><span>الطالب: ${escapeHtml(student.name)}</span><span>رقم الطالب: ${escapeHtml(student.studentId)}</span><span>${escapeHtml(stageName(student.stageId))} / ${escapeHtml(classLabel(student.classNo, student.stageId))}</span></div>
    <div class="box"><b>ملخص:</b> الغياب ${fmt(stats.absent)} — بعذر ${fmt(stats.excused)} — بدون عذر ${fmt(stats.unexcused)} — التأخر ${fmt(stats.late)}</div>
    <table><thead><tr><th>م</th><th>التاريخ الهجري</th><th>اليوم</th><th>النوع</th><th>العذر</th><th>المرحلة</th><th>الفصل</th></tr></thead><tbody>${rows || `<tr><td colspan="7" style="text-align:center">لا توجد حالات</td></tr>`}</tbody></table>
    ${signatures(settings)}`;
  return printDocument({ title: "تقرير الطالب", body, settings });
}

/* ---------------- الحالات المتكررة: الإجراءات والطباعة ---------------- */
function actionWhen(at) {
  if (!at) return "—";
  try {
    const d = new Date(at);
    return `${formatHijri(d.toISOString().slice(0, 10))}هـ — ${d.toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Riyadh" })}`;
  } catch (e) { return "—"; }
}
function actionRowsHTML(actions) {
  const rows = (actions || []).slice().sort((a, b) => (a.at || 0) - (b.at || 0)).map((a, i) =>
    `<tr><td class="num">${i + 1}</td><td>${escapeHtml(a.label || a.type || "")}</td><td class="num">${escapeHtml(actionWhen(a.at))}</td><td>${escapeHtml(a.note || "")}</td></tr>`
  ).join("");
  return rows || `<tr><td colspan="4" style="text-align:center">لا توجد إجراءات مسجلة</td></tr>`;
}

export function printCaseActions({ student, stats = {}, caseCount = 0, level = 3, categoryLabel = "", actions = [], procedures = [], settings = {} }) {
  const body = `
    <div class="notice-title">إجراءات الحالة المتكررة</div>
    <div class="meta-line">
      <span>الطالب: ${escapeHtml(student.name)}</span>
      <span>رقم الطالب: ${escapeHtml(student.studentId || "")}</span>
      <span>${escapeHtml(stageName(student.stageId))} / ${escapeHtml(classLabel(student.classNo, student.stageId))}</span>
    </div>
    <div class="box">
      <b>الفئة:</b> ${escapeHtml(categoryLabel)} —
      <b>عدد الحالات:</b> ${fmt(caseCount)} —
      <b>مستوى الإجراء:</b> ${fmt(level)} أيام<br>
      <b>ملخص الغياب:</b> الغياب ${fmt(stats.absent || 0)} — بعذر ${fmt(stats.excused || 0)} — بدون عذر ${fmt(stats.unexcused || 0)} — التأخر ${fmt(stats.late || 0)}
    </div>
    <h2>الإجراءات المسجلة</h2>
    <table class="action-table"><thead><tr><th style="width:8%">م</th><th style="width:32%">الإجراء</th><th style="width:22%">التاريخ</th><th>الملاحظات</th></tr></thead><tbody>${actionRowsHTML(actions)}</tbody></table>
    <h2>الإجراءات النظامية المطلوبة عند بلوغ ${fmt(level)} أيام</h2>
    ${procedures.length ? `<ol class="list">${procedures.map(p => `<li>${escapeHtml(p)}</li>`).join("")}</ol>` : `<p>—</p>`}
    ${signatures(settings, ["الموجه الطلابي", "قائد المدرسة", "ولي الأمر"])}`;
  return printDocument({ title: "إجراءات الحالة المتكررة — " + student.name, body, settings });
}

export function printRecurringCases({ cases = [], hiddenCases = [], settings = {}, categoryLabel = "", reference = "", from = "", to = "" }) {
  const levelCount = (arr, lv) => arr.filter(c => c.level === lv).length;
  const block = (c, hidden) => `
    <div class="case-block">
      <div class="case-block-head">
        <div><b>${escapeHtml(c.student.name)}</b><span>${escapeHtml(stageName(c.student.stageId))} / ${escapeHtml(classLabel(c.student.classNo, c.student.stageId))}</span></div>
        <div class="case-block-badges">
          <span>${fmt(c.count)} ${categoryLabel.includes("تأخر") ? "مرة" : "أيام"}</span>
          <span>حد ${fmt(c.level)}</span>
          ${hidden ? `<span>تم الإجراء</span>` : ""}
        </div>
      </div>
      <div class="meta-line"><span>رقم الطالب: ${escapeHtml(c.student.studentId || "")}</span><span>بعذر ${fmt(c.totals.excused || 0)}</span><span>بدون عذر ${fmt(c.totals.unexcused || 0)}</span><span>التأخر ${fmt(c.totals.late || 0)}</span></div>
      <table class="action-table"><thead><tr><th style="width:8%">م</th><th style="width:34%">الإجراء</th><th style="width:24%">التاريخ</th><th>الملاحظات</th></tr></thead><tbody>${actionRowsHTML(c.actionList || [])}</tbody></table>
    </div>`;
  const body = `
    <div class="notice-title">تقرير الحالات المتكررة</div>
    <div class="meta-line"><span>${escapeHtml(reference)} — ${escapeHtml(categoryLabel)}</span><span>الفترة: ${formatHijri(from)}هـ — ${formatHijri(to)}هـ</span></div>
    <div class="box"><b>عدد الحالات الظاهرة:</b> ${fmt(cases.length)} — <b>حد 10:</b> ${fmt(levelCount(cases, 10))} — <b>حد 5:</b> ${fmt(levelCount(cases, 5))} — <b>حد 3:</b> ${fmt(levelCount(cases, 3))}${hiddenCases.length ? ` — <b>حالات تم الإجراء:</b> ${fmt(hiddenCases.length)}` : ""}</div>
    <h2>الحالات المتكررة (${fmt(cases.length)})</h2>
    ${cases.length ? cases.map(c => block(c, false)).join("") : `<p>لا توجد حالات ظاهرة في هذه الفترة.</p>`}
    ${hiddenCases.length ? `<h2>حالات تم عمل الإجراء اللازم معها (${fmt(hiddenCases.length)})</h2>${hiddenCases.map(c => block(c, true)).join("")}` : ""}
    <div class="footer">تم إنشاء هذا التقرير من نظام راصد — ${escapeHtml(settings?.school?.name || "")} — ${new Date().toLocaleString("ar-SA", { timeZone: "Asia/Riyadh" })}</div>`;
  return printDocument({
    title: "تقرير الحالات المتكررة", body, settings,
    extraCSS: `
      .case-block { border: 1px solid #999; border-radius: 2mm; padding: 2.5mm 3mm; margin: 3mm 0; break-inside: avoid; }
      .case-block-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 4mm; border-bottom: 1px solid #ddd; padding-bottom: 1.5mm; margin-bottom: 1.5mm; }
      .case-block-head b { font-size: 11pt; }
      .case-block-head span { display: block; font-size: 8pt; color: #555; margin-top: 1mm; }
      .case-block-badges { display: flex; gap: 2mm; flex-wrap: wrap; }
      .case-block-badges span { background: #f1f3ed; border: 1px solid #ddd; border-radius: 2mm; padding: .7mm 1.5mm; font-size: 7.5pt; color: #333; white-space: nowrap; }
      .action-table { font-size: 8pt; margin: 1.5mm 0; }
      .action-table td, .action-table th { padding: 1mm 1.4mm; }
    `
  });
}

/* ---------------- ملف الحالة: غلاف + جميع الوثائق ---------------- */
const CASE_DOCS = [
  { key: "referral", title: "إحالة إلى الموجه الطلابي" },
  { key: "notice", title: "إشعار ولي الأمر" },
  { key: "meeting", title: "اجتماع مع ولي الأمر" },
  { key: "pledge", title: "أخذ تعهد خطي" },
  { key: "committee", title: "إحالة لجنة التوجيه الطلابي" }
];
function docsFor(c) {
  return [...CASE_DOCS];
}
function docValue(c, key) {
  return (c.actionList || []).some(a => a.type === key);
}
function studentDocLine(c) {
  return `<div class="doc-box"><b>الطالب:</b> ${escapeHtml(c.student.name)} — <b>رقم الطالب:</b> ${escapeHtml(c.student.studentId || "")} — <b>الصف:</b> ${escapeHtml(stageName(c.student.stageId))} / ${escapeHtml(classLabel(c.student.classNo, c.student.stageId))}${c.student.phone ? ` — <b>جوال ولي الأمر:</b> ${escapeHtml(c.student.phone)}` : ""}</div>`;
}
function docHead(title, c, settings) {
  return `${schoolHeader(settings)}<div class="doc-title">${escapeHtml(title)}</div>
    <div class="doc-meta"><span>التاريخ: ${formatHijri(todayISO())}هـ</span><span>ملف الحالة: ${escapeHtml(c.student.studentId || c.student.id)}</span></div>
    ${studentDocLine(c)}`;
}
function caseStatsTable(c) {
  return `<table class="doc-table"><thead><tr><th>البند</th><th>القيمة</th></tr></thead><tbody>
    <tr><td>إجمالي أيام الغياب</td><td class="num">${fmt(c.totals.absent || c.count || 0)}</td></tr>
    <tr><td>بعذر</td><td class="num">${fmt(c.totals.excused || 0)}</td></tr>
    <tr><td>بدون عذر</td><td class="num">${fmt(c.totals.unexcused || 0)}</td></tr>
    <tr><td>التأخر</td><td class="num">${fmt(c.totals.late || 0)}</td></tr>
    <tr><td>مستوى الإجراء</td><td class="num">${fmt(c.level)} أيام</td></tr>
    <tr><td>آخر حالة</td><td>${c.totals.last ? formatHijri(c.totals.last) + "هـ" : "—"}</td></tr>
  </tbody></table>`;
}
function monthsTable(records) {
  const map = new Map();
  for (const r of records || []) {
    const h = formatHijri(r.date).split("/");
    const key = `${h[0]}/${h[1]}`;
    const row = map.get(key) || { key, total: 0, excused: 0, unexcused: 0, late: 0 };
    row.total++;
    if (r.mode === "late") row.late++;
    else if (r.excused) row.excused++;
    else row.unexcused++;
    map.set(key, row);
  }
  const rows = Array.from(map.values()).sort((a, b) => a.key.localeCompare(b.key, "ar", { numeric: true }));
  return `<table class="doc-table"><thead><tr><th>الشهر الهجري</th><th>أيام الغياب</th><th>بعذر</th><th>بدون عذر</th><th>تأخر</th></tr></thead><tbody>
    ${rows.map(r => `<tr><td>${escapeHtml(r.key)}</td><td class="num">${fmt(r.total)}</td><td class="num">${fmt(r.excused)}</td><td class="num">${fmt(r.unexcused)}</td><td class="num">${fmt(r.late)}</td></tr>`).join("") || `<tr><td colspan="5" style="text-align:center">لا توجد أيام مسجلة</td></tr>`}
  </tbody></table>`;
}
function datesTable(records) {
  const rows = (records || []).slice().sort((a, b) => a.date.localeCompare(b.date)).map((r, i) =>
    `<tr><td class="num">${i + 1}</td><td>${formatHijri(r.date)}هـ</td><td>${weekdayName(r.date)}</td><td>${r.mode === "late" ? "تأخر" : r.excused ? "غياب بعذر" : "غياب بدون عذر"}</td></tr>`
  ).join("");
  return `<table class="doc-table"><thead><tr><th>م</th><th>التاريخ</th><th>اليوم</th><th>النوع</th></tr></thead><tbody>${rows || `<tr><td colspan="4" style="text-align:center">لا توجد أيام مسجلة</td></tr>`}</tbody></table>`;
}
function coverHTML(c, settings, categoryLabel, reference, from, to) {
  const docs = docsFor(c);
  return `<section class="case-section case-cover">
    ${schoolHeader(settings)}
    <div class="doc-title">ملف الحالة المتكررة</div>
    <div class="doc-meta"><span>الفئة: ${escapeHtml(categoryLabel)} — ${escapeHtml(reference)}</span><span>الفترة: ${formatHijri(from)}هـ — ${formatHijri(to)}هـ</span></div>
    ${studentDocLine(c)}
    <h3>جدول إحصائي بأيام الغياب</h3>
    ${caseStatsTable(c)}
    <h3>ملخص شهري</h3>
    ${monthsTable(c.records)}
    <h3>أيام الغياب بالتواريخ</h3>
    ${datesTable(c.records)}
    <h3>الوثائق المرفقة</h3>
    <table class="doc-table"><thead><tr><th>الوثيقة</th><th>الحالة</th></tr></thead><tbody>
      ${docs.map(d => `<tr><td>${escapeHtml(d.title)}</td><td>${docValue(c, d.key) ? "منفذة / مسجلة" : "للتوقيع"}</td></tr>`).join("")}
    </tbody></table>
    ${signatures(settings, ["الموجه الطلابي", "قائد المدرسة"])}
  </section>`;
}
function docSection(c, settings, title, body, roles = ["الموجه الطلابي", "قائد المدرسة", "ولي الأمر"]) {
  return `<section class="case-section case-doc">
    ${docHead(title, c, settings)}
    ${body}
    ${signatures(settings, roles)}
  </section>`;
}
function caseStatsLine(c) {
  return `<p class="case-line"><b>إحصائية الغياب:</b> بعذر <b>${fmt(c.totals?.excused || 0)}</b> — بدون عذر <b>${fmt(c.totals?.unexcused || 0)}</b> — الإجمالي <b>${fmt(c.totals?.absent ?? c.count)}</b>.</p>`;
}
function referralBody(c, reference) {
  return `<p class="lead">إلى: الموجه الطلابي بالمدرسة</p>
    <p class="lead">السلام عليكم ورحمة الله وبركاته،</p>
    <p>نحيل إليكم الطالب الموضح أعلاه؛ نظراً لتكرار ${escapeHtml(reference)}، حيث بلغ مجموع أيام الغياب <b>${fmt(c.count)}</b> يوماً، وقد بلغ مستوى الإجراء <b>${fmt(c.level)}</b> أيام.</p>
    ${caseStatsLine(c)}
    <h3>إجراءات الموجه الطلابي</h3>
    <ol class="list"><li>دراسة الحالة والاجتماع بولي الأمر.</li><li>إعداد خطة تربوية علاجية ومتابعة تنفيذها.</li><li>توثيق الإجراءات في ملف الحالة.</li></ol>
    <div class="referral-blank">${'<div class="referral-line"></div>'.repeat(5)}</div>
    <p>وتفضلوا بقبول فائق الاحترام والتقدير.</p>`;
}
function noticeBody(c) {
  return `<p class="lead">ولي الأمر المحترم / والد الطالب ${escapeHtml(c.student.name)}</p>
    <p class="lead">السلام عليكم ورحمة الله وبركاته،</p>
    <p>نفيدكم بأن ابنكم تغيب عن المدرسة <b>${fmt(c.count)}</b> يوماً، وقد بلغ مستوى المتابعة <b>${fmt(c.level)}</b> أيام، وذلك وفق ما ورد في ${escapeHtml(referenceText(c))}.</p>
    ${caseStatsTable(c)}
    <p>نأمل منكم الحضور إلى المدرسة خلال <b>ثلاثة أيام دراسية</b> من تاريخ هذا الإشعار للاجتماع مع الموجه الطلابي، ومناقشة أسباب الغياب ووضع الخطة التربوية المناسبة.</p>
    <p>في حال عدم التعاون، ستُتخذ الإجراءات النظامية المنصوص عليها في لائحة السلوك والمواظبة.</p>
    <p>وتفضلوا بقبول فائق الاحترام والتقدير.</p>`;
}
function referenceText(c) { return c.level >= 10 ? "المادة (34) من لائحة السلوك والمواظبة" : "لائحة السلوك والمواظبة"; }
function meetingBody(c) {
  return `<p class="lead">محضر اجتماع مع ولي الأمر</p>
    <table class="doc-table"><tbody>
      <tr><th>التاريخ</th><td>${formatHijri(todayISO())}هـ</td><th>المكان</th><td>المدرسة</td></tr>
      <tr><th>الحضور</th><td colspan="3">الموجه الطلابي / قائد المدرسة / ولي الأمر / الطالب</td></tr>
      <tr><th>سبب الاجتماع</th><td colspan="3">تكرار غياب الطالب ${fmt(c.count)} يوماً — ${fmt(c.level)} أيام.</td></tr>
    </tbody></table>
    <h3>محاور الاجتماع</h3>
    <ol class="list"><li>مناقشة أسباب الغياب.</li><li>مراجعة الخطة التربوية والعلاجية.</li><li>تحديد الالتزامات والمتابعة.</li></ol>
    <h3>التوصيات والالتزامات</h3>
    <div class="blank-box">${"<div class='blank-line'></div>".repeat(4)}</div>`;
}
function pledgeBody(c) {
  return `<p class="lead">أقر أنا ولي أمر الطالب: <b>${escapeHtml(c.student.name)}</b> — ${escapeHtml(stageName(c.student.stageId))} / ${escapeHtml(classLabel(c.student.classNo, c.student.stageId))}، بأن ابني قد تغيب عن المدرسة <b>${fmt(c.count)}</b> يوماً، وأتعهد بالالتزام بانتظامه في المدرسة واتباع الخطة التربوية والعلاجية المتفق عليها مع المدرسة.</p>
    <div class="doc-box"><b>عدد أيام الغياب:</b> ${fmt(c.count)} — <b>بعذر:</b> ${fmt(c.totals.excused || 0)} — <b>بدون عذر:</b> ${fmt(c.totals.unexcused || 0)}</div>
    <h3>التزامات ولي الأمر</h3>
    <ol class="list"><li>متابعة حضور الطالب يومياً.</li><li>إبلاغ المدرسة بأي عذر خلال المدة النظامية.</li><li>حضور الاجتماعات والمتابعة المدرسية.</li></ol>
    <div class="blank-box"><div class="blank-line"></div><div class="blank-line"></div></div>`;
}
function committeeBody(c, reference) {
  return `<p class="lead">إلى: لجنة التوجيه الطلابي بالمدرسة</p>
    <p>السلام عليكم ورحمة الله وبركاته،</p>
    <p>نرفع إليكم حالة الطالب الموضح أعلاه للنظر في تكرار الغياب، حيث بلغ مجموع الغياب <b>${fmt(c.count)}</b> يوماً، وبلغ مستوى الإجراء <b>${fmt(c.level)}</b> أيام، وفق ${escapeHtml(reference)}.</p>
    ${caseStatsTable(c)}
    <h3>التوصيات المقترحة</h3>
    <ol class="list"><li>دراسة الحالة واتخاذ الإجراء التربوي المناسب.</li><li>إعداد خطة علاجية ومتابعة تنفيذها.</li><li>توثيق قرارات اللجنة في ملف الطالب.</li></ol>`;
}
function followupBody(c) {
  const rows = (c.actionList || []).slice().sort((a, b) => (a.at || 0) - (b.at || 0)).map((a, i) =>
    `<tr><td class="num">${i + 1}</td><td>${escapeHtml(a.label || a.type || "")}</td><td>${formatHijri(new Date(a.at).toISOString().slice(0, 10))}هـ</td><td></td></tr>`
  ).join("");
  return `<p class="lead">نموذج متابعة الحالة</p>
    ${studentDocLine(c)}
    <table class="doc-table"><thead><tr><th>م</th><th>الإجراء</th><th>التاريخ</th><th>النتيجة / الملاحظات</th></tr></thead><tbody>
      ${rows || `<tr><td colspan="4" style="text-align:center">لا توجد إجراءات مسجلة</td></tr>`}
      ${`<tr><td class="num">${(c.actionList || []).length + 1}</td><td>متابعة لاحقة</td><td>${formatHijri(todayISO())}هـ</td><td></td></tr>`}
      ${`<tr><td class="num">${(c.actionList || []).length + 2}</td><td>متابعة لاحقة</td><td></td><td></td></tr>`}
    </tbody></table>
    <p>الخطوة التالية: <span class="blank-inline"></span></p>`;
}
function protectionBody(c) {
  return `<p class="lead">إلى: الجهات ذات الاختصاص — حماية الطفل</p>
    <p>السلام عليكم ورحمة الله وبركاته،</p>
    <p>نرفع إليكم حالة الطالب الموضح أعلاه، وذلك بعد بلوغ غيابه <b>${fmt(c.count)}</b> يوماً، وتطبيق الإجراءات التربوية المقررة، وحاجة الحالة إلى متابعة وفق الأنظمة ذات الصلة.</p>
    ${caseStatsTable(c)}
    <p>نأمل اتخاذ ما يلزم من إجراءات ومتابعة الحالة.</p>`;
}
function educationBody(c) {
  return `<p class="lead">إلى: إدارة التعليم بمنطقة مكة المكرمة</p>
    <p>السلام عليكم ورحمة الله وبركاته،</p>
    <p>نشعركم بحالة الطالب الموضح أعلاه، بعد بلوغ غيابه <b>${fmt(c.count)}</b> يوماً، وتطبيق الإجراءات التربوية، وذلك وفق ما تقتضيه المصلحة التعليمية.</p>
    ${caseStatsTable(c)}
    <p>وتفضلوا بقبول فائق الاحترام.</p>`;
}
function packageHTML(c, settings, categoryLabel, reference, from, to) {
  const docs = docsFor(c);
  const body = docs.map(d => {
    let inner = "";
    if (d.key === "referral") inner = referralBody(c, reference);
    else if (d.key === "notice") inner = noticeBody(c);
    else if (d.key === "meeting") inner = meetingBody(c);
    else if (d.key === "pledge") inner = pledgeBody(c);
    else if (d.key === "committee") inner = committeeBody(c, reference);
    else if (d.key === "followup") inner = followupBody(c);
    else if (d.key === "protection") inner = protectionBody(c);
    else if (d.key === "education") inner = educationBody(c);
    const roles = d.key === "referral" ? ["وكيل المدرسة", "قائد المدرسة", "ولي الأمر"] : undefined;
    return docSection(c, settings, d.title, inner, roles);
  }).join("");
  return coverHTML(c, settings, categoryLabel, reference, from, to) + body;
}
const PACKAGE_CSS = `
  .case-section { page-break-before: always; break-before: page; }
  .case-section:first-of-type { page-break-before: auto; break-before: auto; }
  .doc-title { text-align: center; font-size: 16pt; font-weight: 800; margin: 2mm 0 2mm; color: #0b3d2e; }
  .doc-meta { display: flex; justify-content: space-between; gap: 4mm; font-size: 8.5pt; color: #444; margin-bottom: 2mm; }
  .doc-box { border: 1px solid #999; border-radius: 2mm; padding: 2mm 3mm; margin: 2mm 0; background: #fafafa; }
  .doc-table { font-size: 8.3pt; }
  .doc-table th { width: auto; }
  .doc-table th[colspan], .doc-table td[colspan] { text-align: center; }
  .case-doc h3 { margin: 3mm 0 1.5mm; font-size: 10.5pt; color: #0b513d; }
  .case-doc .lead { font-size: 10.5pt; }
  .case-line { font-size: 8.4pt; line-height: 1.5; margin: 1.5mm 0 2mm; padding: 1.2mm 2mm; background: #f4f8f4; border: 1px solid #d5e2d9; border-radius: 1.5mm; }
  .blank-box { border: 1px dashed #999; border-radius: 2mm; padding: 2mm; min-height: 18mm; }
  .blank-line { border-bottom: 1px dotted #777; height: 7mm; }
  .referral-blank { margin: 3mm 0 2mm; }
  .referral-line { border-bottom: 1px dotted #777; height: 7mm; }
  .referral-days { font-size: 8pt; margin: 1mm 0 2mm; }
  .referral-days th, .referral-days td { padding: 1mm 1.2mm; }
  .blank-inline { display: inline-block; border-bottom: 1px dotted #777; min-width: 60mm; }
`;
export function printReferralBatch({ cases = [], settings, reference = "لائحة السلوك والمواظبة", title = "إحالات الطلاب" }) {
  const body = cases.map(c => docSection(
    c, settings, "إحالة إلى الموجه الطلابي", referralBody(c, reference),
    ["وكيل المدرسة", "قائد المدرسة", "ولي الأمر"]
  )).join("");
  return printDocument({ title, body, settings, includeHeader: false, extraCSS: PACKAGE_CSS });
}

export function printCaseFile({ caseData, settings, categoryLabel, reference, from, to }) {
  return printDocument({
    title: "ملف الحالة المتكررة — " + caseData.student.name,
    body: packageHTML(caseData, settings, categoryLabel, reference, from, to),
    settings, includeHeader: false, extraCSS: PACKAGE_CSS
  });
}
export function printCaseFiles({ cases = [], settings, categoryLabel, reference, from, to }) {
  const body = cases.map(c => packageHTML(c, settings, categoryLabel, reference, from, to)).join("");
  return printDocument({
    title: "ملفات الحالات المتكررة", body, settings, includeHeader: false, extraCSS: PACKAGE_CSS
  });
}

