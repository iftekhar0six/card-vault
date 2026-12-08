import {
  Award,
  BadgeCheck,
  Briefcase,
  Building2,
  CreditCard,
  FileText,
  Fingerprint,
  Globe,
  IdCard,
  KeyRound,
  Landmark,
  ShieldCheck,
  Sparkles,
  Star,
  UserRound,
  Wallet,
} from "lucide-react";

/** Local vector artwork presets. These icons ship with the app; no remote icon/font request is made. */
export const cardIconPresets = [
  { name: "shield-check", label: "Shield", Icon: ShieldCheck },
  { name: "fingerprint", label: "Fingerprint", Icon: Fingerprint },
  { name: "landmark", label: "Landmark", Icon: Landmark },
  { name: "id-card", label: "ID card", Icon: IdCard },
  { name: "credit-card", label: "Credit card", Icon: CreditCard },
  { name: "wallet", label: "Wallet", Icon: Wallet },
  { name: "badge-check", label: "Verified badge", Icon: BadgeCheck },
  { name: "file-text", label: "Document", Icon: FileText },
  { name: "user-round", label: "Profile", Icon: UserRound },
  { name: "briefcase", label: "Briefcase", Icon: Briefcase },
  { name: "building-2", label: "Building", Icon: Building2 },
  { name: "key-round", label: "Key", Icon: KeyRound },
  { name: "globe", label: "Globe", Icon: Globe },
  { name: "award", label: "Award", Icon: Award },
  { name: "sparkles", label: "Sparkles", Icon: Sparkles },
  { name: "star", label: "Star", Icon: Star },
];

const iconNames = new Set(cardIconPresets.map(item => item.name));

export function pickRandomCardIcon(previousName = "") {
  const options = cardIconPresets.filter(item => item.name !== previousName);
  return options[Math.floor(Math.random() * options.length)]?.name || cardIconPresets[0].name;
}

export function resolveCardIconName(record = {}) {
  if (record.designIcon && iconNames.has(record.designIcon)) return record.designIcon;
  const seed = String(record.id || record.title || record.number || record.category || "vault");
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) hash = ((hash * 31) + seed.charCodeAt(index)) | 0;
  return cardIconPresets[Math.abs(hash) % cardIconPresets.length].name;
}

export function getCardIconComponent(name) {
  return cardIconPresets.find(item => item.name === name)?.Icon || ShieldCheck;
}
