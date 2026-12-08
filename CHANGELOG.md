# Changelog

## 1.2.0
- Removed the separate hard-coded website access password gate.
- Added a destructive vault recovery option for users who forget their vault password. The user must type `ERASE` to confirm deletion of encrypted local records and profile preferences.
- Refined the access and recovery screens with a quieter, minimalist visual system.
- Clarified that the vault password cannot be recovered and encrypted backups still require their password.

# Changelog

## 1.1.0

- Add three-group card creation: BANK, GOVERNMENT and OTHERS, with subtype-specific fields.
- Add a 4.5-second dismissible local-storage privacy notice.
- Add verified vault-password change that re-encrypts all vault profiles and cards.
- Add 16 gradient/pattern presets plus per-card local vector icon artwork and a design shuffle preview.
- Make the card preview use a golden-ratio (1.618:1) aspect ratio with responsive bounds.
- Split site settings into focused app, security, appearance, storage, library and form settings modules.
- Extend CSV/XLSX columns for subtypes, dates, icon metadata and theme names.

Icons are bundled locally from Lucide instead of being loaded as a Google-hosted font, avoiding a third-party icon/font request at runtime. Google also publishes Material Symbols and documents self-hosting options: https://developers.google.com/fonts/docs/material_symbols
