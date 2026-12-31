export const themeSettings = {
  theme: { key: 'humora-theme', values: ['light', 'dark'], fallback: 'light' },
  sidebarLayout: {
    key: 'humora-sidebar-layout',
    values: ['compact', 'comfortable', 'icons'],
    fallback: 'compact',
  },
  navigationColor: {
    key: 'humora-navigation-color',
    values: ['default', 'lavender', 'deep'],
    fallback: 'default',
  },
  font: {
    key: 'humora-font',
    values: ['system', 'arial', 'verdana', 'georgia'],
    fallback: 'system',
  },
  fontSize: {
    key: 'humora-font-size',
    values: ['small', 'default', 'large'],
    fallback: 'default',
  },
} as const;

export type ThemeSetting = keyof typeof themeSettings;
export type ThemeValue<K extends ThemeSetting> =
  (typeof themeSettings)[K]['values'][number];

// Set preferences before the first paint so stored settings do not flash.
export const themeInitializationScript = `
  try {
    const settings = ${JSON.stringify(themeSettings)};
    for (const [name, setting] of Object.entries(settings)) {
      const value = localStorage.getItem(setting.key);
      document.documentElement.dataset[name] =
        setting.values.includes(value) ? value : setting.fallback;
    }
  } catch {}
`;
