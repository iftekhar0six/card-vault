import { useEffect, useMemo, useRef, useState } from "react";
import {
  Search, Plus, ShieldCheck, Moon, Sun, LockKeyhole, WalletCards, CreditCard,
  IdCard, FileUp, FileDown, X, Eye, EyeOff, Pencil, Trash2,
  CircleHelp, Check, AlertTriangle, Menu, ArrowUpDown, Layers,
  FileSpreadsheet, Users, Settings2,
} from "lucide-react";
import CardForm from "./components/CardForm";
import ProfileManager from "./components/ProfileManager";
import PrivacyNotice from "./components/PrivacyNotice";
import VaultSettingsModal from "./components/VaultSettingsModal";
import { pickRandomTheme, resolveCardTheme } from "./themes/cardThemes";
import { getCardIconComponent, pickRandomCardIcon, resolveCardIconName } from "./themes/cardArtwork";
import { readRecords, writeRecords, clearStoredVault } from "./lib/storage";
import { encryptVault, decryptVault } from "./lib/crypto";
import { recordsToCsv, csvToRecords, downloadText } from "./lib/spreadsheet";
import { recordsToXlsx, xlsxToRecords } from "./lib/xlsx";
import { siteSettings } from "./config/siteSettings";
import { categoryGroupForRecord, categoryTitle, categoryHeading, normalizeImportedCategory } from "./lib/cardCategories";

const CATEGORIES = siteSettings.cardCategories;
const SORT_OPTIONS = siteSettings.sortOptions;
const GROUP_OPTIONS = siteSettings.groupOptions;
const glyphs = {
  BANK: CreditCard, GOVERNMENT: IdCard, OTHERS: WalletCards,
  "Bank card": CreditCard, "Government ID": IdCard, "Identity document": IdCard,
  "Student ID": IdCard, "Employee ID": IdCard, Insurance: ShieldCheck,
  Membership: WalletCards, Other: WalletCards,
};
const mask = value => value ? "•••• •••• •••• " + String(value).slice(-4) : "No number added";
const makeDefaultProfile = () => ({
  id: crypto.randomUUID(), name: siteSettings.defaultProfileName, color: siteSettings.profileColors[0], createdAt: new Date().toISOString(),
});
const initials = (name = "") => name.trim().split(/\s+/).slice(0, 2).map(part => part[0] || "").join("").toUpperCase() || "P";

function defaultProfileUiPreferences() {
  return { query: "", category: "All cards", view: "grid", sortBy: siteSettings.defaultSort, groupBy: siteSettings.defaultGrouping };
}

function readStoredProfileUiPreferences(profileId, allowLegacy = false) {
  const defaults = defaultProfileUiPreferences();
  if (!profileId) return defaults;
  try {
    const raw = localStorage.getItem(siteSettings.profileUiPreferencesStorageKey);
    const all = raw ? JSON.parse(raw) : {};
    const saved = all?.[profileId];
    if (saved && typeof saved === "object") {
      return {
        query: "",
        category: ["All cards", "BANK", "GOVERNMENT", "OTHERS"].includes(saved.category) ? saved.category : defaults.category,
        view: ["grid", "list"].includes(saved.view) ? saved.view : defaults.view,
        sortBy: SORT_OPTIONS.some(option => option.value === saved.sortBy) ? saved.sortBy : defaults.sortBy,
        groupBy: GROUP_OPTIONS.some(option => option.value === saved.groupBy) ? saved.groupBy : defaults.groupBy,
      };
    }
    // Migrate the old global preferences exactly once, to the first profile that unlocks.
    if (allowLegacy && Object.keys(all || {}).length === 0) {
      const oldCategory = localStorage.getItem(siteSettings.categoryPreferenceStorageKey);
      const oldView = localStorage.getItem(siteSettings.viewPreferenceStorageKey);
      const oldSort = localStorage.getItem(siteSettings.sortPreferenceStorageKey);
      const oldGroup = localStorage.getItem(siteSettings.groupPreferenceStorageKey);
      return {
        query: "",
        category: ["All cards", "BANK", "GOVERNMENT", "OTHERS"].includes(oldCategory) ? oldCategory : defaults.category,
        view: ["grid", "list"].includes(oldView) ? oldView : defaults.view,
        sortBy: SORT_OPTIONS.some(option => option.value === oldSort) ? oldSort : defaults.sortBy,
        groupBy: GROUP_OPTIONS.some(option => option.value === oldGroup) ? oldGroup : defaults.groupBy,
      };
    }
  } catch (error) {
    console.warn("Unable to read profile preferences:", error);
  }
  return defaults;
}

function writeStoredProfileUiPreferences(profileId, preferences) {
  if (!profileId) return;
  try {
    const raw = localStorage.getItem(siteSettings.profileUiPreferencesStorageKey);
    const all = raw ? JSON.parse(raw) : {};
    // Search text is intentionally not saved: it may contain sensitive ID/card fragments.
    const { query: _query, ...safePreferences } = preferences || {};
    all[profileId] = { ...defaultProfileUiPreferences(), ...safePreferences, query: "" };
    localStorage.setItem(siteSettings.profileUiPreferencesStorageKey, JSON.stringify(all));
  } catch (error) {
    console.warn("Unable to save profile preferences:", error);
  }
}

const toTheme = record => resolveCardTheme(record);

