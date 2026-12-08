# Vault — Personal Card Library

A responsive React + Vite web application for organizing bank cards, government IDs, and personal documents. It is designed for static hosting (including Vercel), without an application backend, remote database, or vault API.

## Main features

- Responsive mobile/tablet/desktop interface, light/dark appearance, and reduced-motion support.
- Animated card entry, menu transitions, and responsive interactions.
- Exactly three primary add-card groups: BANK, GOVERNMENT, and OTHERS. Bank records have debit, credit, prepaid, ATM-only, and other card types; Government has document subtypes; Others has student, employee, insurance, membership, medical/emergency, and custom record subtypes.
- Government ID and document forms with suggested presets and user-defined fields.
- Randomly assigned card styles from `src/themes/cardThemes.js`, including 16 gradient palettes, CSS-only patterns, and a persistent random local vector icon per card from `src/themes/cardArtwork.js`.
- A golden-ratio card silhouette (approximately 1.618:1), varied color combinations, a shuffleable card-design preview in the add/edit form, and hover/focus animations.
- A dismissible privacy notice that appears at the top for 4.5 seconds: card data is encrypted and saved locally, not uploaded to a card-data server.
- A Vault Settings modal to change the vault password. It verifies the current password and re-encrypts the entire set of profiles and records before committing the new encrypted vault.
- Four clickable summary tiles (ALL, BANK, GOVERNMENT, OTHERS) and exactly three sidebar categories (BANK, GOVERNMENT, OTHERS); detailed form types map into those three groups.
- Responsive one-column cards on narrow phones, card-proportioned layouts on small tablets, and hover/focus animations without remote imagery or fonts.
- Family profiles with a one-tap profile switcher, profile names, color-coded initials, create/rename/delete, and profile-specific card collections.
- Profile selection persists on this browser/device; appearance, sorting, grouping, view, and category preferences persist locally too.
- Search, category filters, configurable sorting, grid/list layouts, and grouping by high-level category/type/issuer.
- Mobile card tiles switch to a single full-width column on narrow screens, with long names/numbers truncated instead of expanding the viewport.
- Select individual cards, select a group, delete selected cards, delete a group, or delete all cards with a confirmation step.
- Encrypted local vault using IndexedDB + Web Crypto (PBKDF2-SHA-256 and AES-256-GCM).
- Encrypted JSON backup/restore for the entire vault, including all family profiles.
- CSV and Excel (`.xlsx`) import/export for the active profile; imports can merge or replace that profile's records.
- CSV and Excel files are plain readable documents; only encrypted JSON backups are protected by the vault password.
- No analytics, remote fonts, tracking scripts, or vault data API calls.

## Vault password and forgotten-password recovery

There is no separate website-entry password. The app opens directly to the vault creation or unlock screen. The vault password is used locally to derive the encryption key for the AES-256-GCM encrypted data.

The vault password cannot be reset or recovered because the app does not store it. If it is forgotten, choose **Forgot password? Erase vault data** on the unlock screen. To prevent accidental deletion, the user must type `ERASE` and confirm. This permanently removes the encrypted vault records and profile-specific UI preferences from this browser, after which a new vault can be created. It does not delete any separately exported backup files. An encrypted backup can only be restored if its password is known.

## Family profiles and local preferences

Create profiles such as “Me”, “Partner”, “Parent”, or “Child” from the profile switcher near the top of the app. Each card is assigned to the active profile; switching profiles filters the library and its category counts. Profile data and card records are part of the same encrypted vault backup. Deleting a profile requires confirmation and deletes the cards belonging to that profile.

**Profiles are organizational spaces, not separate security accounts.** The same vault password unlocks all profiles in this vault. Anyone who can unlock the vault can switch to every profile. For family members who should not be able to see one another’s records, use separate vaults or design a separately authenticated system; a simple profile picker is not access control.

