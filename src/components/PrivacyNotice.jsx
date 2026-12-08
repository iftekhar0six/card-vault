import { useEffect, useState } from "react";
import { CheckCircle2, ShieldCheck, X } from "lucide-react";
import { siteSettings } from "../config/siteSettings";

/** Brief, dismissible privacy disclosure shown after a vault is unlocked. */
export default function PrivacyNotice({ durationMs = 4500 }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), durationMs);
    return () => window.clearTimeout(timer);
  }, [durationMs]);

  if (!visible) return null;
  return (
    <div className="privacy-notice" role="status" aria-live="polite">
      <span className="privacy-notice-icon"><ShieldCheck size={17} /></span>
      <div className="privacy-notice-copy">
        <strong>Your privacy comes first</strong>
        <span>{siteSettings.privacyNoticeMessage}</span>
      </div>
      <CheckCircle2 className="privacy-notice-check" size={17} aria-hidden="true" />
      <button type="button" className="privacy-notice-close" onClick={() => setVisible(false)} aria-label="Dismiss privacy notice" title="Dismiss"><X size={16} /></button>
    </div>
  );
}
