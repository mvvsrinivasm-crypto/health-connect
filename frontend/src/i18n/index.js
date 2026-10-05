/**
 * Internationalization helper.
 *
 * Provides a simple t() function that resolves dot-notation keys
 * against the active language file (defaults to English).
 *
 * Usage:
 *   import { t } from '../i18n';
 *   t('nav.home')       → "Home"
 *   t('common.loading') → "Loading..."
 */

import en from './en.json';

const languages = { en };
let currentLang = 'en';

/**
 * Get a translated string by dot-notation key.
 *
 * @param {string} key - Dot-separated path, e.g. 'nav.home'
 * @param {object} params - Optional interpolation params (future use)
 * @returns {string} Translated string, or the key itself if not found.
 */
export function t(key, params = {}) {
  const lang = languages[currentLang] || languages.en;
  const value = key.split('.').reduce((obj, k) => (obj && obj[k] !== undefined ? obj[k] : null), lang);

  if (value === null) {
    console.warn(`[i18n] Missing translation: "${key}"`);
    return key;
  }

  // Simple interpolation: replace {{param}} with values
  if (typeof value === 'string' && Object.keys(params).length > 0) {
    return Object.entries(params).reduce(
      (str, [paramKey, paramValue]) => str.replace(new RegExp(`{{${paramKey}}}`, 'g'), paramValue),
      value
    );
  }

  return value;
}

/**
 * Set the active language.
 * @param {string} lang - Language code (e.g. 'en', 'ta', 'te', 'hi')
 */
export function setLanguage(lang) {
  if (languages[lang]) {
    currentLang = lang;
  } else {
    console.warn(`[i18n] Language "${lang}" not loaded. Falling back to English.`);
    currentLang = 'en';
  }
}

/**
 * Get the current language code.
 * @returns {string}
 */
export function getLanguage() {
  return currentLang;
}
