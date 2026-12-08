/**
 * Reusable card design presets.
 * `background` supplies the palette; `pattern` selects a CSS graphic treatment.
 * Keep foreground/muted values high contrast against each palette.
 */
export const cardThemes = [
  { name: "Cobalt Orbit", pattern: "orbit", background: "linear-gradient(135deg,#101d47 0%,#244a9d 53%,#3b82f6 100%)", foreground: "#ffffff", muted: "#dbeafe", accent: "#bfdbfe" },
  { name: "Emerald Wave", pattern: "wave", background: "linear-gradient(125deg,#053b34 0%,#087f70 48%,#39c6a7 100%)", foreground: "#ffffff", muted: "#d1fae5", accent: "#a7f3d0" },
  { name: "Amethyst Glass", pattern: "glass", background: "linear-gradient(135deg,#35135d 0%,#7135ad 48%,#c084fc 100%)", foreground: "#ffffff", muted: "#f3e8ff", accent: "#e9d5ff" },
  { name: "Tangerine Silk", pattern: "silk", background: "linear-gradient(120deg,#7c2d12 0%,#db5a24 55%,#ffb36c 100%)", foreground: "#ffffff", muted: "#ffedd5", accent: "#fed7aa" },
  { name: "Ruby Bloom", pattern: "bloom", background: "linear-gradient(135deg,#500e2b 0%,#be2450 52%,#fb7185 100%)", foreground: "#ffffff", muted: "#ffe4e6", accent: "#fecdd3" },
  { name: "Graphite Lines", pattern: "lines", background: "linear-gradient(135deg,#151923 0%,#343b4c 60%,#68758b 100%)", foreground: "#ffffff", muted: "#e2e8f0", accent: "#cbd5e1" },
  { name: "Arctic Current", pattern: "current", background: "linear-gradient(120deg,#083344 0%,#087eaa 54%,#42d6dc 100%)", foreground: "#ffffff", muted: "#cffafe", accent: "#a5f3fc" },
  { name: "Champagne Form", pattern: "rings", background: "linear-gradient(125deg,#3c2c17 0%,#94713c 49%,#e6c98c 100%)", foreground: "#fffdf7", muted: "#fef3c7", accent: "#fde68a" },
  { name: "Carbon Prism", pattern: "prism", background: "linear-gradient(135deg,#18181b 0%,#373744 52%,#6d5ca7 100%)", foreground: "#ffffff", muted: "#e4e4e7", accent: "#ddd6fe" },
  { name: "Indigo Mesh", pattern: "mesh", background: "linear-gradient(130deg,#24205c 0%,#514cc5 56%,#9aa5ff 100%)", foreground: "#ffffff", muted: "#e0e7ff", accent: "#c7d2fe" },
  { name: "Mint Monogram", pattern: "mono", background: "linear-gradient(135deg,#d5f7ed 0%,#77d8bd 53%,#36aa9b 100%)", foreground: "#083f3b", muted: "#145c55", accent: "#0f766e" },
  { name: "Berry Aura", pattern: "aura", background: "linear-gradient(130deg,#4a104d 0%,#a929a4 50%,#ef85d8 100%)", foreground: "#ffffff", muted: "#fae8ff", accent: "#f5d0fe" },
  { name: "Sapphire Aurora", pattern: "aurora", background: "linear-gradient(120deg,#102b48 0%,#266e9c 46%,#55b8b8 100%)", foreground: "#ffffff", muted: "#d9f1fa", accent: "#b9f5ee" },
  { name: "Olive Luxe", pattern: "luxe", background: "linear-gradient(135deg,#263b2b 0%,#5d7c44 55%,#c5bd6a 100%)", foreground: "#ffffff", muted: "#e7edcf", accent: "#e2e8a5" },
  { name: "Coral Coast", pattern: "coast", background: "linear-gradient(125deg,#803545 0%,#e87979 50%,#ffc69e 100%)", foreground: "#ffffff", muted: "#fff0e9", accent: "#ffe0d1" },
  { name: "Electric Iris", pattern: "iris", background: "linear-gradient(135deg,#21194b 0%,#5547c8 50%,#e56aae 100%)", foreground: "#ffffff", muted: "#f1e9ff", accent: "#e9d5ff" },
];
export function pickRandomTheme() {
  return cardThemes[Math.floor(Math.random() * cardThemes.length)];
}


const LEGACY_THEME_NAMES = {
  Midnight: "Cobalt Orbit",
  Forest: "Emerald Wave",
  Plum: "Amethyst Glass",
  Ember: "Tangerine Silk",
  Rose: "Ruby Bloom",
  Slate: "Graphite Lines",
  Ocean: "Arctic Current",
  Sand: "Champagne Form",
  Graphite: "Carbon Prism",
  Indigo: "Indigo Mesh",
  Teal: "Mint Monogram",
  Berry: "Berry Aura",
};

/** Stable mapping for cards saved before the newer art patterns were added. */
export function resolveCardTheme(record) {
  const storedTheme = record?.theme;
  if (storedTheme?.pattern && storedTheme?.background && storedTheme?.foreground) return storedTheme;
  const oldName = storedTheme?.name || record?.themeName;
  const currentName = LEGACY_THEME_NAMES[oldName] || oldName;
  const matched = cardThemes.find(theme => theme.name === currentName);
  if (matched) return matched;
  const seed = String(record?.id || record?.title || oldName || "vault");
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = ((hash * 31) + seed.charCodeAt(i)) | 0;
  return cardThemes[Math.abs(hash) % cardThemes.length];
}
