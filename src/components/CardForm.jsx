import { useEffect, useState } from "react";
import { RefreshCw, Sparkles, X } from "lucide-react";
import { pickRandomTheme, resolveCardTheme } from "../themes/cardThemes";
import { getCardIconComponent, pickRandomCardIcon, resolveCardIconName } from "../themes/cardArtwork";
import { categoryGroupForRecord } from "../lib/cardCategories";
import { bankCardTypes, cardNetworks, governmentDocumentTypes, otherRecordTypes, suggestedFields } from "../config/cardFormSettings";

const blank = {
  category: "BANK", type: "Debit", subtype: "Government ID", title: "", issuer: "", holder: "", number: "",
  expiry: "", issueDate: "", dateOfBirth: "", bankName: "", network: "Visa", lastFour: "", notes: "",
  customFields: [], theme: null, designIcon: "",
};

function normalizeFormRecord(initial) {
  if (!initial) return { ...blank, theme: pickRandomTheme(), designIcon: pickRandomCardIcon() };
  const category = categoryGroupForRecord(initial);
  const legacyType = String(initial.category || "");
  const subtypeOptions = category === "GOVERNMENT" ? governmentDocumentTypes : otherRecordTypes;
  const subtype = category === "BANK"
    ? (initial.type || "Debit")
    : (subtypeOptions.includes(initial.subtype) ? initial.subtype : subtypeOptions.includes(legacyType) ? legacyType : category === "GOVERNMENT" ? "Government ID" : "Other");
  return {
    ...blank,
    ...initial,
    category,
    type: category === "BANK" ? (initial.type || "Debit") : (initial.type || ""),
    subtype: category === "BANK" ? "" : subtype,
    dateOfBirth: initial.dateOfBirth || "",
    customFields: Array.isArray(initial.customFields) ? initial.customFields : [],
    theme: resolveCardTheme(initial),
    designIcon: resolveCardIconName(initial),
  };
}

