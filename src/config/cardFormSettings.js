export const bankCardTypes = ["Debit", "Credit", "Prepaid", "ATM-only", "Other"];
export const cardNetworks = ["Visa", "Mastercard", "RuPay", "American Express", "Discover", "Other"];

export const governmentDocumentTypes = [
  "Government ID", "National identity card", "Passport", "Driving licence", "Tax ID", "Residence permit", "Other government document",
];

export const otherRecordTypes = ["Student ID", "Employee ID", "Insurance", "Membership", "Medical / emergency", "Other"];

export const suggestedFields = {
  "Government ID": ["ID name", "ID number", "Full legal name", "Date of birth", "Issuing authority", "Issue date", "Expiry date", "Address"],
  "National identity card": ["ID name", "ID number", "Full legal name", "Date of birth", "Issuing authority", "Issue date", "Expiry date", "Address"],
  Passport: ["Passport number", "Full legal name", "Nationality", "Date of birth", "Issuing country", "Issue date", "Expiry date"],
  "Driving licence": ["Licence number", "Full legal name", "Date of birth", "Issuing authority", "Vehicle class", "Issue date", "Expiry date"],
  "Tax ID": ["Tax ID name", "Tax ID number", "Full legal name", "Issuing authority", "Issue date"],
  "Residence permit": ["Permit number", "Full legal name", "Country", "Permit type", "Issue date", "Expiry date"],
  "Other government document": ["Document name", "Document number", "Full legal name", "Issuing authority", "Issue date", "Expiry date"],
  "Student ID": ["Institution", "Student number", "Full name", "Department", "Course", "Valid until"],
  "Employee ID": ["Employer", "Employee number", "Full name", "Department", "Job title", "Valid until"],
  Insurance: ["Provider", "Policy number", "Member name", "Plan", "Emergency phone", "Valid until"],
  Membership: ["Organization", "Membership number", "Member name", "Tier", "Valid until"],
  "Medical / emergency": ["Provider", "Member / patient name", "Reference number", "Emergency contact", "Notes"],
  Other: ["Reference name", "Reference number", "Owner", "Notes"],
};