**Where data is stored:** card/profile records are encrypted with AES-256-GCM, then stored in browser IndexedDB by `src/lib/storage.js` and encrypted/decrypted by `src/lib/crypto.js`. `localStorage` stores the appearance theme, last active profile ID, and each profile's sort order, grouping, grid/list view, and category filter. Search text is kept in memory per profile for the current session only; it is deliberately not persisted because it may contain sensitive ID/card-number fragments. The app does not use `sessionStorage` for site-entry authentication. **Cookies are not used.** None of these browser stores sync between devices; Vercel hosts the static app files, not your card records.

## Site settings

`src/config/siteSettings.js` is the central settings facade. Actual options are separated into small, focused modules so a change is easy to find:
- `src/config/appSettings.js` — app name, profile defaults, animations and privacy-notice copy/timing.
- `src/config/securitySettings.js` — temporary site-entry gate and session flag.
- `src/config/appearanceSettings.js` — default light/dark/system mode.
- `src/config/storageSettings.js` — IndexedDB and browser-preference keys.
- `src/config/librarySettings.js` — card groups, sort/group options and feature toggles.
- `src/config/cardFormSettings.js` — bank types, document subtypes, networks and suggested form fields.

Edit the focused module for:
- Site name and subtitle.
- Temporary site-entry password.
- Default light/dark/system appearance.
- Browser session and local preference storage keys.
- Default sorting and grouping.
- Animation duration.
- Enabled grid/list layouts and JSON/CSV/XLSX import/export.
- Storage database names and available categories.

## Run locally

Use Node.js 20+ and npm:

```bash
npm install
npm run dev
```

## Production build

```bash
npm run build
npm run preview
```

## Deploy to Vercel

1. Push the project to a Git repository.
2. Import the repository into Vercel.
3. Framework preset: Vite.
4. Build command: `npm run build`.
5. Output directory: `dist`.
6. Deploy. No environment variables or backend service are required.

Vercel URLs are public hosting links, not a security boundary. A random URL is not a substitute for authentication.

## Privacy, backup, and risk notes

- Vault contents are encrypted before being written to browser IndexedDB.
- Browser storage is isolated by origin and browser. Another device will not automatically have the same vault.
- Clearing site data can erase the local vault. Export the encrypted JSON backup regularly.
- The vault password is not stored and cannot be recovered.
- CSV and Excel exports contain readable personal information and must be protected accordingly.
- Browser storage and Web Crypto availability depend on a modern browser and HTTPS (Vercel uses HTTPS).
- Do not store card PINs, CVVs, banking passwords, or other authentication secrets.
- This is a starter project and has not undergone a professional security audit.

## Code organization

```text
vite.config.js                # Vite + React plugin
src/
  App.jsx                     # App state and high-level screen composition
  main.jsx                    # React entry point
  styles.css                  # Design system, responsive layout and animations
  config/
    siteSettings.js           # Central settings facade
    appSettings.js            # App identity, profile defaults, privacy banner
    securitySettings.js       # Local vault security behavior
    appearanceSettings.js     # Theme defaults
    storageSettings.js        # IndexedDB and browser preference keys
    librarySettings.js        # Sorting, grouping, categories, feature flags
    cardFormSettings.js       # Form subtype options and suggested fields
  components/
    CardForm.jsx              # Three-group form, type-specific fields and design shuffle
    PrivacyNotice.jsx         # Auto-dismissing local-only data notice
    VaultSettingsModal.jsx    # Verify current password and re-encrypt vault
    ProfileManager.jsx        # Family profile management
  themes/
    cardThemes.js             # Gradient palettes and graphic patterns
    cardArtwork.js            # Local vector icons and deterministic fallback
  lib/
    cardCategories.js         # Three-group classification/import normalization
    crypto.js                 # Vault encryption and encrypted JSON backup
    storage.js                # IndexedDB persistence
    spreadsheet.js            # CSV import/export
    xlsx.js                   # Excel import/export
```