export default function CardForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState(() => normalizeFormRecord(initial));
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [saving, setSaving] = useState(false);
  const [showSensitive, setShowSensitive] = useState(false);

  useEffect(() => {
    setForm(normalizeFormRecord(initial));
    setErrors({});
    setSubmitError("");
    setSaving(false);
    setShowSensitive(false);
  }, [initial]);

  const set = (key, value) => setForm(previous => ({ ...previous, [key]: value }));
  const isBank = form.category === "BANK";
  const isGovernment = form.category === "GOVERNMENT";
  const isOther = form.category === "OTHERS";
  const subtypes = isGovernment ? governmentDocumentTypes : otherRecordTypes;
  const customLabel = isBank ? "Additional details" : "Additional fields";
  const DesignIcon = getCardIconComponent(form.designIcon);
  const theme = form.theme || pickRandomTheme();

  function changeCategory(category) {
    setForm(previous => ({
      ...previous,
      category,
      type: category === "BANK" ? (previous.type && bankCardTypes.includes(previous.type) ? previous.type : "Debit") : "",
      subtype: category === "GOVERNMENT" ? "Government ID" : category === "OTHERS" ? "Other" : "",
      network: previous.network || "Visa",
    }));
    setErrors({});
  }

  function shuffleDesign() {
    setForm(previous => ({
      ...previous,
      theme: pickRandomTheme(),
      designIcon: pickRandomCardIcon(previous.designIcon),
    }));
  }

  function addCustom(label = "") {
    set("customFields", [...(form.customFields || []), { label, value: "" }]);
  }
  function updateCustom(index, key, value) {
    set("customFields", form.customFields.map((field, itemIndex) => itemIndex === index ? { ...field, [key]: value } : field));
  }
  function removeCustom(index) {
    set("customFields", form.customFields.filter((_, itemIndex) => itemIndex !== index));
  }

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    setSubmitError("");
    const nextErrors = {};
    if (!form.title.trim()) nextErrors.title = "Enter a name for this card or document.";
    if (isBank && !form.holder.trim()) nextErrors.holder = "Enter the cardholder name.";
    if (isBank && form.number.replace(/\s/g, "").length < 4) nextErrors.number = "Enter a valid card number or at least its last four digits.";
    if (!isBank && !form.number.trim() && !(form.customFields || []).some(field => /number/i.test(field.label) && field.value)) {
      nextErrors.number = "Enter the ID or reference number.";
    }
    if (Object.keys(nextErrors).length) { setErrors(nextErrors); return; }

    const savedRecord = {
      ...form,
      category: form.category,
      type: isBank ? form.type : "",
      subtype: isBank ? "" : form.subtype,
      id: initial?.id || crypto.randomUUID(),
      createdAt: initial?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      theme: form.theme || pickRandomTheme(),
      designIcon: form.designIcon || pickRandomCardIcon(),
      customFields: (form.customFields || []).filter(field => field.label.trim() || field.value.trim()),
    };
    setSaving(true);
    try {
      await onSave(savedRecord);
    } catch (cause) {
      setSubmitError(cause?.message || "Could not save this record. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const currentPresetFields = suggestedFields[form.subtype] || suggestedFields.Other;

  return (
    <form className="card-form" onSubmit={submit}>
      <div className="form-top">
        <div><p className="eyebrow">{initial ? "UPDATE RECORD" : "NEW RECORD"}</p><h2>{initial ? "Edit card" : "Add a card"}</h2><p className="form-intro">Choose a category, enter the details, and keep everything together.</p></div>
        <button type="button" className="icon-button" onClick={onCancel} aria-label="Close form"><X size={18} /></button>
      </div>

      <div className="form-category-picker" role="group" aria-label="Card category">
        {[
          { value: "BANK", label: "Bank", hint: "Debit & credit" },
          { value: "GOVERNMENT", label: "Government", hint: "IDs & documents" },
          { value: "OTHERS", label: "Others", hint: "Personal records" },
        ].map(option => (
          <button key={option.value} type="button" className={`form-category-option ${form.category === option.value ? "is-active" : ""}`} onClick={() => changeCategory(option.value)} aria-pressed={form.category === option.value}>
            <span className={`category-option-mark ${option.value.toLowerCase()}`}>{option.value === "BANK" ? "B" : option.value === "GOVERNMENT" ? "G" : "O"}</span>
            <span><strong>{option.label}</strong><small>{option.hint}</small></span>
          </button>
        ))}
      </div>

      <div className="form-grid">
        {isBank && <label>Card type<select value={form.type} onChange={event => set("type", event.target.value)}>{bankCardTypes.map(type => <option key={type}>{type}</option>)}</select></label>}
        {isGovernment && <label>Document type<select value={form.subtype} onChange={event => set("subtype", event.target.value)}>{governmentDocumentTypes.map(type => <option key={type}>{type}</option>)}</select></label>}
        {isOther && <label>Record type<select value={form.subtype} onChange={event => set("subtype", event.target.value)}>{otherRecordTypes.map(type => <option key={type}>{type}</option>)}</select></label>}

        <label className="wide">{isBank ? "Card name *" : isGovernment ? "ID / document name *" : "Record name *"}
          <input autoFocus value={form.title} onChange={event => set("title", event.target.value)} placeholder={isBank ? "e.g. Everyday debit card" : isGovernment ? "e.g. Passport, National ID" : "e.g. Student ID, Insurance card"} maxLength={100} />
          {errors.title && <small className="error">{errors.title}</small>}
        </label>

        {isBank ? <>
          <label>Bank / issuer<input value={form.bankName} onChange={event => set("bankName", event.target.value)} placeholder="Bank name" maxLength={100} /></label>
          <label>Card network<select value={form.network} onChange={event => set("network", event.target.value)}>{cardNetworks.map(network => <option key={network}>{network}</option>)}</select></label>
          <label>Cardholder name *<input autoComplete="off" value={form.holder} onChange={event => set("holder", event.target.value)} placeholder="Name on card" maxLength={100} />{errors.holder && <small className="error">{errors.holder}</small>}</label>
          <label>Card number *
            <div className="input-with-action"><input type={showSensitive ? "text" : "password"} inputMode="numeric" autoComplete="off" value={form.number} onChange={event => set("number", event.target.value)} placeholder="Card number" maxLength={32} /><button type="button" className="field-action" onClick={() => setShowSensitive(value => !value)}>{showSensitive ? "Hide" : "Show"}</button></div>
            {errors.number && <small className="error">{errors.number}</small>}<small>Encrypted locally. Never store your PIN or CVV.</small>
          </label>
          <label>Expiry date<input type="month" value={form.expiry} onChange={event => set("expiry", event.target.value)} /></label>
          <label>Last four digits <span className="optional-label">Optional</span><input inputMode="numeric" maxLength={4} value={form.lastFour} onChange={event => set("lastFour", event.target.value.replace(/\D/g, ""))} placeholder="1234" /></label>
        </> : <>
          <label>{isGovernment ? "Issuing authority" : "Organization / provider"}<input value={form.issuer} onChange={event => set("issuer", event.target.value)} placeholder={isGovernment ? "Government department / authority" : "Organization, employer or provider"} maxLength={120} /></label>
          <label>Full name / owner<input value={form.holder} onChange={event => set("holder", event.target.value)} placeholder="Name on document" maxLength={120} /></label>
          <label>{isGovernment ? "ID number *" : "Reference number *"}<input autoComplete="off" value={form.number} onChange={event => set("number", event.target.value)} placeholder="Alphanumeric number" maxLength={100} />{errors.number && <small className="error">{errors.number}</small>}</label>
          {isGovernment && <label>Date of birth<input type="date" value={form.dateOfBirth} onChange={event => set("dateOfBirth", event.target.value)} /></label>}
          <label>Issue date<input type="date" value={form.issueDate} onChange={event => set("issueDate", event.target.value)} /></label>
          <label>Expiry / valid until<input type="date" value={form.expiry} onChange={event => set("expiry", event.target.value)} /></label>
        </>}
        <label className="wide">Notes<textarea rows="2" value={form.notes} onChange={event => set("notes", event.target.value)} placeholder="Optional notes for this record" maxLength={2000} /></label>
      </div>

      {!isBank && <div className="preset-section">
        <div className="section-heading"><div><h3>Suggested fields</h3><p>Tap a field to add it, then enter its value below.</p></div></div>
        <div className="preset-chips">{currentPresetFields.map(name => <button type="button" className="chip" key={name} onClick={() => addCustom(name)}>+ {name}</button>)}</div>
      </div>}

      <div className="preset-section custom-fields-section">
        <div className="section-heading"><div><h3>{customLabel}</h3><p>Add anything specific to this card.</p></div><button type="button" className="button secondary small" onClick={() => addCustom()}>+ Add field</button></div>
        {(form.customFields || []).map((field, index) => <div className="custom-field" key={`${field.label}-${index}`}>
          <input aria-label="Field name" placeholder="Field name" value={field.label} maxLength={100} onChange={event => updateCustom(index, "label", event.target.value)} />
          <input aria-label="Field value" placeholder="Value" value={field.value} maxLength={1000} onChange={event => updateCustom(index, "value", event.target.value)} />
          <button type="button" className="icon-button danger-text" onClick={() => removeCustom(index)} aria-label="Remove field"><X size={15} /></button>
        </div>)}
      </div>

      <div className="preset-section design-section">
        <div className="section-heading"><div><h3>Card artwork</h3><p>Random gradient, graphic pattern, and icon. Shuffle to try another look.</p></div><button type="button" className="button secondary small shuffle-design" onClick={shuffleDesign}><RefreshCw size={14} /> Shuffle</button></div>
        <div className={`form-art-preview card-pattern-${theme.pattern || "orbit"}`} style={{ "--card-bg": theme.background, "--card-fg": theme.foreground, "--card-muted": theme.muted, "--card-accent": theme.accent, background: theme.background, color: theme.foreground }}>
          <span className="form-art-label"><Sparkles size={13} /> {theme.name}</span><DesignIcon className="form-art-icon" size={48} strokeWidth={1.35} /><strong>{form.title || (isBank ? "Your bank card" : isGovernment ? "Your ID document" : "Your personal record")}</strong><span>{form.holder || form.issuer || form.bankName || "Personal vault"}</span>
        </div>
      </div>

      {submitError && <p className="error form-submit-error" role="alert">{submitError}</p>}
      <div className="form-actions"><button type="button" className="button secondary" onClick={onCancel} disabled={saving}>Cancel</button><button type="submit" className="button primary" disabled={saving}>{saving ? "Encrypting & saving…" : initial ? "Save changes" : "Save to vault"}</button></div>
    </form>
  );
}
