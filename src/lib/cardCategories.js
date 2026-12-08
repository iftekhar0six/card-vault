/**
 * High-level group mapping, kept separate from the detailed card form types.
 * BANK = cards issued by a bank; GOVERNMENT = identity/government IDs;
 * OTHERS = student, employee, insurance, membership, and custom records.
 */
export const LIBRARY_CATEGORIES = ["BANK", "GOVERNMENT", "OTHERS"];

export function categoryGroupForRecord(record) {
  const category = String(typeof record === "string" ? record : record?.category || "").trim().toLowerCase();
  if (["bank", "bank card", "bank cards", "credit card", "debit card"].includes(category) || category.startsWith("bank ")) return "BANK";
  if (["government", "government id", "government id card", "identity document", "government document"].includes(category)) return "GOVERNMENT";
  return "OTHERS";
}

export function categoryTitle(value) {
  return ({ "All cards": "All cards", BANK: "Bank", GOVERNMENT: "Government", OTHERS: "Others" })[value] || value;
}

export function categoryHeading(value) {
  return ({ BANK: "Bank cards", GOVERNMENT: "Government IDs", OTHERS: "Other records" })[value] || "Your card library";
}

export function normalizeImportedCategory(category) {
  const value = String(category || "").trim().toLowerCase();
  if (["bank", "bank card", "bank cards", "debit card", "credit card"].includes(value)) return "Bank card";
  if (["government", "government id", "government id card", "government document"].includes(value)) return "Government ID";
  if (["others", "other"].includes(value)) return "Other";
  if (value === "identity document") return "Identity document";
  if (value === "student id") return "Student ID";
  if (value === "employee id") return "Employee ID";
  if (value === "insurance") return "Insurance";
  if (value === "membership") return "Membership";
  return category || "Other";
}
