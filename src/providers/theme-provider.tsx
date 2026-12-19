'use client';

import { useSyncExternalStore } from 'react';
import { Toaster } from 'sonner';
import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';

const themeKey = 'humora-theme';
const themeEvent = 'humora-theme-change';

type Theme = 'light' | 'dark';

function getTheme(): Theme {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

function subscribe(callback: () => void) {
  function sync(event: StorageEvent) {
    if (event.key === themeKey || event.key === null) {
      document.documentElement.dataset.theme =
        event.newValue === 'light' ? 'light' : 'dark';
      callback();
    }
  }
  window.addEventListener(themeEvent, callback);
  window.addEventListener('storage', sync);
  return () => {
    window.removeEventListener(themeEvent, callback);
    window.removeEventListener('storage', sync);
  };
}

function useTheme() {
  return useSyncExternalStore(subscribe, getTheme, () => 'dark' as const);
}

export function ThemeToggle({ className }: { className?: string }) {
  const theme = useTheme();
  const next = theme === 'light' ? 'dark' : 'light';
  const label = `Switch to ${next} mode`;

  function toggle() {
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(themeKey, next);
    } catch {
      // The current page can still switch themes if storage is unavailable.
    }
    window.dispatchEvent(new Event(themeEvent));
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      className={className}
      onClick={toggle}
      aria-label={label}
      title={label}
    >
      {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
    </Button>
  );
}

export function ThemedToaster() {
  return <Toaster theme={useTheme()} position="bottom-right" />;
}
