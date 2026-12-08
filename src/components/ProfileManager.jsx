import { useState } from "react";
import { Users, Plus, Check, Pencil, Trash2, X, UserRound, ShieldCheck } from "lucide-react";
import { siteSettings } from "../config/siteSettings";

function initials(name = "") {
  return name.trim().split(/\s+/).slice(0, 2).map(part => part[0] || "").join("").toUpperCase() || "P";
}

export default function ProfileManager({
  profiles, activeProfileId, counts, onSwitch, onCreate, onRename, onDeleteRequest, onClose,
}) {
  const active = profiles.find(profile => profile.id === activeProfileId) || profiles[0];
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState("");
  const [editName, setEditName] = useState("");
  const [error, setError] = useState("");

  async function submitNew(event) {
    event.preventDefault();
    const name = newName.trim();
    if (!name) { setError("Enter a name for this profile."); return; }
    if (profiles.some(profile => profile.name.toLowerCase() === name.toLowerCase())) {
      setError("A profile with that name already exists."); return;
    }
    try {
      await onCreate({ id: crypto.randomUUID(), name, color: siteSettings.profileColors[profiles.length % siteSettings.profileColors.length], createdAt: new Date().toISOString() });
      setNewName("");
      setError("");
    } catch (cause) {
      setError(cause?.message || "Could not create the profile. Please try again.");
    }
  }

  function startRename(profile) {
    setEditingId(profile.id);
    setEditName(profile.name);
    setError("");
  }

  async function submitRename(event) {
    event.preventDefault();
    const name = editName.trim();
    if (!name) { setError("Profile name cannot be empty."); return; }
    if (profiles.some(profile => profile.id !== editingId && profile.name.toLowerCase() === name.toLowerCase())) {
      setError("A profile with that name already exists."); return;
    }
    try {
      await onRename(editingId, name);
      setEditingId("");
      setError("");
    } catch (cause) {
      setError(cause?.message || "Could not rename the profile. Please try again.");
    }
  }

  return (
    <div className="modal-backdrop profile-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}>
      <section className="profile-modal" role="dialog" aria-modal="true" aria-labelledby="profiles-title">
        <header className="profile-modal-head">
          <div className="profile-modal-icon"><Users size={21} /></div>
          <div className="profile-modal-title"><p className="eyebrow">PERSONAL SPACES</p><h2 id="profiles-title">Family profiles</h2><p>Keep each person's cards organized in their own space.</p></div>
          <button className="icon-button" onClick={onClose} aria-label="Close profile manager"><X size={18} /></button>
        </header>

        <div className="profile-privacy-note"><ShieldCheck size={16} /><span>Profiles organize records inside the same encrypted vault. They are not separate password-protected accounts.</span></div>

        <div className="profile-list">
          {profiles.map(profile => {
            const activeProfile = profile.id === activeProfileId;
            return (
              <div className={`profile-row ${activeProfile ? "profile-row-active" : ""}`} key={profile.id}>
                <div className="profile-avatar" style={{ "--profile-color": profile.color || "#6558d9" }}>{initials(profile.name)}</div>
                <div className="profile-row-info">
                  {editingId === profile.id
                    ? <form className="profile-rename-form" onSubmit={submitRename}>
                        <input autoFocus value={editName} onChange={event => setEditName(event.target.value)} aria-label="New profile name" maxLength={50} />
                        <button type="submit" className="profile-mini-action" title="Save name"><Check size={15} /></button>
                        <button type="button" className="profile-mini-action" onClick={() => { setEditingId(""); setError(""); }} title="Cancel rename"><X size={15} /></button>
                      </form>
                    : <><strong>{profile.name}</strong><small>{counts[profile.id] || 0} saved {(counts[profile.id] || 0) === 1 ? "card" : "cards"}{activeProfile ? " · Current profile" : ""}</small></>}
                </div>
                {activeProfile
                  ? <span className="current-profile-tag"><Check size={13} /> Active</span>
                  : <button className="button secondary profile-switch-button" onClick={() => onSwitch(profile.id)}>Switch</button>}
                <div className="profile-row-actions">
                  <button className="icon-button" onClick={() => startRename(profile)} aria-label={`Rename ${profile.name}`} title="Rename profile"><Pencil size={14} /></button>
                  {profiles.length > 1 && <button className="icon-button profile-delete-action" onClick={() => onDeleteRequest(profile)} aria-label={`Delete ${profile.name}`} title="Delete profile"><Trash2 size={14} /></button>}
                </div>
              </div>
            );
          })}
        </div>

        {error && <p className="error profile-error" role="alert">{error}</p>}
        <form className="add-profile-form" onSubmit={submitNew}>
          <label htmlFor="new-profile-name">Add a family member</label>
          <div className="add-profile-controls">
            <input id="new-profile-name" value={newName} onChange={event => setNewName(event.target.value)} placeholder="e.g. Alex, Parent, Child" maxLength={50} />
            <button className="button primary" type="submit"><Plus size={16} /> Add profile</button>
          </div>
        </form>

        <footer className="profile-modal-footer">
          <span><UserRound size={14} /> {profiles.length} {profiles.length === 1 ? "profile" : "profiles"}</span>
          <button className="button secondary" onClick={onClose}>Done</button>
        </footer>
      </section>
    </div>
  );
}
