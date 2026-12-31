'use client';

import { useSyncExternalStore } from 'react';
import { Toaster } from 'sonner';
import {
  themeSettings,
  type ThemeSetting,
  type ThemeValue,
} from './theme-settings';

const themeEvent = 'humora-theme-change';

function validate<K extends ThemeSetting>(
  name: K,
  value: string | null | undefined,
) {
  const setting = themeSettings[name];
  return (
    setting.values.some((option) => option === value) ? value : setting.fallback
  ) as ThemeValue<K>;
}

function subscribe(callback: () => void) {
  function sync(event: StorageEvent) {
    for (const name of Object.keys(themeSettings) as ThemeSetting[]) {
      if (event.key === themeSettings[name].key || event.key === null) {
        document.documentElement.dataset[name] = validate(name, event.newValue);
      }
    }
    callback();
  }
  window.addEventListener(themeEvent, callback);
  window.addEventListener('storage', sync);
  return () => {
    window.removeEventListener(themeEvent, callback);
    window.removeEventListener('storage', sync);
  };
}

export function useThemeSetting<K extends ThemeSetting>(
  name: K,
): ThemeValue<K> {
  return useSyncExternalStore(
    subscribe,
    () => validate(name, document.documentElement.dataset[name]),
    () => validate(name, themeSettings[name].fallback),
  );
}

export function setThemeSetting<K extends ThemeSetting>(
  name: K,
  value: ThemeValue<K>,
) {
  document.documentElement.dataset[name] = value;
  try {
    localStorage.setItem(themeSettings[name].key, value);
  } catch {
    // Preferences still apply in the current tab if storage is unavailable.
  }
  window.dispatchEvent(new Event(themeEvent));
}

export function resetThemeSettings() {
  for (const name of Object.keys(themeSettings) as ThemeSetting[]) {
    setThemeSetting(name, themeSettings[name].fallback);
  }
}

export function ThemedToaster() {
  return <Toaster theme={useThemeSetting('theme')} position="bottom-right" />;
}
