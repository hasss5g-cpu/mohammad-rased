/* ============================================================
   راصد — سحب قاعدة الطلاب من ملف StudentGuidance
   ============================================================ */
import { normalizePhone } from "./core.js";

let xlsxPromise = null;

export function loadXLSX() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  if (xlsxPromise) return xlsxPromise;
  xlsxPromise = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "./vendor/xlsx.full.min.js";
    s.onload = () => resolve(window.XLSX);
    s.onerror = () => reject(new Error("تعذر تحميل قارئ Excel. أعد تحميل الصفحة ثم حاول مرة أخرى."));
    document.head.appendChild(s);
  });
  return xlsxPromise;
}

const clean = v => String(v ?? "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
const headerKey = v => clean(v).replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");

function stageFromValue(value) {
  const text = headerKey(value);
  if (/الاول|اول/.test(text)) return 1;
  if (/الثاني|ثاني/.test(text)) return 2;
  if (/الثالث|ثالث/.test(text)) return 3;
  const digits = String(value ?? "").replace(/\D/g, "");
  if (!digits) return 0;
  const code = digits.padStart(4, "0");
  if (code.startsWith("07") || digits === "7") return 1;
  if (code.startsWith("08") || digits === "8") return 2;
  if (code.startsWith("09") || digits === "9") return 3;
  const first = Number(digits[0]);
  if (first >= 7 && first <= 9) return first - 6;
  const n = Number(digits);
  return n >= 1 && n <= 3 ? n : 0;
}

function normalizeStudentId(value) {
  let s = clean(value);
  if (/^\d+(?:\.0+)?$/.test(s)) s = s.replace(/\.0+$/, "");
  s = s.replace(/\D/g, "");
  if (s && s.length < 10) s = s.padStart(10, "0");
  return s;
}

export function parseStudentGuidance(XLSX, buffer) {
  const wb = XLSX.read(buffer, { type: "array", cellDates: false });
  const issues = [];
  let chosen = null;
  for (const sheetName of wb.SheetNames) {
    const ws = wb.Sheets[sheetName];
    if (!ws) continue;
    const table = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: "" });
    let headerIndex = -1;
    let cols = null;
    for (let i = 0; i < Math.min(table.length, 40); i++) {
      const row = table[i] || [];
      const idx = (patterns) => row.findIndex(cell => patterns.some(p => headerKey(cell).includes(p)));
      const name = idx(["اسم الطالب", "اسم الطالبة", "الاسم"]);
      const studentId = idx(["رقم الطالب", "رقم الطالبة", "السجل المدني", "الهوية"]);
      if (name >= 0 && studentId >= 0) {
        headerIndex = i;
        cols = {
          name, studentId,
          phone: idx(["الجوال", "الهاتف", "الجوالة"]),
          classNo: idx(["الفصل"]),
          stage: idx(["رقم الصف", "الصف", "المرحلة"])
        };
        break;
      }
    }
    if (headerIndex >= 0) { chosen = { sheetName, table, headerIndex, cols }; break; }
  }
  if (!chosen) throw new Error("لم أجد جدول قاعدة الطلاب في الملف. تأكد أنه ملف StudentGuidance الصادر من نور.");
  const { sheetName, table, headerIndex, cols } = chosen;
  const rows = [];
  const seen = new Set();
  for (let i = headerIndex + 1; i < table.length; i++) {
    const row = table[i] || [];
    const name = clean(row[cols.name]);
    const studentId = normalizeStudentId(row[cols.studentId]);
    if (!name && !studentId) continue;
    if (!name || !studentId) {
      if (name || studentId) issues.push({ row: i + 1, reason: "اسم أو رقم طالب مفقود" });
      continue;
    }
    const classNo = Number(String(row[cols.classNo] ?? "").replace(/\D/g, ""));
    const stageId = stageFromValue(cols.stage >= 0 ? row[cols.stage] : "");
    if (!stageId || !classNo) {
      issues.push({ row: i + 1, name, reason: "تعذر قراءة المرحلة أو الفصل" });
      continue;
    }
    if (seen.has(studentId)) {
      issues.push({ row: i + 1, name, reason: "رقم طالب مكرر — تم تجاهل التكرار" });
      continue;
    }
    seen.add(studentId);
    rows.push({
      studentId, name,
      stageId, classNo,
      phone: cols.phone >= 0 ? normalizePhone(row[cols.phone]) : ""
    });
  }
  if (!rows.length) throw new Error("لم يتم العثور على طلاب صالحين داخل الملف.");
  return { sheetName, rows, issues };
}

export function compareRoster(rows, students) {
  const norm = v => String(v ?? "").replace(/\D/g, "").replace(/^0+/, "");
  const map = new Map();
  for (const s of students) {
    const key = norm(s.studentId);
    if (key && !map.has(key)) map.set(key, s);
  }
  let added = 0, updated = 0, unchanged = 0;
  const seen = new Set();
  for (const r of rows) {
    const key = norm(r.studentId);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    const old = map.get(key);
    if (!old) { added++; continue; }
    const changed = String(old.name || "") !== r.name ||
      String(old.phone || "") !== String(r.phone || "") ||
      Number(old.stageId) !== Number(r.stageId) ||
      Number(old.classNo) !== Number(r.classNo) ||
      old.active === false;
    if (changed) updated++; else unchanged++;
  }
  let deactivated = 0;
  for (const s of students) {
    if (s.active === false) continue;
    if (!seen.has(norm(s.studentId))) deactivated++;
  }
  return { added, updated, unchanged, deactivated, total: rows.length };
}