function LockScreen({ mode, onUnlock, onCreate, onErase }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [eraseOpen, setEraseOpen] = useState(false);
  const [eraseText, setEraseText] = useState("");
  const [eraseError, setEraseError] = useState("");
  const create = mode === "create";

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (password.length < 10) { setError("Use at least 10 characters for your vault password."); return; }
    if (create && password !== confirm) { setError("The passwords do not match."); return; }
    setBusy(true);
    try {
      if (create) await onCreate(password);
      else await onUnlock(password);
    } catch {
      setError(create ? "Could not create the vault. Please try again." : "Unable to unlock. Check your password or restore a valid backup.");
    } finally {
      setBusy(false);
    }
  }

  async function eraseVault() {
    if (eraseText !== "ERASE") { setEraseError("Type ERASE exactly to confirm."); return; }
    setBusy(true);
    try { await onErase(); } catch { setEraseError("Could not erase local vault data. Please try again."); setBusy(false); }
  }

  return (
    <main className="lock-page">
      <section className="lock-card">
        <div className="brand-mark large"><WalletCards size={26} /></div>
        <p className="eyebrow">YOUR PERSONAL CARD LIBRARY</p>
        <h1>{create ? "Create your vault" : "Welcome back"}</h1>
        <p className="muted lock-copy">{create
          ? "Set a strong password. Your records are encrypted on this device; the password cannot be recovered if you forget it."
          : "Enter your vault password to decrypt your cards on this device."}</p>
        <form onSubmit={submit} className="lock-form">
          <label>Vault password
            <input autoFocus type="password" autoComplete={create ? "new-password" : "current-password"}
              value={password} onChange={event => setPassword(event.target.value)} placeholder="At least 10 characters" />
          </label>
          {create && <label>Confirm password
            <input type="password" autoComplete="new-password" value={confirm}
              onChange={event => setConfirm(event.target.value)} placeholder="Re-enter password" />
          </label>}
          {error && <p role="alert" className="error">{error}</p>}
          <button className="button primary full" disabled={busy}>{busy ? "Please wait…" : create ? "Create encrypted vault" : "Unlock vault"}</button>
        </form>
        <div className="privacy-note"><ShieldCheck size={17} /><span>Encrypted on this device. No account, server, or tracking.</span></div>
        {!create && <button type="button" className="text-action forgot-vault-action" onClick={() => { setEraseOpen(true); setEraseText(""); setEraseError(""); }}>Forgot password? Erase vault data</button>}
        {create && <p className="tiny-note">Your vault password cannot be recovered. Keep an encrypted backup in a safe place.</p>}
      </section>
      {eraseOpen && <div className="modal-backdrop" role="presentation">
        <section className="confirm-modal erase-modal" role="dialog" aria-modal="true" aria-labelledby="erase-title">
          <div className="brand-mark"><AlertTriangle size={20} /></div>
          <h2 id="erase-title">Erase this vault?</h2>
          <p>This permanently deletes all encrypted cards and family profiles stored in this browser. It cannot be undone. An encrypted backup can still be restored later if you have its password.</p>
          <label className="erase-confirm-label">Type <strong>ERASE</strong> to confirm
            <input value={eraseText} onChange={event => setEraseText(event.target.value)} autoComplete="off" placeholder="ERASE" />
          </label>
          {eraseError && <p role="alert" className="error">{eraseError}</p>}
          <div className="form-actions">
            <button className="button secondary" onClick={() => setEraseOpen(false)} disabled={busy}>Cancel</button>
            <button className="button danger-button" onClick={eraseVault} disabled={busy || eraseText !== "ERASE"}><Trash2 size={15} />{busy ? "Erasing…" : "Erase all data"}</button>
          </div>
        </section>
      </div>}
    </main>
  );
}

function CardTile({ record, onOpen, selected, onSelect, index = 0 }) {
  const theme = toTheme(record);
  const group = categoryGroupForRecord(record);
  const Icon = glyphs[group] || WalletCards;
  const ArtworkIcon = getCardIconComponent(resolveCardIconName(record));
  const badgeLabel = group === "BANK" ? (record.type || "Bank card") : (record.subtype || categoryTitle(group));
  return (
    <article className={`card-tile-wrap ${selected ? "is-selected" : ""}`} style={{ "--tile-index": Math.min(index, 12) }}>
      <label className="card-select" title={selected ? "Deselect card" : "Select card"}>
        <input type="checkbox" checked={selected} onChange={event => onSelect(event.target.checked)} />
        <span className="selection-box"><Check size={12} /></span>
      </label>
      <button className={`vault-card card-pattern-${theme.pattern || "orbit"}`} style={{
        "--card-bg": theme.background, "--card-fg": theme.foreground,
        "--card-muted": theme.muted, "--card-accent": theme.accent
      }} onClick={onOpen} aria-label={`Open ${record.title || "card"} details`}>
        <div className="card-topline">
          <span className="card-chip"><Icon size={16} /></span>
          <span className="card-type">{badgeLabel}</span>
          <span className="card-open-hint">VIEW</span>
        </div>
        <div className="card-main">
          <div className="card-title">{record.title || "Untitled card"}</div>
          <div className="card-number">{mask(record.number)}</div>
        </div>
        <div className="card-bottom">
          <span><small>{group === "BANK" ? "CARDHOLDER" : "ISSUER / OWNER"}</small>
            <strong>{record.holder || record.issuer || record.bankName || "Personal record"}</strong></span>
          <span className="card-mark">{group === "BANK" ? (record.network || "CARD") : "VAULT"}</span>
        </div>
        <span className="card-watermark" aria-hidden="true"><ArtworkIcon size={84} strokeWidth={1.05} /></span>
        <span className="card-shine" aria-hidden="true" />
      </button>
    </article>
  );
}

function DetailModal({ record, onClose, onEdit, onDelete }) {
  const [revealed, setRevealed] = useState(false);
  const theme = toTheme(record);
  const group = categoryGroupForRecord(record);
  const ArtworkIcon = getCardIconComponent(resolveCardIconName(record));
  const fields = [
    ["Card / ID name", record.title], ["Category", categoryTitle(group)], [group === "BANK" ? "Card type" : "Record type", record.type || record.subtype],
    ["Issuer", record.issuer], ["Bank", record.bankName], ["Cardholder / full name", record.holder],
    ["Number", record.number], ["Card network", record.network], ["Date of birth", record.dateOfBirth], ["Issue date", record.issueDate],
    ["Expiry date", record.expiry], ["Last four digits", record.lastFour], ["Notes", record.notes],
  ].filter(([, value]) => value);
  return (
    <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}>
      <section className="detail-modal" role="dialog" aria-modal="true" aria-labelledby="detail-title">
        <div className="modal-head"><div><p className="eyebrow">CARD DETAILS</p><h2 id="detail-title">{record.title}</h2></div>
          <button className="icon-button" onClick={onClose} aria-label="Close details"><X size={19} /></button></div>
        <div className={`detail-preview card-pattern-${theme.pattern || "orbit"}`} style={{ background: theme.background, color: theme.foreground }}>
          <span>{categoryTitle(group)}{group === "BANK" && record.type ? ` · ${record.type}` : record.subtype ? ` · ${record.subtype}` : ""}</span><strong>{record.title}</strong>
          <span>{revealed ? (record.number || "No number saved") : mask(record.number)}</span>
          <small>{record.holder || record.issuer || record.bankName || "Personal record"}</small>
          <span className="detail-watermark" aria-hidden="true"><ArtworkIcon size={72} strokeWidth={1.1} /></span>
        </div>
        <div className="detail-fields">
          {fields.map(([label, value]) => <div className="detail-row" key={label}>
            <span>{label}</span>
            <strong>{label === "Number" && !revealed ? mask(value) : String(value)}</strong>
            {label === "Number" && <button className="text-action" onClick={() => setRevealed(show => !show)}>
              {revealed ? <EyeOff size={15} /> : <Eye size={15} />}{revealed ? "Hide" : "Reveal"}
            </button>}
          </div>)}
          {(record.customFields || []).filter(field => field.label || field.value).map((field, index) =>
            <div className="detail-row" key={`${field.label}-${index}`}><span>{field.label || "Custom field"}</span><strong>{field.value || "—"}</strong></div>)}
        </div>
        <div className="form-actions">
          <button className="button secondary danger-button" onClick={onDelete}><Trash2 size={15} /> Delete</button>
          <button className="button secondary" onClick={onClose}>Close</button>
          <button className="button primary" onClick={onEdit}><Pencil size={15} /> Edit card</button>
        </div>
        <p className="tiny-note">Do not store PINs, CVVs, or banking passwords in your vault.</p>
      </section>
    </div>
  );
}

