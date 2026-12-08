import { useState } from "react";
import { AlertTriangle, CheckCircle2, KeyRound, LockKeyhole, ShieldCheck, X } from "lucide-react";

export default function VaultSettingsModal({ onClose, onChangePassword }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSuccess(false);
    if (!currentPassword) { setError("Enter your current vault password."); return; }
    if (newPassword.length < 10) { setError("Use at least 10 characters for the new password."); return; }
    if (newPassword !== confirmPassword) { setError("The new passwords do not match."); return; }
    if (currentPassword === newPassword) { setError("Choose a password different from the current one."); return; }

    setBusy(true);
    try {
      await onChangePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setSuccess(true);
    } catch (cause) {
      setError(cause?.message || "Password could not be changed. Check your current password and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop settings-backdrop" onMouseDown={event => event.target === event.currentTarget && !busy && onClose()}>
      <section className="vault-settings-modal" role="dialog" aria-modal="true" aria-labelledby="vault-settings-title">
        <header className="settings-modal-head">
          <div className="settings-heading-icon"><KeyRound size={21} /></div>
          <div className="settings-heading-copy">
            <p className="eyebrow">SECURITY & PREFERENCES</p>
            <h2 id="vault-settings-title">Vault settings</h2>
            <p>Update the password that encrypts your saved cards.</p>
          </div>
          <button type="button" className="icon-button" onClick={onClose} disabled={busy} aria-label="Close settings"><X size={18} /></button>
        </header>

        <div className="settings-security-note"><ShieldCheck size={17} /><span>Your cards and family profiles will be re-encrypted with the new password before it is saved locally. The password itself is never stored.</span></div>

        <form className="vault-password-form" onSubmit={submit}>
          <label>Current vault password<input type="password" autoComplete="current-password" value={currentPassword} onChange={event => setCurrentPassword(event.target.value)} autoFocus /></label>
          <div className="settings-form-divider"><span>NEW PASSWORD</span></div>
          <label>New vault password<input type="password" autoComplete="new-password" value={newPassword} onChange={event => setNewPassword(event.target.value)} placeholder="At least 10 characters" /></label>
          <label>Confirm new password<input type="password" autoComplete="new-password" value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} placeholder="Enter it again" /></label>
          <p className="password-help">Use a unique passphrase and keep an encrypted JSON backup somewhere safe. A forgotten vault password cannot be recovered.</p>
          {error && <p className="error settings-message" role="alert"><AlertTriangle size={15} />{error}</p>}
          {success && <p className="settings-success" role="status"><CheckCircle2 size={16} /> Vault password changed successfully.</p>}
          <footer className="settings-modal-actions"><button type="button" className="button secondary" onClick={onClose} disabled={busy}>Close</button><button type="submit" className="button primary" disabled={busy}><LockKeyhole size={15} />{busy ? "Re-encrypting…" : "Update vault password"}</button></footer>
        </form>
      </section>
    </div>
  );
}
