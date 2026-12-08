/**
 * Central settings facade. Keep the actual values in the focused modules alongside this file.
 * All settings here are frontend-visible; do not put real secrets in this configuration.
 */
import { appSettings } from "./appSettings";
import { securitySettings } from "./securitySettings";
import { appearanceSettings } from "./appearanceSettings";
import { storageSettings } from "./storageSettings";
import { librarySettings } from "./librarySettings";

export const siteSettings = {
  ...appSettings,
  ...securitySettings,
  ...appearanceSettings,
  ...storageSettings,
  ...librarySettings,
};
