const HEADERS = ["id","category","type","subtype","title","issuer","holder","number","expiry","issueDate","dateOfBirth","bankName","network","lastFour","notes","customFields","designIcon","createdAt","updatedAt","themeName"];
const escapeCsv = value => {
  const text = value == null ? "" : typeof value === "object" ? JSON.stringify(value) : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};
export function recordsToCsv(records) {
  return [HEADERS.join(","), ...records.map(r => HEADERS.map(k => escapeCsv(k === "themeName" ? (r.theme?.name || r.themeName || "") : r[k])).join(","))].join("\r\n");
}
function parseCsv(text) {
  const rows = []; let row = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"' && field === "") quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n") { row.push(field.replace(/\r$/, "")); rows.push(row); row = []; field = ""; }
    else field += c;
  }
  if (quoted) throw new Error("This CSV file has an unclosed quoted field. Export it again from your spreadsheet app and retry.");
  if (field || row.length) { row.push(field.replace(/\r$/, "")); rows.push(row); }
  return rows.filter(r => r.some(v => v !== ""));
}
export function csvToRecords(text) {
  const rows = parseCsv(text);
  if (rows.length < 2) throw new Error("CSV must contain a header and at least one record.");
  const headers = rows[0].map(h => h.trim());
  if (!headers.includes("title") || !headers.includes("category")) throw new Error("CSV must include title and category columns. Export a sample CSV first to see the expected format.");
  return rows.slice(1).map((row, index) => {
    const obj = Object.fromEntries(headers.map((h, i) => [h, row[i] || ""]));
    for (const k of ["customFields"]) {
      if (obj[k]) { try { obj[k] = JSON.parse(obj[k]); } catch { obj[k] = []; } }
    }
    return {
      ...obj, id: obj.id || crypto.randomUUID(), customFields: Array.isArray(obj.customFields) ? obj.customFields : [],
      createdAt: obj.createdAt || new Date().toISOString(), updatedAt: new Date().toISOString(),
      title: obj.title || `Imported card ${index + 1}`
    };
  });
}
export function downloadText(filename, text, type = "text/plain;charset=utf-8") {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Revoke after the browser has had a chance to begin the download.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
