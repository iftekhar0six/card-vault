import * as XLSX from "xlsx";
const HEADERS = ["id","category","type","subtype","title","issuer","holder","number","expiry","issueDate","dateOfBirth","bankName","network","lastFour","notes","customFields","designIcon","createdAt","updatedAt","themeName"];
export function recordsToXlsx(records) {
  const rows = records.map(r => Object.fromEntries(HEADERS.map(k => [k, ["customFields"].includes(k) ? JSON.stringify(r[k] || []) : k === "themeName" ? (r.theme?.name || r.themeName || "") : (r[k] ?? "")])));
  // Always include a header row, even when the current profile has no records.
  const ws = XLSX.utils.aoa_to_sheet([HEADERS, ...rows.map(row => HEADERS.map(header => row[header] ?? ""))]);
  ws["!cols"] = HEADERS.map(h => ({ wch: Math.min(Math.max(h.length + 3, 16), 32) }));
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Vault cards");
  return XLSX.write(wb, { bookType: "xlsx", type: "array" });
}
export function xlsxToRecords(buffer) {
  const wb = XLSX.read(buffer, { type: "array" });
  if (!wb.SheetNames.length) throw new Error("The Excel file contains no worksheet.");
  const ws = wb.Sheets[wb.SheetNames[0]];
  if (!ws) throw new Error("The first worksheet could not be read.");
  const rows = XLSX.utils.sheet_to_json(ws, { defval: "" });
  if (!rows.length) throw new Error("The spreadsheet contains no records.");
  return rows.map((obj, index) => {
    let customFields = [];
    try { customFields = typeof obj.customFields === "string" ? JSON.parse(obj.customFields || "[]") : obj.customFields || []; } catch {}
    return { ...obj, id: obj.id || crypto.randomUUID(), title: String(obj.title || `Imported card ${index+1}`), category: String(obj.category || "Other"), number: String(obj.number || ""), customFields: Array.isArray(customFields) ? customFields : [], createdAt: obj.createdAt || new Date().toISOString(), updatedAt: new Date().toISOString(), theme: null };
  });
}