function ConfirmModal({ action, onCancel, onConfirm, busy }) {
  if (!action) return null;
  return (
    <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && onCancel()}>
      <section className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
        <span className="summary-icon amber"><AlertTriangle size={20} /></span>
        <h2 id="confirm-title">{action.title}</h2>
        <p>{action.message}</p>
        {action.warning && <p className="confirm-warning">{action.warning}</p>}
        <div className="form-actions">
          <button className="button secondary" onClick={onCancel} disabled={busy}>Cancel</button>
          <button className="button danger-button" onClick={onConfirm} disabled={busy}>
            <Trash2 size={15} />{busy ? "Deleting…" : action.confirmLabel || "Delete"}
          </button>
        </div>
      </section>
    </div>
  );
}

export default function App() {
  const [encrypted, setEncrypted] = useState(null);
  const [records, setRecords] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [activeProfileId, setActiveProfileId] = useState(() => localStorage.getItem(siteSettings.activeProfileStorageKey) || "");
  const [profileManagerOpen, setProfileManagerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem(siteSettings.appearanceStorageKey);
    if (saved === "dark") return true;
    if (saved === "light") return false;
    if (siteSettings.defaultAppearance === "dark") return true;
    if (siteSettings.defaultAppearance === "light") return false;
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches || false;
  });
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All cards");
  const [view, setView] = useState("grid");
  const [sortBy, setSortBy] = useState(siteSettings.defaultSort);
  const [groupBy, setGroupBy] = useState(siteSettings.defaultGrouping);
  const [selectedIds, setSelectedIds] = useState([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);
  const fileRef = useRef(null);
  const sessionPassword = useRef("");
  const toastTimer = useRef(null);
  const queryByProfile = useRef({});

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const saved = await readRecords();
        if (!active) return;
        if (saved?.format === "vault-encrypted-backup") {
          setEncrypted(saved);
        }
      } catch (error) {
        console.error("Unable to read local vault metadata:", error);
      } finally {
        if (active) setDataLoaded(true);
      }
    })();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    document.documentElement.style.setProperty("--motion-duration", `${siteSettings.animationDurationMs}ms`);
    document.title = `${siteSettings.siteName} — Personal card library`;
    localStorage.setItem(siteSettings.appearanceStorageKey, dark ? "dark" : "light");
  }, [dark]);

  useEffect(() => {
    if (activeProfileId) localStorage.setItem(siteSettings.activeProfileStorageKey, activeProfileId);
  }, [activeProfileId]);

  useEffect(() => {
    if (!unlocked || !activeProfileId) return;
    writeStoredProfileUiPreferences(activeProfileId, { category, view, sortBy, groupBy });
  }, [unlocked, activeProfileId, category, view, sortBy, groupBy]);

  useEffect(() => () => { if (toastTimer.current) window.clearTimeout(toastTimer.current); }, []);

  const hasVault = Boolean(encrypted?.format === "vault-encrypted-backup");

  function notify(message) {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 3400);
  }

  async function createVault(password) {
    const defaultProfile = makeDefaultProfile();
    const payload = { schemaVersion: 2, profiles: [defaultProfile], records: [] };
    const backup = await encryptVault(payload, password);
    await writeRecords(backup);
    setEncrypted(backup);
    setRecords([]);
    setProfiles([defaultProfile]);
    setActiveProfileId(defaultProfile.id);
    setUnlocked(true);
  }

  async function unlockVault(password) {
    const saved = encrypted || await readRecords();
    const decrypted = await decryptVault(saved, password);
    let nextProfiles;
    let nextRecords;
    if (Array.isArray(decrypted)) {
      // Migrate older single-profile vaults without losing saved cards.
      const profile = makeDefaultProfile();
      nextProfiles = [profile];
      nextRecords = decrypted.map(record => ({ ...record, profileId: record.profileId || profile.id }));
    } else {
      nextProfiles = Array.isArray(decrypted.profiles) && decrypted.profiles.length
        ? decrypted.profiles
        : [makeDefaultProfile()];
      const validIds = new Set(nextProfiles.map(profile => profile.id));
      nextRecords = decrypted.records.map(record => ({
        ...record,
        profileId: validIds.has(record.profileId) ? record.profileId : nextProfiles[0].id,
      }));
    }
    nextRecords = nextRecords.map(record => ({
      ...record,
      theme: resolveCardTheme(record),
      designIcon: resolveCardIconName(record),
    }));
    const savedProfileId = localStorage.getItem(siteSettings.activeProfileStorageKey);
    const nextActiveId = nextProfiles.some(profile => profile.id === savedProfileId) ? savedProfileId : nextProfiles[0].id;
    const uiPreferences = readStoredProfileUiPreferences(nextActiveId, true);
    setProfiles(nextProfiles);
    setRecords(nextRecords);
    setActiveProfileId(nextActiveId);
    setQuery("");
    queryByProfile.current[nextActiveId] = "";
    setCategory(uiPreferences.category);
    setView(uiPreferences.view);
    setSortBy(uiPreferences.sortBy);
    setGroupBy(uiPreferences.groupBy);
    setSelectedIds([]);
    setSelectedRecord(null);
    setEncrypted(saved);
    setUnlocked(true);
    // Upgrade legacy array payloads to the profile-aware format when the next edit is saved.
  }

  async function persist(nextRecords, nextProfiles = profiles) {
    const pass = sessionPassword.current;
    if (!pass) throw new Error("Your vault is locked. Unlock it and try again.");
    const payload = { schemaVersion: 2, profiles: nextProfiles, records: nextRecords };
    const backup = await encryptVault(payload, pass);
    await writeRecords(backup);
    setRecords(nextRecords);
    setProfiles(nextProfiles);
    setEncrypted(backup);
  }

  async function changeVaultPassword(currentPassword, newPassword) {
    if (!encrypted) throw new Error("The encrypted vault could not be found on this device.");
    // Verify the supplied current password against the stored envelope before changing anything.
    try {
      await decryptVault(encrypted, currentPassword);
    } catch {
      throw new Error("The current vault password is incorrect.");
    }
    const payload = { schemaVersion: 2, profiles, records };
    const replacement = await encryptVault(payload, newPassword);
    await writeRecords(replacement);
    setEncrypted(replacement);
    sessionPassword.current = newPassword;
    notify("Vault password updated. Your data has been re-encrypted locally.");
  }

  async function handleCreate(password) {
    sessionPassword.current = password;
    try { await createVault(password); }
    catch (error) { sessionPassword.current = ""; throw error; }
  }

  async function handleUnlock(password) {
    sessionPassword.current = password;
    try { await unlockVault(password); }
    catch (error) { sessionPassword.current = ""; throw error; }
  }

  async function saveRecord(record) {
    const exists = records.some(item => item.id === record.id);
    const themed = {
      ...record,
      profileId: record.profileId || activeProfileId,
      theme: record.theme || pickRandomTheme(),
      designIcon: record.designIcon || pickRandomCardIcon(),
    };
    const next = exists
      ? records.map(item => item.id === record.id ? { ...themed, profileId: item.profileId || activeProfileId } : item)
      : [themed, ...records];
    await persist(next);
    setFormOpen(false);
    setEditing(null);
    setSelectedRecord(null);
    setSelectedIds(ids => ids.filter(id => id !== record.id));
    notify(exists ? "Card updated" : "Card saved to your encrypted vault");
  }

  function requestSingleDelete(record) {
    setConfirmAction({
      type: "delete-ids", ids: [record.id], title: "Delete this card?",
      message: `“${record.title || "Untitled card"}” will be permanently removed from this device's vault.`,
      confirmLabel: "Delete card",
    });
  }

  function requestGroupDelete(group) {
    const ids = group.records.map(record => record.id);
    if (!ids.length) return;
    setConfirmAction({
      type: "delete-ids", ids, title: `Delete ${ids.length} ${ids.length === 1 ? "card" : "cards"}?`,
      message: `This will permanently remove ${ids.length} card${ids.length === 1 ? "" : "s"} currently shown in “${group.label}”. This cannot be undone.`,
      confirmLabel: `Delete ${ids.length} ${ids.length === 1 ? "card" : "cards"}`,
    });
  }

  function requestSelectedDelete() {
    const count = selectedIds.length;
    if (!count) return;
    setConfirmAction({
      type: "delete-ids", ids: [...selectedIds], title: `Delete ${count} selected ${count === 1 ? "card" : "cards"}?`,
      message: "The selected records will be permanently removed from this device's vault.",
      confirmLabel: `Delete ${count}`,
    });
  }

  function requestDeleteAll() {
    if (!activeRecords.length) return;
    setExportMenuOpen(false);
    setConfirmAction({
      type: "delete-ids", ids: activeRecords.map(record => record.id), title: `Delete every card in ${activeProfile?.name || "this profile"}?`,
      message: `This will permanently delete all ${activeRecords.length} cards in the current profile. Other family profiles will remain unchanged.`,
      warning: "This action cannot be undone. Export an encrypted backup first if you may need these records.",
      confirmLabel: `Delete all ${activeRecords.length} cards`,
    });
  }

  async function executeConfirm() {
    if (!confirmAction) return;
    setBusy(true);
    try {
      if (confirmAction.type === "delete-profile") {
        const nextProfiles = profiles.filter(profile => profile.id !== confirmAction.profileId);
        if (!nextProfiles.length) throw new Error("At least one profile must remain.");
        const nextRecords = records.filter(record => record.profileId !== confirmAction.profileId);
        await persist(nextRecords, nextProfiles);
        if (activeProfileId === confirmAction.profileId) {
          setActiveProfileId(nextProfiles[0].id);
          applyProfileUiPreferences(nextProfiles[0].id);
        }
        delete queryByProfile.current[confirmAction.profileId];
        try {
          const rawPreferences = localStorage.getItem(siteSettings.profileUiPreferencesStorageKey);
          const allPreferences = rawPreferences ? JSON.parse(rawPreferences) : {};
          delete allPreferences[confirmAction.profileId];
          localStorage.setItem(siteSettings.profileUiPreferencesStorageKey, JSON.stringify(allPreferences));
        } catch (error) {
          console.warn("Could not clean up removed profile preferences:", error);
        }
        setSelectedIds([]);
        setSelectedRecord(null);
        setConfirmAction(null);
        notify(`Profile “${confirmAction.profileName}” and its cards were deleted`);
      } else {
        const deleting = new Set(confirmAction.ids || []);
        await persist(records.filter(record => !deleting.has(record.id)));
        setSelectedIds(ids => ids.filter(id => !deleting.has(id)));
        if (selectedRecord && deleting.has(selectedRecord.id)) setSelectedRecord(null);
        setConfirmAction(null);
        notify(`${deleting.size} ${deleting.size === 1 ? "card" : "cards"} deleted`);
      }
    } catch (error) {
      notify(error.message || "Could not complete that action");
    } finally {
      setBusy(false);
    }
  }

  function applyProfileUiPreferences(profileId, allowLegacy = false) {
    const preferences = readStoredProfileUiPreferences(profileId, allowLegacy);
    setQuery(queryByProfile.current[profileId] || "");
    setCategory(preferences.category);
    setView(preferences.view);
    setSortBy(preferences.sortBy);
    setGroupBy(preferences.groupBy);
  }

  function switchProfile(profileId) {
    if (!profiles.some(profile => profile.id === profileId) || profileId === activeProfileId) return;
    // Commit the current profile's UI state before leaving it, so a fast switch cannot lose it.
    queryByProfile.current[activeProfileId] = query;
    writeStoredProfileUiPreferences(activeProfileId, { category, view, sortBy, groupBy });
    setActiveProfileId(profileId);
    applyProfileUiPreferences(profileId);
    setSelectedIds([]);
    setSelectedRecord(null);
    setEditing(null);
    setFormOpen(false);
    setExportMenuOpen(false);
    setConfirmAction(null);
    notify(`Switched to ${profiles.find(profile => profile.id === profileId)?.name || "profile"}`);
  }

  async function createProfile(profile) {
    queryByProfile.current[activeProfileId] = query;
    const nextProfiles = [...profiles, profile];
    await persist(records, nextProfiles);
    writeStoredProfileUiPreferences(profile.id, defaultProfileUiPreferences());
    queryByProfile.current[profile.id] = "";
    setActiveProfileId(profile.id);
    applyProfileUiPreferences(profile.id);
    setSelectedIds([]);
    setSelectedRecord(null);
    setFormOpen(false);
    setEditing(null);
    notify(`Profile “${profile.name}” created`);
  }

  async function renameProfile(profileId, name) {
    const nextProfiles = profiles.map(profile => profile.id === profileId ? { ...profile, name, updatedAt: new Date().toISOString() } : profile);
    await persist(records, nextProfiles);
    notify(`Profile renamed to “${name}”`);
  }

  function requestDeleteProfile(profile) {
    setConfirmAction({
      type: "delete-profile",
      profileId: profile.id,
      profileName: profile.name,
      title: `Delete ${profile.name}'s profile?`,
      message: `This removes the profile and all ${profileCounts[profile.id] || 0} card(s) saved in it. Other profiles remain untouched.`,
      warning: "This cannot be undone. Export an encrypted vault backup before deleting if you may need these cards.",
      confirmLabel: "Delete profile and cards",
    });
  }

  const activeProfile = profiles.find(profile => profile.id === activeProfileId) || profiles[0] || null;
  const activeRecords = useMemo(
    () => records.filter(record => (record.profileId || profiles[0]?.id) === activeProfileId),
    [records, activeProfileId, profiles]
  );
  const profileCounts = useMemo(() => Object.fromEntries(
    profiles.map(profile => [profile.id, records.filter(record => (record.profileId || profiles[0]?.id) === profile.id).length])
  ), [records, profiles]);

  const filteredRecords = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const result = activeRecords.filter(record => {
      const matchesCategory = category === "All cards" || categoryGroupForRecord(record) === category;
      const searchable = [
        record.title, record.category, record.type, record.holder, record.issuer,
        record.bankName, record.number, record.network, record.notes,
        ...(record.customFields || []).flatMap(field => [field.label, field.value]),
      ];
      return matchesCategory && (!needle || searchable.some(value => String(value || "").toLowerCase().includes(needle)));
    });
    const dateValue = value => value ? new Date(value).getTime() || 0 : Number.MAX_SAFE_INTEGER;
    result.sort((a, b) => {
      if (sortBy === "name-asc") return (a.title || "").localeCompare(b.title || "");
      if (sortBy === "name-desc") return (b.title || "").localeCompare(a.title || "");
      if (sortBy === "category") return (a.category || "").localeCompare(b.category || "") || (a.title || "").localeCompare(b.title || "");
      if (sortBy === "expiry") return dateValue(a.expiry) - dateValue(b.expiry);
      if (sortBy === "updated") return dateValue(b.updatedAt) - dateValue(a.updatedAt);
      return dateValue(b.createdAt) - dateValue(a.createdAt);
    });
    return result;
  }, [activeRecords, category, query, sortBy]);

  const counts = useMemo(() => Object.fromEntries([
    ["All cards", activeRecords.length],
    ...CATEGORIES.map(name => [name, activeRecords.filter(record => categoryGroupForRecord(record) === name).length]),
  ]), [activeRecords]);

  const groups = useMemo(() => {
    const map = new Map();
    for (const record of filteredRecords) {
      let label = "Matching cards";
      if (groupBy === "category") label = categoryTitle(categoryGroupForRecord(record));
      if (groupBy === "type") label = record.type || record.subtype || record.category || "Unspecified type";
      if (groupBy === "issuer") label = record.bankName || record.issuer || "No issuer specified";
      if (!map.has(label)) map.set(label, []);
      map.get(label).push(record);
    }
    return [...map.entries()].map(([label, items]) => ({ label, records: items }));
  }, [filteredRecords, groupBy]);

  const visibleIds = filteredRecords.map(record => record.id);
  const selectedVisibleCount = visibleIds.filter(id => selectedIds.includes(id)).length;
  const allVisibleSelected = visibleIds.length > 0 && selectedVisibleCount === visibleIds.length;

  function toggleOne(id, checked) {
    setSelectedIds(current => checked
      ? (current.includes(id) ? current : [...current, id])
      : current.filter(item => item !== id));
  }

  function toggleAllVisible() {
    setSelectedIds(current => allVisibleSelected
      ? current.filter(id => !visibleIds.includes(id))
      : [...new Set([...current, ...visibleIds])]);
  }

  function toggleGroup(group, checked) {
    const ids = group.records.map(record => record.id);
    setSelectedIds(current => checked
      ? [...new Set([...current, ...ids])]
      : current.filter(id => !ids.includes(id)));
  }

  function exportJson() {
    if (!siteSettings.enableEncryptedJsonBackup) return;
    downloadText("vault-encrypted-backup.json", JSON.stringify(encrypted, null, 2), "application/json");
    notify("Encrypted JSON backup exported");
  }

  function downloadBytes(filename, bytes, type) {
    const blob = new Blob([bytes], { type });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.style.display = "none";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportCsv() {
    if (!siteSettings.enableCsvImportExport) return;
    downloadText(`vault-cards-${(activeProfile?.name || "profile").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`, recordsToCsv(activeRecords), "text/csv;charset=utf-8");
    notify("CSV exported. This file is not encrypted.");
  }

  function exportXlsx() {
    if (!siteSettings.enableExcelImportExport) return;
    downloadBytes(`vault-cards-${(activeProfile?.name || "profile").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.xlsx`, recordsToXlsx(activeRecords),
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    notify("Excel file exported. This file is not encrypted.");
  }

  async function importFile(file) {
    if (!file) return;
    setBusy(true);
    try {
      const extension = file.name.toLowerCase().split(".").pop();
      let incoming;
      let backupPayload = null;
      if (extension === "json") {
        const json = JSON.parse(await file.text());
        if (json.format === "vault-encrypted-backup") {
          const password = window.prompt("Enter the password for this encrypted vault backup");
          if (password === null) return;
          const decrypted = await decryptVault(json, password);
          if (Array.isArray(decrypted)) incoming = decrypted;
          else {
            backupPayload = decrypted;
            incoming = decrypted.records;
          }
        } else if (Array.isArray(json)) {
          incoming = json;
        } else {
          throw new Error("JSON must be a card array or an encrypted Vault backup.");
        }
      } else if (extension === "csv") {
        incoming = csvToRecords(await file.text());
      } else if (extension === "xlsx" || extension === "xls") {
        incoming = xlsxToRecords(await file.arrayBuffer());
      } else {
        throw new Error("Choose a .json, .csv, .xlsx, or .xls file.");
      }
      if (!incoming.length && !backupPayload?.profiles?.length) { notify("No records found in this file"); return; }

      if (backupPayload) {
        const mergeVault = window.confirm(`Backup contains ${backupPayload.profiles.length} profile(s) and ${incoming.length} card(s).\n\nOK = merge profiles and cards\nCancel = choose whether to replace the entire vault`);
        let replaceVault = false;
        if (!mergeVault) {
          replaceVault = window.confirm("Replace the entire current vault with this backup?\n\nAll current profiles and their cards will be removed.\n\nPress OK to replace, or Cancel to abort the import.");
          if (!replaceVault) return;
        }
        if (mergeVault) {
          const remap = new Map();
          const addedProfiles = backupPayload.profiles.map(profile => {
            const next = { ...profile, id: crypto.randomUUID(), name: `${profile.name} (imported)` };
            remap.set(profile.id, next.id);
            writeStoredProfileUiPreferences(next.id, defaultProfileUiPreferences());
            return next;
          });
          const importedRecords = incoming.map(record => ({
            ...record, id: crypto.randomUUID(), category: normalizeImportedCategory(record.category),
            profileId: remap.get(record.profileId) || addedProfiles[0]?.id || activeProfileId,
            theme: resolveCardTheme(record),
            designIcon: resolveCardIconName(record),
            customFields: Array.isArray(record.customFields) ? record.customFields : [],
            createdAt: record.createdAt || new Date().toISOString(), updatedAt: new Date().toISOString(),
          }));
          await persist([...records, ...importedRecords], [...profiles, ...addedProfiles]);
          if (addedProfiles[0]?.id) {
            setActiveProfileId(addedProfiles[0].id);
            applyProfileUiPreferences(addedProfiles[0].id);
          }
        } else {
          queryByProfile.current = {};
          const restoredProfiles = backupPayload.profiles.length ? backupPayload.profiles : [makeDefaultProfile()];
          const validIds = new Set(restoredProfiles.map(profile => profile.id));
          const restoredRecords = incoming.map(record => ({
            ...record, id: record.id || crypto.randomUUID(), category: normalizeImportedCategory(record.category),
            profileId: validIds.has(record.profileId) ? record.profileId : restoredProfiles[0].id,
            theme: resolveCardTheme(record),
            designIcon: resolveCardIconName(record),
            customFields: Array.isArray(record.customFields) ? record.customFields : [],
          }));
          await persist(restoredRecords, restoredProfiles);
          const restoreProfileId = restoredProfiles[0].id;
          setActiveProfileId(restoreProfileId);
          const defaultPreferenceMap = Object.fromEntries(
            restoredProfiles.map(profile => [profile.id, { ...defaultProfileUiPreferences(), query: "" }])
          );
          localStorage.setItem(siteSettings.profileUiPreferencesStorageKey, JSON.stringify(defaultPreferenceMap));
          applyProfileUiPreferences(restoreProfileId);
        }
        setSelectedIds([]);
        setSelectedRecord(null);
        setEditing(null);
        setFormOpen(false);
        setCategory("All cards");
        setQuery("");
        notify("Encrypted vault backup restored");
        return;
      }

      const merge = window.confirm(`Found ${incoming.length} records.\n\nOK = merge into ${activeProfile?.name || "current profile"}\nCancel = choose whether to replace cards in this profile`);
      let replaceCurrentProfile = false;
      if (!merge) {
        replaceCurrentProfile = window.confirm(`Replace all existing cards in ${activeProfile?.name || "the current profile"} with these ${incoming.length} imported records?\n\nOther family profiles will remain unchanged.\n\nPress OK to replace, or Cancel to abort.`);
        if (!replaceCurrentProfile) return;
      }
      const normalized = incoming.map(record => ({
        ...record, id: merge ? crypto.randomUUID() : (record.id || crypto.randomUUID()),
        category: normalizeImportedCategory(record.category),
        profileId: activeProfileId,
        theme: resolveCardTheme(record),
        designIcon: resolveCardIconName(record),
        customFields: Array.isArray(record.customFields) ? record.customFields : [],
        createdAt: record.createdAt || new Date().toISOString(), updatedAt: new Date().toISOString(),
      }));
      const otherProfilesRecords = records.filter(record => (record.profileId || profiles[0]?.id) !== activeProfileId);
      await persist(
        merge ? [...records, ...normalized] : [...otherProfilesRecords, ...normalized],
        profiles
      );
      setSelectedIds([]);
      notify(`${normalized.length} records imported successfully`);
    } catch (error) {
      notify(error.message || "Could not import that file");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function lockVault() {
    sessionPassword.current = "";
    queryByProfile.current = {};
    setQuery("");
    setRecords([]);
    setUnlocked(false);
    setFormOpen(false);
    setSelectedRecord(null);
    setSelectedIds([]);
    setSidebarOpen(false);
    setExportMenuOpen(false);
    setProfileManagerOpen(false);
    setSettingsOpen(false);
    setConfirmAction(null);
  }

  if (!dataLoaded) {
    return <main className="lock-page"><section className="lock-card loading-card"><div className="brand-mark large"><WalletCards size={26} /></div><p className="muted">Opening your local vault…</p><div className="loading-bar"><span /></div></section></main>;
  }
  async function eraseVaultData() {
    await clearStoredVault();
    [siteSettings.activeProfileStorageKey, siteSettings.profileUiPreferencesStorageKey, siteSettings.sortPreferenceStorageKey, siteSettings.groupPreferenceStorageKey, siteSettings.viewPreferenceStorageKey, siteSettings.categoryPreferenceStorageKey].forEach(key => localStorage.removeItem(key));
    sessionPassword.current = "";
    setEncrypted(null); setRecords([]); setProfiles([]); setActiveProfileId(""); setUnlocked(false);
  }

  if (!hasVault) return <LockScreen mode="create" onCreate={handleCreate} onUnlock={handleUnlock} />;
  if (!unlocked) return <LockScreen mode="unlock" onCreate={handleCreate} onUnlock={handleUnlock} onErase={eraseVaultData} />;

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-mark"><WalletCards size={21} /></div>
          <div><strong>{siteSettings.siteName}</strong><span>{siteSettings.siteSubtitle}</span></div>
          <button className="icon-button mobile-close" onClick={() => setSidebarOpen(false)} aria-label="Close navigation"><X size={18} /></button>
        </div>
        <button className={`nav-item ${category === "All cards" ? "active" : ""}`} onClick={() => { setCategory("All cards"); setSidebarOpen(false); }}>
          <WalletCards size={17} />All cards<span className="nav-count">{activeRecords.length}</span>
        </button>
        <p className="nav-label">CATEGORIES</p>
        {CATEGORIES.map(cat => {
          const Icon = glyphs[cat] || WalletCards;
          return <button key={cat} className={`nav-item ${category === cat ? "active" : ""}`}
            onClick={() => { setCategory(cat); setSidebarOpen(false); }}>
            <Icon size={17} /><span>{categoryTitle(cat)}</span><span className="nav-count">{counts[cat] || 0}</span>
          </button>;
        })}
        <div className="sidebar-bottom">
          <div className="secure-status"><span className="status-dot" /><div><strong>Vault encrypted</strong><small>Stored on this device</small></div><ShieldCheck size={17} /></div>
          <button className="nav-item" onClick={() => setDark(value => !value)}>{dark ? <Sun size={17} /> : <Moon size={17} />}Appearance<span className="nav-count">{dark ? "Dark" : "Light"}</span></button>
          <button className="nav-item" onClick={() => setSettingsOpen(true)}><Settings2 size={17} />Vault settings</button>
          <button className="nav-item" onClick={lockVault}><LockKeyhole size={17} />Lock vault</button>
        </div>
      </aside>

      {sidebarOpen && <div className="sidebar-scrim" onClick={() => setSidebarOpen(false)} />}

      <main className="main-area">
        <header className="topbar">
          <button className="icon-button mobile-menu" onClick={() => setSidebarOpen(true)} aria-label="Open navigation"><Menu size={20} /></button>
          <div className="breadcrumb">Library <span>/</span> <strong>{categoryTitle(category)}</strong></div>
          <div className="top-actions">
            {activeProfile && <div className="top-profile-switcher">
              <span className="profile-avatar profile-avatar-small" style={{ "--profile-color": activeProfile.color || "#6558d9" }}>{initials(activeProfile.name)}</span>
              <select aria-label="Switch family profile" title="Switch family profile" value={activeProfileId}
                onChange={event => switchProfile(event.target.value)}>
                {profiles.map(profile => <option key={profile.id} value={profile.id}>{profile.name}</option>)}
              </select>
              <button className="icon-button manage-profiles-button" title="Manage family profiles" aria-label="Manage family profiles" onClick={() => setProfileManagerOpen(true)}><Users size={16} /></button>
            </div>}
            <span className="secure-pill"><ShieldCheck size={14} /> Private vault</span>
            <button className="icon-button" title="Toggle theme" onClick={() => setDark(value => !value)}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
            <button className="icon-button settings-open-button" title="Vault settings" aria-label="Vault settings" onClick={() => setSettingsOpen(true)}><Settings2 size={17} /></button>
            <button className="avatar" title="Lock vault" onClick={lockVault}><LockKeyhole size={16} /></button>
          </div>
        </header>
        <PrivacyNotice durationMs={siteSettings.privacyNoticeDurationMs} />

        <div className="content">
          <section className="welcome-row">
            <div><p className="eyebrow">YOUR DOCUMENTS, ORGANIZED</p>
              <h1>{categoryHeading(category)}</h1>
              <p className="muted">{category === "All cards" ? `A calm, secure home for ${activeProfile?.name || "your"}'s cards and documents.` : `Your ${categoryTitle(category).toLowerCase()} records for ${activeProfile?.name || "this profile"}.`}</p>
            </div>
            <button className="button primary add-button" onClick={() => { setEditing(null); setFormOpen(true); }}><Plus size={17} /> Add a card</button>
          </section>

          <section className="summary-grid" aria-label="Card categories">
            <button type="button" className={`summary-card category-summary violet ${category === "All cards" ? "is-active" : ""}`}
              onClick={() => setCategory("All cards")} aria-pressed={category === "All cards"}>
              <span className="summary-icon violet"><WalletCards size={18} /></span><span className="summary-text"><small>ALL</small><strong>{activeRecords.length}</strong><em>All saved cards</em></span>
            </button>
            <button type="button" className={`summary-card category-summary blue ${category === "BANK" ? "is-active" : ""}`}
              onClick={() => setCategory("BANK")} aria-pressed={category === "BANK"}>
              <span className="summary-icon blue"><CreditCard size={18} /></span><span className="summary-text"><small>BANK</small><strong>{counts.BANK || 0}</strong><em>Credit & debit</em></span>
            </button>
            <button type="button" className={`summary-card category-summary green ${category === "GOVERNMENT" ? "is-active" : ""}`}
              onClick={() => setCategory("GOVERNMENT")} aria-pressed={category === "GOVERNMENT"}>
              <span className="summary-icon green"><IdCard size={18} /></span><span className="summary-text"><small>GOVERNMENT</small><strong>{counts.GOVERNMENT || 0}</strong><em>Identity documents</em></span>
            </button>
            <button type="button" className={`summary-card category-summary amber ${category === "OTHERS" ? "is-active" : ""}`}
              onClick={() => setCategory("OTHERS")} aria-pressed={category === "OTHERS"}>
              <span className="summary-icon amber"><ShieldCheck size={18} /></span><span className="summary-text"><small>OTHERS</small><strong>{counts.OTHERS || 0}</strong><em>Other saved items</em></span>
            </button>
          </section>

          <section className="library-toolbar">
            <div className="search-wrap"><Search size={17} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search your vault..." aria-label="Search your vault" />
              {query && <button className="clear-search" onClick={() => setQuery("")} aria-label="Clear search"><X size={15} /></button>}</div>
            <div className="toolbar-right">
              <label className="toolbar-select" title="Sort records"><ArrowUpDown size={15} /><select value={sortBy} onChange={event => setSortBy(event.target.value)} aria-label="Sort cards">{SORT_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
              <label className="toolbar-select grouping-select" title="Group records"><Layers size={15} /><select value={groupBy} onChange={event => setGroupBy(event.target.value)} aria-label="Group cards">{GROUP_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
              <div className="view-switch">
                {siteSettings.enableGridView && <button className={view === "grid" ? "selected" : ""} onClick={() => setView("grid")} title="Grid view" aria-label="Grid view"><span className="grid-symbol">▦</span></button>}
                {siteSettings.enableListView && <button className={view === "list" ? "selected" : ""} onClick={() => setView("list")} title="List view" aria-label="List view"><span className="list-symbol">☷</span></button>}
              </div>
              <div className="menu-wrap">
                <button className="button secondary import-export-button" onClick={() => setExportMenuOpen(open => !open)} aria-expanded={exportMenuOpen}><FileDown size={15} /> Import / Export</button>
                {exportMenuOpen && <div className="export-menu">
                  {siteSettings.enableEncryptedJsonBackup && <button onClick={() => { exportJson(); setExportMenuOpen(false); }}><ShieldCheck size={16} /><span>Encrypted JSON backup<small>Recommended for restore</small></span></button>}
                  {siteSettings.enableCsvImportExport && <button onClick={() => { exportCsv(); setExportMenuOpen(false); }}><FileDown size={16} /><span>Export CSV<small>Readable spreadsheet file</small></span></button>}
                  {siteSettings.enableExcelImportExport && <button onClick={() => { exportXlsx(); setExportMenuOpen(false); }}><FileSpreadsheet size={16} /><span>Export Excel (.xlsx)<small>Readable spreadsheet file</small></span></button>}
                  <button onClick={() => { fileRef.current?.click(); setExportMenuOpen(false); }}><FileUp size={16} /><span>Import JSON / CSV / Excel<small>Merge or replace records</small></span></button>
                  <div className="export-menu-divider" />
                  <button className="delete-menu-item" disabled={!activeRecords.length} onClick={requestDeleteAll}><Trash2 size={16} /><span>Delete all cards in this profile<small>Remove records from the active profile</small></span></button>
                </div>}
              </div>
              <input ref={fileRef} hidden type="file" accept=".json,.csv,.xlsx,.xls" onChange={event => importFile(event.target.files?.[0])} />
            </div>
          </section>

          <div className="selection-toolbar">
            <label className="select-visible"><input type="checkbox" checked={allVisibleSelected} onChange={toggleAllVisible} disabled={!visibleIds.length} /><span>{allVisibleSelected ? "Deselect visible" : "Select visible"}</span></label>
            <span className="results-count">{filteredRecords.length} {filteredRecords.length === 1 ? "record" : "records"}{query ? " matching search" : ""}</span>
            {selectedIds.length > 0 && <div className="selection-actions"><span className="selected-count">{selectedIds.length} selected</span>
              <button className="button secondary small" onClick={() => setSelectedIds([])}>Clear selection</button>
              <button className="button danger-button small" onClick={requestSelectedDelete}><Trash2 size={14} /> Delete selected</button>
            </div>}
          </div>

          {filteredRecords.length === 0
            ? <section className="empty-state"><div className="empty-icon"><WalletCards size={25} /></div><h2>{query ? "No matching cards" : "Your library is ready"}</h2>
                <p>{query ? "Try another search term or category." : "Add your first card or ID to start organizing your details."}</p>
                {!query && <button className="button primary" onClick={() => setFormOpen(true)}><Plus size={17} /> Add your first card</button>}</section>
            : <section className="group-list">{groups.map((group, groupIndex) => {
                const groupIds = group.records.map(record => record.id);
                const groupSelectedCount = groupIds.filter(id => selectedIds.includes(id)).length;
                const groupAllSelected = groupIds.length > 0 && groupSelectedCount === groupIds.length;
                return <section className="card-group" key={`${group.label}-${groupIndex}`}>
                  <header className="group-header">
                    <label className="group-select"><input type="checkbox" checked={groupAllSelected} onChange={event => toggleGroup(group, event.target.checked)} /><span className="selection-box"><Check size={12} /></span></label>
                    <div className="group-heading"><h2>{group.label}</h2><span>{group.records.length}</span></div>
                    <div className="group-actions"><button className="text-action" onClick={() => toggleGroup(group, !groupAllSelected)}>{groupAllSelected ? "Deselect group" : "Select group"}</button>
                      <button className="text-action group-delete" onClick={() => requestGroupDelete(group)}><Trash2 size={13} /> Delete group</button></div>
                  </header>
                  {view === "grid"
                    ? <div className="cards-grid">{group.records.map((record, index) => <CardTile key={record.id} record={record} index={index} selected={selectedIds.includes(record.id)} onSelect={checked => toggleOne(record.id, checked)} onOpen={() => setSelectedRecord(record)} />)}</div>
                    : <div className="cards-list">{group.records.map(record => <div key={record.id} className={`list-record-row ${selectedIds.includes(record.id) ? "is-selected" : ""}`}>
                        <label className="list-select" title="Select card"><input type="checkbox" checked={selectedIds.includes(record.id)} onChange={event => toggleOne(record.id, event.target.checked)} /><span className="selection-box"><Check size={12} /></span></label>
                        <button className="list-record" onClick={() => setSelectedRecord(record)}><span className="list-record-icon"><CreditCard size={19} /></span>
                          <span className="list-record-main"><strong>{record.title}</strong><small>{categoryTitle(categoryGroupForRecord(record))}{record.type || record.subtype ? ` · ${record.type || record.subtype}` : ""} · {record.holder || record.issuer || record.bankName || "Personal record"}</small></span>
                          <span className="list-record-number">{mask(record.number)}</span><span className="list-open-arrow">›</span></button>
                      </div>)}</div>}
                </section>;
              })}</section>}

          <footer className="page-footer"><span><LockKeyhole size={13} /> Your records stay on this device.</span><button onClick={() => notify("Export an encrypted JSON backup regularly to protect against browser data loss.")}><CircleHelp size={14} /> Backup & privacy</button></footer>
        </div>
      </main>

      {exportMenuOpen && <button className="click-away" aria-label="Close import and export menu" onClick={() => setExportMenuOpen(false)} />}
      {formOpen && <div className="form-backdrop" onMouseDown={event => event.target === event.currentTarget && (setFormOpen(false), setEditing(null))}><div className="form-panel"><CardForm initial={editing} onSave={saveRecord} onCancel={() => { setFormOpen(false); setEditing(null); }} /></div></div>}
      {settingsOpen && <VaultSettingsModal onClose={() => setSettingsOpen(false)} onChangePassword={changeVaultPassword} />}
      {profileManagerOpen && <ProfileManager
        profiles={profiles}
        activeProfileId={activeProfileId}
        counts={profileCounts}
        onSwitch={switchProfile}
        onCreate={createProfile}
        onRename={renameProfile}
        onDeleteRequest={requestDeleteProfile}
        onClose={() => setProfileManagerOpen(false)}
      />}
      {selectedRecord && <DetailModal record={selectedRecord} onClose={() => setSelectedRecord(null)}
        onEdit={() => { setEditing(selectedRecord); setSelectedRecord(null); setFormOpen(true); }}
        onDelete={() => requestSingleDelete(selectedRecord)} />}
      <ConfirmModal action={confirmAction} onCancel={() => setConfirmAction(null)} onConfirm={executeConfirm} busy={busy} />
      {toast && <div className="toast" role="status"><Check size={17} />{toast}</div>}
      {busy && <div className="busy-banner">Importing, encrypting, or updating your vault…</div>}
    </div>
  );
}
