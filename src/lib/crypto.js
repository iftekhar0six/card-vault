const enc = new TextEncoder();
const dec = new TextDecoder();
const ITERATIONS = 310000;

function toBase64(bytes) {
  let binary = "";
  bytes.forEach(b => binary += String.fromCharCode(b));
  return btoa(binary);
}
function fromBase64(value) {
  return Uint8Array.from(atob(value), c => c.charCodeAt(0));
}
async function deriveKey(password, salt) {
  const material = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: ITERATIONS, hash: "SHA-256" },
    material, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]
  );
}
export async function encryptVault(records, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt);
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(JSON.stringify(records)));
  return { format: "vault-encrypted-backup", version: 1, kdf: "PBKDF2-SHA256", iterations: ITERATIONS, cipher: "AES-256-GCM", salt: toBase64(salt), iv: toBase64(iv), data: toBase64(new Uint8Array(ciphertext)), createdAt: new Date().toISOString() };
}
export async function decryptVault(backup, password) {
  if (backup?.format !== "vault-encrypted-backup" || backup?.version !== 1) throw new Error("This is not a supported encrypted vault backup.");
  const key = await deriveKey(password, fromBase64(backup.salt));
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(backup.iv) }, key, fromBase64(backup.data));
  const payload = JSON.parse(dec.decode(plain));
  // Version 1 backups stored a plain record array. The profile-aware format stores
  // { schemaVersion, profiles, records }; accept both for backwards compatibility.
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === "object" && Array.isArray(payload.records) && Array.isArray(payload.profiles)) return payload;
  throw new Error("Backup data is invalid.");
}
